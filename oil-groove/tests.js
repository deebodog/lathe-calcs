const fs=require("fs"),src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve,W,autoRamp}=m.exports,A=require("assert");
let n=0;const T=(name,f)=>{f();n++;console.log("ok  "+name)};

const base={D:120,zc:-30,up:0.159,lo:0.072,R:1.5,d:1.5,ch:0.5,xs:116.9,a:0.3,f:0.1,u:0.2,w:0};
const DEF=["G00 X116.9","G00 Z-24.392","G41 G01 Z-26.392 F0.1","G73 U-1.5 W0. R6","G73 P10 Q40 U-0.2 W0. F0.1","N10 G01 X116.9 Z-26.392","N20 G01 X121.408 Z-28.646","N30 G03 X121.408 Z-31.354 R1.5","N40 G01 X116.9 Z-33.608","G70 P10 Q40","G40 G01 X115.9","G00 Z50."].join("\n");

T("default sample matches O01873 finish lines",()=>{
 const q=solve(base);
 A.equal(q.prog,DEF);
 A.equal(q.n,6);
 A.ok(Math.abs(q.mean-120.1155)<1e-12);
 const l=q.prog.split("\n");
 A.equal(l[5],"N10 G01 X116.9 Z-26.392");
 A.equal(l[6],"N20 G01 X121.408 Z-28.646");
 A.equal(l[7],"N30 G03 X121.408 Z-31.354 R1.5");
 A.equal(l[8],"N40 G01 X116.9 Z-33.608");
});

T("ramp points sit on the 45° chamfer lines and arc points sit on the R circle",()=>{
 const q=solve(base),rc=q.rc;
 A.ok(Math.abs((q.Xa/2-q.Xs/2)-(q.Zs-q.Za))<1e-12,"front ramp is 45°");
 A.ok(Math.abs((q.Xb/2-q.Xs/2)-(q.Ze-q.Zb)*-1)<1e-12,"back ramp is 45°");
 A.ok(Math.abs((q.mean/2+q.ch+q.zf)-q.Zs-q.Xs/2)<1e-12);
 A.ok(Math.abs(Math.hypot(q.Xa/2-rc,q.Za-q.zc)-q.R)<1e-12);
 A.ok(Math.abs(Math.hypot(q.Xb/2-rc,q.Zb-q.zc)-q.R)<1e-12);
 const ang=Math.atan2(q.Za-q.zc,q.Xa/2-rc)*180/Math.PI;
 A.ok(Math.abs(ang-64.471)<0.01);
});

T("first pass is always clear of the finished bore",()=>{
 for(const a of [0.1,0.25,0.3,0.35,0.5,0.7,1,1.4,3])for(const d of [0.8,1,1.5])for(const u of [0,0.1,0.2,0.5]){
  if(u/2>=d)continue;
  const q=solve({...base,d,R:d,ch:0.2,a,u});
  A.ok(q.bot-2*q.s1<q.mean-1e-12,`a${a} d${d} u${u} first bottom ${q.bot-2*q.s1} vs bore ${q.mean}`);
  A.ok(Math.abs(q.relief-q.a*(q.n-1))<1e-12);
  A.ok(Math.abs((q.s1-q.relief)-q.u/2)<1e-12);
 }
});

T("exact multiple still gets an air pass: depth 1.5, U0, 0.5 per pass",()=>{
 const q=solve({...base,u:0,a:0.5});
 A.equal(q.n,5);A.ok(Math.abs(q.s1-2)<1e-12);
 A.equal(q.prog.split("\n")[3],"G73 U-2. W0. R5");
});

T("G41 is a Z move at ramp X before the cycle; G40 is an X move after G70",()=>{
 const q=solve(base),l=q.prog.split("\n");
 A.equal(l[0],"G00 X116.9");
 A.equal(l[2],"G41 G01 Z-26.392 F0.1");
 A.equal(l[9],"G70 P10 Q40");
 A.equal(l[10],"G40 G01 X115.9");
 A.equal(q.arc,"G03");
 A.ok(!/G01 X120\.116 Z-28\.5/.test(q.prog));
});

T("blank break defaults to 0.5; W allowance is in the second G73 block",()=>{
 const a=solve({...base,ch:""});
 A.equal(a.prog,DEF);
 const q=solve({...base,w:0.05});
 A.equal(q.prog.split("\n")[4],"G73 P10 Q40 U-0.2 W0.05 F0.1");
 A.equal(q.prog.split("\n")[5],"N10 G01 X116.9 Z-26.392");
});

T("positive centre Z is read as negative; blank tolerances mean nominal; blank U/W = 0",()=>{
 const q=solve({D:50,zc:"15",R:1,d:1,ch:0.3,xs:46,a:0.2,f:0.08});
 A.equal(q.zc,-15);A.equal(q.mean,50);
 A.equal(q.prog.split("\n")[4],"G73 P10 Q40 U0. W0. F0.08");
 A.ok(q.Xs===46);
});

T("shallower full-radius groove with break still meets the arc, not the bore",()=>{
 const q=solve({...base,R:2,d:2,zc:-20,a:0.25,u:0.1,ch:0.5,xs:116.9});
 A.ok(Math.abs(Math.hypot(q.Xa/2-q.rc,q.Za-q.zc)-2)<1e-12);
 A.ok(q.Xa>q.mean);
 A.ok(q.prog.split("\n")[7].startsWith("N30 G03 X"));
 A.equal(q.n,9);
});

T("blank Ramp X is mean minus 3.2 floored to 0.1; 113 bore gives 109.8",()=>{
 const a=solve({...base,xs:""});
 A.equal(a.Xs,116.9);
 A.equal(a.prog,DEF);
 const b=solve({D:120,zc:-30,up:0.159,lo:0.072,R:1.5,d:1.5,ch:0.5,a:0.3,f:0.1,u:0.2,w:0});
 A.equal(b.prog,DEF);
 A.equal(autoRamp(120.1155),116.9);
 A.equal(autoRamp(113),109.8);
 const q=solve({...base,D:113,up:0,lo:0,xs:""});
 A.equal(q.Xs,109.8);
 A.equal(q.mean,113);
});

T("bad inputs are rejected",()=>{
 for(const i of [{D:0},{D:""},{R:0},{d:0},{d:2},{zc:""},{a:0},{f:0},{u:3},{a:100},{xs:120.2},{xs:0},{ch:-0.1},{ch:5}])
  A.throws(()=>solve({...base,...i}),`should throw ${JSON.stringify(i)}`);
});

console.log("\nall "+n+" test groups passed");
