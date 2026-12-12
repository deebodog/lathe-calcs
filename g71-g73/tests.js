const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve}=m.exports;
let n=0;
const eq=(a,b,msg)=>{assert.deepStrictEqual(a,b,msg);n++};
const near=(a,b,msg)=>{assert.ok(Math.abs(a-b)<1e-9,`${msg}: got ${a}, want ${b}`);n++};
const dias=r=>r.passes.map(p=>Math.round(p.dia*1e6)/1e6);

// OD, Max DOC 2: stock 100, finish 80, U 0.4 -> total radial 9.8 -> 5 passes x 1.96
let r=solve({type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:2});
near(r.total,9.8,"OD total radial");eq(r.n,5,"OD passes");near(r.doc,1.96,"OD doc");
near(r.I,7.84,"OD G73 I = first-to-last = (n-1)*doc");near(r.pre,80.4,"OD pre-finish");
eq(r.g71,"G71 P100 Q200 U0.4 W0.1 D1.96 F0.25","OD G71 line");
eq(r.g73,"G73 P100 Q200 U0.4 W0. I7.84 K0. D5 F0.25","OD G73 line");
eq(dias(r),[96.08,92.16,88.24,84.32,80.4],"OD pass dias");

// OD, pass-count mode 4: 9.8/4 = 2.45
r=solve({type:"od",stock:"100",fin:"80",u:"0.4",mode:"passes",n:"4"});
eq(r.n,4,"OD n=4");near(r.doc,2.45,"OD doc n=4");near(r.I,7.35,"OD I n=4");
eq(r.g71,"G71 P100 Q200 U0.4 W0.1 D2.45 F0.25","OD G71 n=4");
eq(r.g73,"G73 P100 Q200 U0.4 W0. I7.35 K0. D4 F0.25","OD G73 n=4");
eq(dias(r),[95.1,90.2,85.3,80.4],"OD pass dias n=4");

// ID, Max DOC 2: pre-bore 50, finish 70, U 0.4 -> total 9.8 -> 5 x 1.96, negative U and I
r=solve({type:"id",stock:50,fin:70,u:0.4,mode:"doc",doc:2});
near(r.total,9.8,"ID total");eq(r.n,5,"ID passes");near(r.pre,69.6,"ID pre-finish");
eq(r.g71,"G71 P100 Q200 U-0.4 W0.1 D1.96 F0.25","ID G71 line");
eq(r.g73,"G73 P100 Q200 U-0.4 W0. I-7.84 K0. D5 F0.25","ID G73 line");
eq(dias(r),[53.92,57.84,61.76,65.68,69.6],"ID pass dias");

// ID, pass count 2
r=solve({type:"id",stock:50,fin:70,u:0.4,mode:"passes",n:2});
near(r.doc,4.9,"ID doc n=2");near(r.I,4.9,"ID I n=2");
eq(r.g73,"G73 P100 Q200 U-0.4 W0. I-4.9 K0. D2 F0.25","ID G73 n=2");
eq(dias(r),[59.8,69.6],"ID dias n=2");

// Exact division: total 10, max DOC 2 -> 5 passes, not 6
r=solve({type:"od",stock:100,fin:79.6,u:0.4,mode:"doc",doc:2});
near(r.total,10,"exact total");eq(r.n,5,"exact division no extra pass");near(r.doc,2,"exact doc");

// Max DOC mode: every pass <= max DOC, and equal
for(const [s,f,u,md] of [[100,80,0.4,2],[120,60,0.5,1.5],[65,64,0.2,2],[250,100,1,3.3],[80,30,0,0.7]]){
 r=solve({type:"od",stock:s,fin:f,u,mode:"doc",doc:md});
 assert.ok(r.doc<=md+1e-9,"doc <= max");n++;
 assert.ok(r.passes.every(p=>Math.abs(p.cut-r.doc)<1e-12),"equal cuts");n++;
 near(r.passes[r.n-1].dia,f+u,"last pass = pre-finish");
 near(r.doc*r.n,r.total,"cuts sum to total");
}

// 1 pass: I0 (no step between first and last)
r=solve({type:"od",stock:82,fin:80,u:0.4,mode:"doc",doc:2});
eq(r.n,1,"1 pass");eq(r.g73,"G73 P100 Q200 U0.4 W0. I0. K0. D1 F0.25","1 pass G73");

// U = 0
r=solve({type:"id",stock:50,fin:70,u:0,mode:"passes",n:5});
eq(r.g71,"G71 P100 Q200 U0. W0.1 D2. F0.25","U0 G71");
eq(r.g73,"G73 P100 Q200 U0. W0. I-8. K0. D5 F0.25","U0 G73");

// custom cycle fields
r=solve({type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:2,P:10,Q:60,w71:0.05,w73:0.02,F:0.3});
eq(r.g71,"G71 P10 Q60 U0.4 W0.05 D1.96 F0.3","custom G71");
eq(r.g73,"G73 P10 Q60 U0.4 W0.02 I7.84 K0. D5 F0.3","custom G73");

// G73 D is always a whole number with NO decimal point; G71 D always has one
for(const nn of [1,2,3,7,12,30]){
 for(const ty of ["od","id"]){
  r=ty==="od"?solve({type:"od",stock:100,fin:80,u:0.4,mode:"passes",n:nn}):solve({type:"id",stock:50,fin:70,u:0.4,mode:"passes",n:nn});
  const d=(/ D(\S+)/.exec(r.g73)||[])[1];
  eq(d,String(nn),"G73 D integer no decimal "+ty+" "+nn);
  assert.ok(/ D\d+\./.test(r.g71),"G71 D has decimal");n++;
  // Haas: step between passes = I/(D-1) equals the equal DOC (for n>1)
  if(nn>1)near(Math.abs(r.I)/(nn-1),r.doc,"Haas step I/(D-1) = doc");
  // first cut offset from finish profile = U/2 + I = total - doc ... check first pass
  near(Math.abs(r.passes[0].dia-r.stock)/2,r.doc,"first pass is one DOC from stock");
 }
}

// G73 D simulation check against Haas definition (first offset U/2+I, step I/(D-1), last leaves U/2)
r=solve({type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:2});
{const D=r.n,first=(r.stock-r.fin)/2-(r.u/2+r.I),step=r.I/(D-1);
 near(first,r.doc,"Haas first pass depth from stock");near(step,r.doc,"Haas step");
 near((r.u/2+r.I)-(D-1)*step,r.u/2,"Haas last pass at U/2");}

// Adam's Haas O2063 bore example: U-.2, I-.125, D2 -> 2 cuts of .125 (first-to-last 0.125)
r=solve({type:"id",stock:46.3,fin:47,u:0.2,mode:"passes",n:2});
near(r.total,0.25,"O2063 total");near(r.I,0.125,"O2063 I");
eq(r.g73,"G73 P100 Q200 U-0.2 W0. I-0.125 K0. D2 F0.25","O2063 G73");

// Errors
const bad=[
 {type:"od",stock:80,fin:100,u:0.4,mode:"doc",doc:2},
 {type:"od",stock:80,fin:80,u:0.4,mode:"doc",doc:2},
 {type:"id",stock:70,fin:50,u:0.4,mode:"doc",doc:2},
 {type:"id",stock:70,fin:70,u:0,mode:"doc",doc:2},
 {type:"od",stock:80.4,fin:80,u:0.4,mode:"doc",doc:2},
 {type:"id",stock:69.8,fin:70,u:0.4,mode:"doc",doc:2},
 {type:"od",stock:"",fin:80,u:0.4,mode:"doc",doc:2},
 {type:"od",stock:"abc",fin:80,u:0.4,mode:"doc",doc:2},
 {type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:0},
 {type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:-1},
 {type:"od",stock:100,fin:80,u:0.4,mode:"passes",n:2.5},
 {type:"od",stock:100,fin:80,u:0.4,mode:"passes",n:0},
 {type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:2,P:"x"},
 {type:"od",stock:100,fin:80,u:0.4,mode:"doc",doc:2,F:-0.2}
];
for(const b of bad){let threw=false,msg="";try{solve(b)}catch(e){threw=true;msg=String(e)}assert.ok(threw,"should reject "+JSON.stringify(b));assert.ok(msg.length>5);n++}

// page wiring
const html=fs.readFileSync(__dirname+"/index.html","utf8");
for(const s of ["Equal-Pass G71 / G73","register('sw.js')","Copy G71","Copy G73","manifest.json","Leicester, England"]){assert.ok(html.includes(s),"page has "+s);n++}
console.log("ok  g71-g73 tests ("+n+" checks)");
