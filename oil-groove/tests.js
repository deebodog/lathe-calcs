const fs=require("fs"),src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve,W}=m.exports,A=require("assert");
let n=0;const T=(name,f)=>{f();n++;console.log("ok  "+name)};

const base={D:120,zc:-30,up:0.159,lo:0.072,R:1.5,d:1.5,a:0.3,f:0.1,u:0.2,w:0};

T("default sample: D120 +0.159/+0.072, centre Z-30, R1.5, depth 1.5, 0.3 per pass, U0.2, F0.1",()=>{
 const q=solve(base);
 A.equal(q.prog,["G00 X116.916","G00 Z-28.5","G73 U-1.5 W0. R6","G73 P10 Q30 U-0.2 W0. F0.1","N10 G01 X120.116 Z-28.5","N20 G03 X123.116 Z-30. R1.5","N30 G03 X120.116 Z-31.5 R1.5","G70 P10 Q30"].join("\n"));
 A.equal(q.n,6);
 A.ok(Math.abs(q.s1-1.6)<1e-12);
 A.ok(Math.abs(q.mean-120.1155)<1e-12);
});

T("first pass is always clear of the finished bore (offset strictly more than depth)",()=>{
 for(const a of [0.1,0.25,0.3,0.35,0.5,0.7,1,1.4,3])for(const d of [0.4,0.8,1,1.5])for(const u of [0,0.1,0.2,0.5]){
  if(u/2>=d)continue;
  const q=solve({...base,d,R:Math.max(d,1.5),a,u});
  A.ok(q.s1>d+1e-9,`a${a} d${d} u${u} s1 ${q.s1}`);
  A.ok(Math.abs(q.relief-q.a*(q.n-1))<1e-12);
  A.ok(q.s1-q.a<d+1e-9,"only one pass at/above the bore line");
  A.ok(Math.abs((q.s1-q.relief)-q.u/2)<1e-12,"last pass leaves exactly the allowance");
 }
});

T("exact multiple still gets an air pass: depth 1.5, U0, 0.5 per pass",()=>{
 const q=solve({...base,u:0,a:0.5});
 A.equal(q.n,5);A.ok(Math.abs(q.s1-2)<1e-12);
 A.equal(q.prog.split("\n")[2],"G73 U-2. W0. R5");
});

T("profile starts and ends on the bore diameter, arcs G03, no recut",()=>{
 const q=solve(base),l=q.prog.split("\n");
 A.ok(/^N10 G01 X120\.116 Z-28\.5$/.test(l[4]));
 A.ok(/^N30 G03 X120\.116 Z-31\.5 R1\.5$/.test(l[6]));
 A.equal(q.arc,"G03");
});

T("shallow groove: chord from R and depth, hand check R2 depth 1",()=>{
 const q=solve({...base,R:2,d:1,zc:-20,a:0.25,u:0.1});
 const half=Math.sqrt(4-1);
 A.ok(Math.abs(q.half-half)<1e-12);
 A.equal(q.prog.split("\n")[4],"N10 G01 X120.116 Z"+W(-20+half));
 A.equal(q.prog.split("\n")[5],"N20 G03 X122.116 Z-20. R2.");
 A.equal(q.prog.split("\n")[6],"N30 G03 X120.116 Z"+W(-20-half)+" R2.");
 // floor((1-0.05)/0.25)=3, n=5, relief 1.0, s1 1.05
 A.equal(q.n,5);A.equal(q.prog.split("\n")[2],"G73 U-1. W0. R5");
 A.equal(q.prog.split("\n")[0],"G00 X"+W(120.1155-2.1));
});

T("W allowance moves the start Z and goes in the second block",()=>{
 const q=solve({...base,w:0.05});
 A.equal(q.prog.split("\n")[1],"G00 Z-28.45");
 A.equal(q.prog.split("\n")[3],"G73 P10 Q30 U-0.2 W0.05 F0.1");
});

T("positive centre Z is read as negative; blank tolerances mean nominal; blank U/W = 0",()=>{
 const q=solve({D:50,zc:"15",R:1,d:1,a:0.2,f:0.08});
 A.equal(q.zc,-15);A.equal(q.mean,50);
 A.equal(q.prog.split("\n")[3],"G73 P10 Q30 U0. W0. F0.08");
});

T("bad inputs are rejected",()=>{
 for(const i of [{D:0},{D:""},{R:0},{d:0},{d:2},{zc:""},{a:0},{f:0},{u:3},{a:100}])A.throws(()=>solve({...base,...i}),`should throw ${JSON.stringify(i)}`);
});

console.log("\nall "+n+" test groups passed");
