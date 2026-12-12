const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve,MATERIALS}=m.exports;
let n=0;
const eq=(a,b,msg)=>{assert.deepStrictEqual(a,b,msg);n++};
const near=(a,b,tol,msg)=>{assert.ok(Math.abs(a-b)<tol,`${msg}: got ${a}, want ${b}`);n++};

// Check all requested materials exist
for(const id of ["inconel","ss316","mild","brass","pb","toughmet","delrin","nylon","ti","nimonic","alu","waspaloy","cigrey","cisg"]){
 const mat=MATERIALS.find(x=>x.id===id);
 assert.ok(mat&&mat.rgh>0&&mat.fin>mat.rgh,"material "+id);n++;
}

// Waspaloy example: Ø105, Vc 40, clamp 1800, r 0.8, Target Ra 1.6
let r=solve({dia:105,vc:40,clamp:1800,ccode:"G50",r:0.8,mode:"ra2f",ra:1.6});
near(r.actualRpm,121.26,0.1,"RPM at Ø105 Vc40");
eq(r.clamped,false,"not clamped");
near(r.fTheo,0.20238,0.001,"theo F for Ra 1.6 r0.8");
near(r.fShop,0.151,1e-9,"safe shop F 75% floored to 3dp");
near(r.rtUm,6.4,1e-9,"Rt = 4*Ra");

// Feed -> Ra: F0.14 on r0.8 -> Ra = 0.0196 / 25.6 * 1000 = 0.765625 um
r=solve({dia:105,vc:40,clamp:1800,ccode:"G50",r:0.8,mode:"f2ra",f:0.14});
near(r.raUm,0.765625,1e-6,"Ra for F0.14 r0.8");
near(r.rtUm,3.0625,1e-6,"Rt for F0.14 r0.8");

// Clamp check: Ø20 at Vc 200 -> 3183 RPM, clamped at 1800 RPM
r=solve({dia:20,vc:200,clamp:1800,ccode:"G92",r:0.4,mode:"ra2f",ra:0.8});
eq(r.clamped,true,"clamped at 1800");
eq(r.actualRpm,1800,"actual RPM = clamp");
near(r.actualVc,113.097,0.1,"actual Vc dropped at clamp");
near(r.clampDia,35.367,0.1,"clamp diameter");
assert.ok(r.code.startsWith("G92 S1800"),"G92 clamp code");n++;
assert.ok(/^[\x20-\x7E\n]+$/.test(r.code)&&!r.code.includes("|"),"plain ASCII G-code comment");n++;

// Errors
for(const b of [
 {dia:0,vc:40,r:0.8,mode:"ra2f",ra:1.6},
 {dia:100,vc:0,r:0.8,mode:"ra2f",ra:1.6},
 {dia:100,vc:40,r:0,mode:"ra2f",ra:1.6},
 {dia:100,vc:40,r:0.8,mode:"ra2f",ra:0},
 {dia:100,vc:40,r:0.8,mode:"f2ra",f:0}
]){let th=false;try{solve(b)}catch(e){th=true}assert.ok(th,"reject "+JSON.stringify(b));n++}

console.log("ok  ra tests ("+n+" checks)");
