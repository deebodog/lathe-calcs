const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve}=m.exports;
let n=0;
const eq=(a,b,msg)=>{assert.deepStrictEqual(a,b,msg);n++};
const near=(a,b,msg)=>{assert.ok(Math.abs(a-b)<1e-9,`${msg}: got ${a}, want ${b}`);n++};
const dias=r=>r.passes.map(p=>Math.round(p.dia*1e6)/1e6);

// Haas OD, Max DOC 2: start X 100, finish 80, U 0.4 -> total radial 9.8 -> 5 passes x 1.96
let r=solve({ctrl:"haas",type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:2});
near(r.total,9.8,"OD total radial");eq(r.n,5,"OD passes");near(r.doc,1.96,"OD doc");
near(r.I,7.84,"OD G73 I = first-to-last = (n-1)*doc");near(r.pre,80.4,"OD pre-finish");
eq(r.g71,"G0 X100.\nZ2.\nG71 P100 Q200 U0.4 W0.1 D1.96 F0.25","Haas OD G71");
eq(r.g73,"G0 X100.\nZ2.\nG73 P100 Q200 U0.4 W0. I7.84 K0. D5 F0.25","Haas OD G73");
eq(dias(r),[96.08,92.16,88.24,84.32,80.4],"OD pass dias");

// Fanuc 2-block OD, Max DOC 2
r=solve({ctrl:"fanuc",type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:2});
eq(r.g71,"G0 X100.\nZ2.\nG71 U1.96 R0.5\nG71 P100 Q200 U0.4 W0.1 F0.25","Fanuc OD G71");
eq(r.g73,"G0 X100.\nZ2.\nG73 U7.84 W0. R5\nG73 P100 Q200 U0.4 W0. F0.25","Fanuc OD G73");

// Fanuc 2-block ID, Max DOC 2
r=solve({ctrl:"fanuc",type:"id",stock:50,fin:70,u:0.4,mode:"doc",doc:2});
eq(r.g71,"G0 X50.\nZ2.\nG71 U1.96 R0.5\nG71 P100 Q200 U-0.4 W0.1 F0.25","Fanuc ID G71");
eq(r.g73,"G0 X50.\nZ2.\nG73 U-7.84 W0. R5\nG73 P100 Q200 U-0.4 W0. F0.25","Fanuc ID G73");

// Haas OD, pass-count mode 4: 9.8/4 = 2.45
r=solve({ctrl:"haas",type:"od",stock:"100",fin:"80",u:"0.4",mode:"passes",n:"4"});
eq(r.n,4,"OD n=4");near(r.doc,2.45,"OD doc n=4");near(r.I,7.35,"OD I n=4");
eq(r.g71,"G0 X100.\nZ2.\nG71 P100 Q200 U0.4 W0.1 D2.45 F0.25","Haas OD G71 n=4");
eq(r.g73,"G0 X100.\nZ2.\nG73 P100 Q200 U0.4 W0. I7.35 K0. D4 F0.25","Haas OD G73 n=4");
eq(dias(r),[95.1,90.2,85.3,80.4],"OD pass dias n=4");

// Haas ID, Max DOC 2
r=solve({ctrl:"haas",type:"id",stock:50,fin:70,u:0.4,mode:"doc",doc:2});
near(r.total,9.8,"ID total");eq(r.n,5,"ID passes");near(r.pre,69.6,"ID pre-finish");
eq(r.g71,"G0 X50.\nZ2.\nG71 P100 Q200 U-0.4 W0.1 D1.96 F0.25","Haas ID G71");
eq(r.g73,"G0 X50.\nZ2.\nG73 P100 Q200 U-0.4 W0. I-7.84 K0. D5 F0.25","Haas ID G73");
eq(dias(r),[53.92,57.84,61.76,65.68,69.6],"ID pass dias");

// 1 pass: I0 / U0
r=solve({ctrl:"haas",type:"od",stock:82,fin:80,u:0.4,mode:"doc",doc:2});
eq(r.n,1,"1 pass");eq(r.g73,"G0 X82.\nZ2.\nG73 P100 Q200 U0.4 W0. I0. K0. D1 F0.25","Haas 1 pass G73");
r=solve({ctrl:"fanuc",type:"od",stock:82,fin:80,u:0.4,mode:"doc",doc:2});
eq(r.g73,"G0 X82.\nZ2.\nG73 U0. W0. R1\nG73 P100 Q200 U0.4 W0. F0.25","Fanuc 1 pass G73");

// Custom cycle fields (including z0 and r71)
r=solve({ctrl:"fanuc",type:"od",stock:102,fin:80,u:0.4,mode:"doc",doc:2,P:10,Q:60,z0:3,r71:1,w71:0.05,w73:0.02,F:0.3});
eq(r.g71,"G0 X102.\nZ3.\nG71 U1.8 R1.\nG71 P10 Q60 U0.4 W0.05 F0.3","Fanuc custom G71");
eq(r.g73,"G0 X102.\nZ3.\nG73 U9. W0. R6\nG73 P10 Q60 U0.4 W0.02 F0.3","Fanuc custom G73");

// Whole-number pass count on both Haas G73 D and Fanuc G73 R (NO decimal point)
for(const nn of [1,2,3,7,12,30]){
 for(const ty of ["od","id"]){
  const base=ty==="od"?{type:"od",stock:100,fin:80,u:0.4,mode:"passes",n:nn}:{type:"id",stock:50,fin:70,u:0.4,mode:"passes",n:nn};
  r=solve({...base,ctrl:"haas"});
  eq((/ D(\S+)/.exec(r.g73)||[])[1],String(nn),"Haas G73 D integer no decimal "+ty+" "+nn);
  assert.ok(/ D\d+\./.test(r.g71),"Haas G71 D has decimal");n++;
  r=solve({...base,ctrl:"fanuc"});
  eq((/ R(\S+)/.exec(r.g73)||[])[1],String(nn),"Fanuc G73 R integer no decimal "+ty+" "+nn);
 }
}

// Adam's Haas O2063 bore example
r=solve({ctrl:"haas",type:"id",stock:46.3,fin:47,u:0.2,mode:"passes",n:2});
near(r.total,0.25,"O2063 total");near(r.I,0.125,"O2063 I");
eq(r.g73,"G0 X46.3\nZ2.\nG73 P100 Q200 U-0.2 W0. I-0.125 K0. D2 F0.25","O2063 G73");


// 3-decimal-place round-up (no extra skim pass): 100->80, U0.4, 3 passes -> 9.8/3 = 3.2666... -> 3.267
r=solve({ctrl:"haas",type:"od",stock:100,fin:80,u:0.4,mode:"passes",n:3});
near(r.doc,3.267,"3-pass DOC rounded up to 3 dp");
near(r.I,6.534,"3-pass G73 I to 3 dp");
eq(r.g71,"G0 X100.\nZ2.\nG71 P100 Q200 U0.4 W0.1 D3.267 F0.25","Haas 3-pass G71 3dp");
eq(r.g73,"G0 X100.\nZ2.\nG73 P100 Q200 U0.4 W0. I6.534 K0. D3 F0.25","Haas 3-pass G73 3dp");
eq(dias(r),[93.466,86.932,80.4],"3-pass dias land cleanly on pre-finish");
near(r.passes[2].cut,3.266,"last pass absorbs 0.001 mm, no 4th skim pass");
r=solve({ctrl:"fanuc",type:"od",stock:100,fin:80,u:0.4,mode:"passes",n:3});
eq(r.g71,"G0 X100.\nZ2.\nG71 U3.267 R0.5\nG71 P100 Q200 U0.4 W0.1 F0.25","Fanuc 3-pass G71 3dp");
eq(r.g73,"G0 X100.\nZ2.\nG73 U6.534 W0. R3\nG73 P100 Q200 U0.4 W0. F0.25","Fanuc 3-pass G73 3dp");
// Never more than 3 decimal places in any G-code number
for(const nn of [3,6,7,9,11]){
 for(const ctrl of ["haas","fanuc"]){
  r=solve({ctrl,type:"od",stock:100,fin:80,u:0.4,mode:"passes",n:nn});
  assert.ok(!/\.\d{4,}/.test(r.g71),"G71 <= 3dp "+ctrl+" "+nn);n++;
  assert.ok(!/\.\d{4,}/.test(r.g73),"G73 <= 3dp "+ctrl+" "+nn);n++;
  assert.ok(r.doc*nn>=r.total-1e-9,"rounded-up DOC never leaves extra skim pass "+nn);n++;
 }
}

// Errors
const bad=[
 {type:"od",stock:80,fin:100,u:0.4,mode:"doc",doc:2},
 {type:"id",stock:70,fin:50,u:0.4,mode:"doc",doc:2},
 {type:"od",stock:80.4,fin:80,u:0.4,mode:"doc",doc:2},
 {type:"od",stock:"",fin:80,u:0.4,mode:"doc",doc:2},
 {type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:0},
 {type:"od",stock:100,fin:80,u:0.4,mode:"passes",n:2.5},
 {type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:2,r71:-0.5},
 {type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:2,F:-0.2}
];
for(const b of bad){let threw=false;try{solve(b)}catch(e){threw=true}assert.ok(threw,"should reject "+JSON.stringify(b));n++}

console.log("ok  g71-g73 tests ("+n+" checks)");
