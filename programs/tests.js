const fs = require('fs');
const path = require('path');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) throw new Error('No script tag found');
const mod = { exports: {} };
new Function('module', 'exports', m[1])(mod, mod.exports);
const {
  normalizeProgNum,
  formatProgBadge,
  progKey,
  parseCSV,
  parseImportText,
  getMachines,
  buildSharedMap,
  getAlphaKey,
  buildSearchBlob,
  filterItems,
  findNextFreeO,
  toExportJSON
} = mod.exports;

let pass = 0;
function test(name, fn) {
  fn();
  pass++;
}

test('normalizeProgNum and formatProgBadge handle numeric and O-prefixed values', () => {
  assert.strictEqual(normalizeProgNum('1604'), 1604);
  assert.strictEqual(normalizeProgNum('O0100'), 100);
  assert.strictEqual(normalizeProgNum('o42'), 42);
  assert.strictEqual(normalizeProgNum('SUB-A'), null);
  assert.strictEqual(formatProgBadge('42'), 'O0042');
  assert.strictEqual(formatProgBadge('1604'), 'O1604');
  assert.strictEqual(formatProgBadge('O0100'), 'O0100');
  assert.strictEqual(formatProgBadge('10001'), 'O10001');
  assert.strictEqual(formatProgBadge('SUB-A'), 'SUB-A');
  assert.strictEqual(progKey('0100'), progKey('O0100'));
});

test('parseImportText handles generic JSON array and strips extra fields on export', () => {
  const json = JSON.stringify([
    { page: 1, part: 'PART-1001', op: 'OP1', machine: 'Lathe A', program: 'O0100', notes: '3-jaw' },
    { part_no: 'PART-1002', operation: 'OP2', lathe: 'Lathe B', o_number: '205', note: 'soft jaws' }
  ]);
  const rows = parseImportText(json);
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0].part, 'PART-1001');
  assert.strictEqual(rows[1].machine, 'Lathe B');
  assert.strictEqual(rows[1].program, '205');
  const exported = JSON.parse(toExportJSON(rows));
  assert.deepStrictEqual(Object.keys(exported[0]).sort(), ['machine', 'notes', 'op', 'part', 'program']);
});

test('parseImportText handles CSV with BOM, quoted commas, and escaped quotes', () => {
  const csv = '\uFEFFPart,Op,Machine,Program,Notes\r\n"PART-2001","OP1","Lathe A","O0200","3-jaw, ""soft"" jaws"\r\n"PART-2002","OP2","Lathe C","0201","centre"\r\n';
  const rows = parseImportText(csv);
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0].notes, '3-jaw, "soft" jaws');
  assert.strictEqual(rows[1].machine, 'Lathe C');
});

test('getMachines returns dynamic sorted counts', () => {
  const rows = parseImportText(JSON.stringify([
    { part: 'A1', machine: 'Lathe B', program: '100' },
    { part: 'A2', machine: 'Lathe A', program: '101' },
    { part: 'A3', machine: 'Lathe B', program: '102' }
  ]));
  assert.deepStrictEqual(getMachines(rows), [
    { name: 'Lathe A', count: 1 },
    { name: 'Lathe B', count: 2 }
  ]);
});

test('filterItems supports reverse O-number lookup, multi-token, machine, alpha, pins, and shared', () => {
  const rows = parseImportText(JSON.stringify([
    { id: '1', part: '001-SHAFT', op: 'OP1', machine: 'Lathe A', program: '100', notes: '3-jaw' },
    { id: '2', part: '002-SHAFT', op: 'OP1', machine: 'Lathe A', program: 'O0100', notes: 'shared prog' },
    { id: '3', part: 'BUSH-50', op: 'OP2', machine: 'Lathe B', program: 'O0500', notes: 'collet' }
  ]));
  rows.forEach(r => { r._blob = buildSearchBlob(r); });

  assert.strictEqual(filterItems(rows, { query: 'O100' }).length, 2);
  assert.strictEqual(filterItems(rows, { query: '100 002' }).length, 1);
  assert.strictEqual(filterItems(rows, { machine: 'Lathe B' }).length, 1);
  assert.strictEqual(filterItems(rows, { alpha: '0-9' }).length, 2);
  assert.strictEqual(filterItems(rows, { alpha: 'B' }).length, 1);
  assert.strictEqual(filterItems(rows, { machine: 'PINNED', pins: new Set(['3']) }).length, 1);

  const sharedMap = buildSharedMap(rows);
  assert.strictEqual(sharedMap.get('lathe a|#100'), 2);
  assert.strictEqual(filterItems(rows, { shared: { machineLower: 'lathe a', progKey: '#100' } }).length, 2);
});

test('findNextFreeO computes next unused and gaps per machine', () => {
  const rows = parseImportText(JSON.stringify([
    { part: 'P1', machine: 'Lathe A', program: '1001' },
    { part: 'P2', machine: 'Lathe A', program: 'O1002' },
    { part: 'P3', machine: 'Lathe A', program: '1005' },
    { part: 'P4', machine: 'Lathe B', program: '50' }
  ]));
  const infoA = findNextFreeO(rows, 'Lathe A', 8);
  assert.strictEqual(infoA.count, 3);
  assert.strictEqual(infoA.minUsed, 1001);
  assert.strictEqual(infoA.maxUsed, 1005);
  assert.strictEqual(infoA.nextFree, 1006);
  assert.strictEqual(infoA.nextFreeFormatted, 'O1006');
  assert.deepStrictEqual(infoA.gaps.map(g => g.label), ['O1003', 'O1004']);

  const infoEmpty = findNextFreeO(rows, 'Lathe Z', 8);
  assert.strictEqual(infoEmpty.nextFreeFormatted, 'O0001');
});

test('5,500-row search completes under 100ms', () => {
  const rows = [];
  for (let i = 1; i <= 5500; i++) {
    const it = {
      id: 'r' + i,
      part: 'PART-' + String(i).padStart(5, '0'),
      op: i % 2 ? 'OP1' : 'OP2',
      machine: 'Lathe ' + ['A', 'B', 'C', 'D'][i % 4],
      program: String(1000 + i),
      notes: i % 10 === 0 ? 'soft jaws' : ''
    };
    it._blob = buildSearchBlob(it);
    rows.push(it);
  }
  const t0 = Date.now();
  const hits = filterItems(rows, { machine: 'Lathe C', query: 'soft 15' });
  const elapsed = Date.now() - t0;
  assert(hits.length > 0);
  assert(elapsed < 100, 'Search took too long: ' + elapsed + 'ms');
});



test('O-number search matches O04433, 04433, and 4433 interchangeably', () => {
  const rows = parseImportText(JSON.stringify([
    { id: 'a', part: 'SHAFT-1', machine: 'Lathe A', program: '4433' },
    { id: 'b', part: 'SHAFT-2', machine: 'Lathe A', program: 'O04433' },
    { id: 'c', part: 'SHAFT-3', machine: 'Lathe A', program: '04433' }
  ]));
  rows.forEach(r => { r._blob = buildSearchBlob(r); });
  assert.strictEqual(filterItems(rows, { query: 'O04433' }).length, 3);
  assert.strictEqual(filterItems(rows, { query: '04433' }).length, 3);
  assert.strictEqual(filterItems(rows, { query: '4433' }).length, 3);
});

test('findNextFreeO stays strictly inside O0001-O8999 and ignores 9000-series macros', () => {
  const rows = parseImportText(JSON.stringify([
    { part: 'M1', machine: 'Lathe A', program: '8998' },
    { part: 'M2', machine: 'Lathe A', program: '8999' },
    { part: 'MACRO', machine: 'Lathe A', program: 'O9100' }
  ]));
  const info = findNextFreeO(rows, 'Lathe A', 8);
  assert.strictEqual(info.maxUsed, 8999);
  assert.strictEqual(info.nextFree, 1);
  assert.strictEqual(info.nextFreeFormatted, 'O0001');
  assert(info.nextFree <= 8999, 'Must never suggest 9000-series macro');
});

console.log(`programs/tests.js: ${pass} passed`);
