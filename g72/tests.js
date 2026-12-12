const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve}=m.exports;
let n=0;
const eq=(a,b,msg)=>{assert.deepStrictEqual(a,b,msg);n++};
const near=(a,b,msg)=>{assert.ok(Math.abs(a-b)<1e-9,`${msg}: got ${a}, want ${b}`);n++};

// Haas G72: Start Z 2.5 -> Z0, W0.2 -> totalZ 2.3, max DOC 1.0 -> 3 passes, 2.3/3 = 0.7666... -> rounds UP to 0.767
let r=solve({ctrl:"haas",zstart:2.5,zfin:0,w:0.2,mode:"doc",doc:1,x0:178,P:100,Q:200,u:0,F:0.18});
near(r.totalZ,2.3,"totalZ");eq(r.n,3,"3 passes");near(r.doc,0.767,"rounded up to 3 dp");
eq(r.g72,"G0 X178.\nZ2.5\nG72 P100 Q200 U0. W0.2 D0.767 F0.18","Haas G72");
eq(r.passes.map(p=>Math.round(p.z*1000)/1000),[1.733,0.966,0.2],"Z targets");
near(r.passes[2].cut,0.766,"last pass absorbs 0.001 mm");

// Fanuc 2-block G72
r=solve({ctrl:"fanuc",zstart:2.5,zfin:0,w:0.2,mode:"doc",doc:1,x0:178,P:100,Q:200,u:0,r72:0.5,F:0.18});
eq(r.g72,"G0 X178.\nZ2.5\nG72 W0.767 R0.5\nG72 P100 Q200 U0. W0.2 F0.18","Fanuc G72");

// Exact division: Start Z 2.0 -> Z0, W0.2 -> totalZ 1.8, 2 passes -> D0.9
r=solve({ctrl:"haas",zstart:2,zfin:0,w:0.2,mode:"passes",n:2,x0:178});
eq(r.n,2,"2 passes");near(r.doc,0.9,"exact 0.9");
eq(r.g72,"G0 X178.\nZ2.\nG72 P100 Q200 U0. W0.2 D0.9 F0.18","exact Haas G72");

// Never > 3 dp and never extra skim pass
for(const nn of [1,2,3,6,7,9]){
 for(const ctrl of ["haas","fanuc"]){
  r=solve({ctrl,zstart:5,zfin:0,w:0.2,mode:"passes",n:nn,x0:100});
  assert.ok(!/\.\d{4,}/.test(r.g72),"<=3dp "+ctrl+" "+nn);n++;
  assert.ok(r.doc*nn>=r.totalZ-1e-9,"no extra skim pass "+nn);n++;
 }
}

// Errors
for(const b of [
 {zstart:0,zfin:0,w:0.2,mode:"doc",doc:1},
 {zstart:-1,zfin:0,w:0.2,mode:"doc",doc:1},
 {zstart:0.2,zfin:0,w:0.2,mode:"doc",doc:1},
 {zstart:2,zfin:0,w:-0.1,mode:"doc",doc:1},
 {zstart:2,zfin:0,w:0.2,mode:"doc",doc:0},
 {zstart:2,zfin:0,w:0.2,mode:"passes",n:1.5},
 {zstart:2,zfin:0,w:0.2,mode:"doc",doc:1,x0:0}
]){let th=false;try{solve(b)}catch(e){th=true}assert.ok(th,"reject "+JSON.stringify(b));n++}

console.log("ok  g72 tests ("+n+" checks)");
