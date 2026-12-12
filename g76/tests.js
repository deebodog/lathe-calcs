const fs = require('fs');
const path = require('path');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) throw new Error('No script tag found');
const mod = { exports: {} };
new Function('module', 'exports', m[1])(mod, mod.exports);
const { solve, fmt, gw, PRESETS } = mod.exports;

let pass = 0;
function test(name, fn) {
  fn();
  pass++;
}

function assertAsciiAnd3dp(gcode) {
  assert(/^[\x20-\x7E\n]+$/.test(gcode), 'Non-ASCII char in G-code: ' + gcode);
  const decimals = gcode.match(/\d+\.\d+/g) || [];
  for (const d of decimals) {
    const frac = d.split('.')[1];
    assert(frac.length <= 3, 'More than 3 dp in G-code: ' + d + ' in\n' + gcode);
  }
}

// 1. M20x2.5 60 deg OD Fanuc (matches Adam's O0005 exactly)
test('M20x2.5 60 deg OD Fanuc matches O0005', () => {
  const r = solve({ ctrl: 'fanuc', side: 'od', form: '60', major: 20, punit: 'mm', pitch: 2.5, len: 25, passes: 18, zmode: 'abs' });
  assert.strictEqual(r.pMicrons, 1533);
  assert.strictEqual(fmt(r.minor), '16.933');
  assert.strictEqual(r.qFirstMicrons, 361);
  assert.strictEqual(r.qMinMicrons, 100);
  assert.strictEqual(r.minClamped, false);
  assert.strictEqual(r.pWord, 'P030060');
  assert(r.g76.includes('G0 X25.\nZ5.'));
  assert(r.g76.includes('G76 P030060 Q100 R0.05'));
  assert(r.g76.includes('G76 X16.933 Z-25. P1533 Q361 F2.5'));
  assertAsciiAnd3dp(r.g76);
});

// 2. M20x2.5 60 deg OD Haas (integer A60, no decimal)
test('M20x2.5 60 deg OD Haas integer A60', () => {
  const r = solve({ ctrl: 'haas', side: 'od', form: '60', major: 20, punit: 'mm', pitch: 2.5, len: 25, passes: 18, zmode: 'abs' });
  assert(r.g76.includes('G0 X25.\nZ5.'));
  assert(r.g76.includes('G76 X16.933 Z-25. K1.534 D0.361 A60 F2.5'));
  assert(!/A\d+\./.test(r.g76), 'Haas A must not have decimal');
  assertAsciiAnd3dp(r.g76);
});

// 3. M20x2.5 60 deg ID Fanuc (0.54127*P)
test('M20x2.5 60 deg ID Fanuc uses 0.54127P and targets Major X20.', () => {
  const r = solve({ ctrl: 'fanuc', side: 'id', form: '60', major: 20, punit: 'mm', pitch: 2.5, len: 25, passes: 18, zmode: 'abs', xclear: 5 });
  assert.strictEqual(r.pMicrons, 1353);
  assert.strictEqual(fmt(r.minor), '17.294');
  assert.strictEqual(r.targetX, 20);
  assert.strictEqual(fmt(r.startX), '12.294');
  assert(r.g76.includes('G0 X12.294\nZ5.'));
  assert(r.g76.includes('G76 X20. Z-25. P1353'));
  assertAsciiAnd3dp(r.g76);
});

// 4. 1/2" BSP 55 deg OD Fanuc & Haas (TPI input)
test('1/2 BSP 55 deg OD Fanuc matches O0005_upgraded', () => {
  const p = PRESETS['bsp-1/2'];
  const r = solve({ ctrl: 'fanuc', side: 'od', form: p.form, major: p.major, punit: p.punit, pitch: p.pitch, len: 20, passes: 18, zmode: 'inc', lead: 5 });
  assert.strictEqual(r.pMicrons, 1161);
  assert.strictEqual(fmt(r.minor), '18.632');
  assert.strictEqual(r.qFirstMicrons, 273);
  assert.strictEqual(r.pWord, 'P030055');
  assert(r.g76.includes('G76 P030055 Q100 R0.05'));
  assert(r.g76.includes('G76 X18.632 W-25. P1161 Q273 F1.814'));
  assert(!/\nZ\d/.test(r.g76), 'Incremental W mode must not rapid Z');
  assertAsciiAnd3dp(r.g76);
});

test('1/2 BSP 55 deg ID Haas uses 0.64033P and integer A55', () => {
  const p = PRESETS['bsp-1/2'];
  const r = solve({ ctrl: 'haas', side: 'id', form: p.form, major: p.major, punit: p.punit, pitch: p.pitch, len: 20, passes: 18, zmode: 'abs', lead: 5, xclear: 4 });
  assert.strictEqual(r.pMicrons, 1161);
  assert.strictEqual(fmt(r.minor), '18.632');
  assert(r.g76.includes('G76 X20.955 Z-20. K1.162 D0.274 A55 F1.814'));
  assert(!/A\d+\./.test(r.g76));
  assertAsciiAnd3dp(r.g76);
});

// 5. 47.5 deg BA (0 BA OD & 6 BA ID fine-pitch clamp)
test('0 BA 47.5 deg OD Fanuc uses 0.6P and P030000 radial infeed', () => {
  const p = PRESETS['ba-0'];
  const r = solve({ ctrl: 'fanuc', side: 'od', form: p.form, major: p.major, punit: p.punit, pitch: p.pitch, len: 12, passes: 18, zmode: 'abs' });
  assert.strictEqual(r.pMicrons, 600);
  assert.strictEqual(fmt(r.minor), '4.8');
  assert.strictEqual(r.qFirstMicrons, 141);
  assert.strictEqual(r.qMinMicrons, 100);
  assert.strictEqual(r.pWord, 'P030000');
  assert(r.g76.includes('G76 P030000 Q100 R0.05'));
  assert(r.g76.includes('G76 X4.8 Z-12. P600 Q141 F1.'));
  assertAsciiAnd3dp(r.g76);
});

test('0 BA 47.5 deg OD Haas uses integer A47 (no decimal)', () => {
  const p = PRESETS['ba-0'];
  const r = solve({ ctrl: 'haas', side: 'od', form: p.form, major: p.major, punit: p.punit, pitch: p.pitch, len: 12, passes: 18, zmode: 'abs' });
  assert(r.g76.includes('G76 X4.8 Z-12. K0.6 D0.141 A47 F1.'));
  assert(!/A\d+\./.test(r.g76));
  assertAsciiAnd3dp(r.g76);
});

test('6 BA 47.5 deg ID fine-pitch clamps min DOC below first pass', () => {
  const p = PRESETS['ba-6']; // Ø2.8, P0.53
  const r = solve({ ctrl: 'fanuc', side: 'id', form: p.form, major: p.major, punit: p.punit, pitch: p.pitch, len: 8, passes: 18, zmode: 'abs', xclear: 0.5 });
  assert.strictEqual(r.pMicrons, 318);
  assert.strictEqual(fmt(r.minor), '2.164');
  assert.strictEqual(r.qFirstMicrons, 74);
  assert.strictEqual(r.qMinMicrons, 37);
  assert.strictEqual(r.minClamped, true);
  assert(r.g76.includes('G76 P030000 Q37 R0.05'));
  assert(r.g76.includes('G76 X2.8 Z-8. P318 Q74 F0.53'));
  assertAsciiAnd3dp(r.g76);
});

// 6. Fine pitch 0.5 mm 60 deg OD clamps Q100 -> Q36 (matches O0005_upgraded)
test('Fine pitch F0.5 60 deg OD clamps min DOC to Q36', () => {
  const r = solve({ ctrl: 'fanuc', side: 'od', form: '60', major: 6, punit: 'mm', pitch: 0.5, len: 10, passes: 18, zmode: 'abs' });
  assert.strictEqual(r.pMicrons, 306);
  assert.strictEqual(r.qFirstMicrons, 72);
  assert.strictEqual(r.qMinMicrons, 36);
  assert.strictEqual(r.minClamped, true);
  assertAsciiAnd3dp(r.g76);
});

// 7. Super fine pitch floor of 20 microns
test('Very high pass count enforces 20 micron floor on Q', () => {
  const r = solve({ ctrl: 'fanuc', side: 'od', form: '47.5', major: 1.7, punit: 'mm', pitch: 0.35, len: 5, passes: 200, zmode: 'abs' });
  assert.strictEqual(r.qFirstMicrons, 20);
  assert.strictEqual(r.qMinMicrons, 20);
  assertAsciiAnd3dp(r.g76);
});

// 8. Error guards
test('Core diameter <= 0 throws error', () => {
  assert.throws(() => solve({ ctrl: 'fanuc', side: 'od', form: '60', major: 2, punit: 'mm', pitch: 2.5, len: 10 }), /Core/);
});

test('ID start X <= 0 throws error', () => {
  assert.throws(() => solve({ ctrl: 'fanuc', side: 'id', form: '47.5', major: 4, punit: 'mm', pitch: 0.7, len: 10, xclear: 5 }), /ID start X/);
});

test('All presets solve cleanly on both Fanuc and Haas', () => {
  for (const [k, p] of Object.entries(PRESETS)) {
    for (const ctrl of ['fanuc', 'haas']) {
      for (const side of ['od', 'id']) {
        const r = solve({ ctrl, side, form: p.form, major: p.major, punit: p.punit, pitch: p.pitch, len: 12, passes: 18, xclear: 0.5 });
        assert(r.minor > 0, k + ' minor > 0');
        assertAsciiAnd3dp(r.g76);
        if (ctrl === 'haas') assert(!/A\d+\./.test(r.g76), k + ' Haas A integer');
      }
    }
  }
});

console.log('All ' + pass + ' G76 tests passed!');
