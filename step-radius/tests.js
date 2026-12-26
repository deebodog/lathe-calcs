const fs=require("fs"),src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve,W}=m.exports,assert=require("assert");
let n=0;
function eq(a,b,msg){assert.equal(a,b,msg);n++}
function ok(c,msg){assert.ok(c,msg);n++}
const B={d:50,D:56,R:4,Z:-40,r:0.8};
const P=(o)=>solve(Object.assign({},B,o)).prog;

// Theoretical G41/G42, tangent to cylinder
eq(P({side:"od",type:"concave"}),"G01 X50.000 Z-36.127\nG02 X56.000 Z-40.000 R4.000","OD concave theo");
eq(P({side:"od",type:"convex"}),"G01 X50.000 Z-36.127\nG03 X56.000 Z-40.000 R4.000","OD convex theo");
eq(P({side:"id",type:"concave"}),"G01 X56.000 Z-36.127\nG03 X50.000 Z-40.000 R4.000","ID concave theo");
eq(P({side:"id",type:"convex"}),"G01 X56.000 Z-36.127\nG02 X50.000 Z-40.000 R4.000","ID convex theo");
eq(P({side:"od",type:"concave",fmt:"ik"}),"G01 X50.000 Z-36.127\nG02 X56.000 Z-40.000 I4.000 K0.000","OD concave I/K");
eq(P({side:"od",type:"convex",fmt:"ik"}),"G01 X50.000 Z-36.127\nG03 X56.000 Z-40.000 I-1.000 K-3.873","OD convex I/K");
eq(P({side:"id",type:"concave",fmt:"ik"}),"G01 X56.000 Z-36.127\nG03 X50.000 Z-40.000 I-4.000 K0.000","ID concave I/K");
eq(P({side:"id",type:"convex",fmt:"ik"}),"G01 X56.000 Z-36.127\nG02 X50.000 Z-40.000 I1.000 K-3.873","ID convex I/K");
// positive shoulder Z normalises to negative
eq(P({side:"od",type:"concave",Z:40}),P({side:"od",type:"concave",Z:-40}),"Z 40 == -40");
eq(solve(Object.assign({},B,{Z:"40"})).Zs,-40);
// defaults
eq(P({}),P({side:"od",type:"concave",tang:"cyl",comp:"comp"}),"defaults OD concave cylinder theoretical");

// G40 manual TNR
eq(P({side:"od",type:"concave",comp:"g40",exit:"face"}),"G01 X50.000 Z-36.927\nG02 X54.615 Z-40.000 R3.200\nG01 X56.000 Z-40.000","OD concave G40 shoulder face");
eq(P({side:"id",type:"concave",comp:"g40",exit:"face"}),"G01 X56.000 Z-36.927\nG03 X51.385 Z-40.000 R3.200\nG01 X50.000 Z-40.000","ID concave G40 shoulder face");
eq(P({side:"od",type:"concave",comp:"g40",exit:"face",fmt:"ik"}),"G01 X50.000 Z-36.927\nG02 X54.615 Z-40.000 I3.200 K0.000\nG01 X56.000 Z-40.000","OD concave G40 I/K");
eq(P({side:"id",type:"concave",comp:"g40",exit:"face",fmt:"ik"}),"G01 X56.000 Z-36.927\nG03 X51.385 Z-40.000 I-3.200 K0.000\nG01 X50.000 Z-40.000","ID concave G40 I/K");
eq(P({side:"od",type:"concave",comp:"g40",exit:"open"}),"G01 X50.000 Z-36.927\nG02 X54.800 Z-40.025 R3.200\nG03 X56.000 Z-40.800 R0.800","OD concave G40 open corner");
eq(P({side:"id",type:"concave",comp:"g40",exit:"open"}),"G01 X56.000 Z-36.927\nG03 X51.200 Z-40.025 R3.200\nG02 X50.000 Z-40.800 R0.800","ID concave G40 open corner");
eq(P({side:"od",type:"concave",comp:"g40",exit:"open",fmt:"ik"}),"G01 X50.000 Z-36.927\nG02 X54.800 Z-40.025 I3.200 K0.000\nG03 X56.000 Z-40.800 I-0.200 K-0.775","OD concave G40 open I/K");
eq(P({side:"od",type:"convex",comp:"g40",start:"cyl"}),"G01 X50.000 Z-36.350\nG03 X56.000 Z-40.800 R4.800","OD convex G40 from cylinder");
eq(P({side:"id",type:"convex",comp:"g40",start:"cyl"}),"G01 X56.000 Z-36.350\nG02 X50.000 Z-40.800 R4.800","ID convex G40 from cylinder");
eq(P({side:"od",type:"convex",comp:"g40",start:"cyl",fmt:"ik"}),"G01 X50.000 Z-36.350\nG03 X56.000 Z-40.800 I-1.800 K-4.450","OD convex G40 cyl I/K");
eq(P({side:"id",type:"convex",comp:"g40",start:"cyl",fmt:"ik"}),"G01 X56.000 Z-36.350\nG02 X50.000 Z-40.800 I1.800 K-4.450","ID convex G40 cyl I/K");
eq(P({side:"od",type:"convex",comp:"g40",start:"face"}),"G01 X48.800 Z-36.152\nG03 X56.000 Z-40.800 R4.800","OD convex G40 from front face");
eq(P({side:"id",type:"convex",comp:"g40",start:"face"}),"G01 X57.200 Z-36.152\nG02 X50.000 Z-40.800 R4.800","ID convex G40 from front face");
eq(P({side:"od",type:"convex",comp:"g40",start:"face",fmt:"ik"}),"G01 X48.800 Z-36.152\nG03 X56.000 Z-40.800 I-1.200 K-4.648","OD convex G40 face I/K");
eq(P({side:"id",type:"convex",comp:"g40",start:"face",fmt:"ik"}),"G01 X57.200 Z-36.152\nG02 X50.000 Z-40.800 I1.200 K-4.648","ID convex G40 face I/K");
// 0.4 nose, concave open corner (Pixel)
eq(P({side:"od",type:"concave",comp:"g40",exit:"open",r:0.4}),"G01 X50.000 Z-36.527\nG02 X55.400 Z-40.013 R3.600\nG03 X56.000 Z-40.400 R0.400","OD concave G40 open r0.4");

// Tangent to shoulder face, theoretical
const dzf=4-Math.sqrt(16-9);
ok(Math.abs(dzf-1.3542486889354093)<1e-12);
eq(P({side:"od",type:"concave",tang:"face"}),"G01 X50.000 Z-38.646\nG02 X56.000 Z-40.000 R4.000","OD concave face theo");
eq(P({side:"id",type:"concave",tang:"face"}),"G01 X56.000 Z-38.646\nG03 X50.000 Z-40.000 R4.000","ID concave face theo");
eq(P({side:"od",type:"convex",tang:"face"}),"G01 X50.000 Z-40.000\nG03 X56.000 Z-41.354 R4.000","OD convex face theo");
eq(P({side:"id",type:"convex",tang:"face"}),"G01 X56.000 Z-40.000\nG02 X50.000 Z-41.354 R4.000","ID convex face theo");

// Distance checks: start and end to centre == R (theoretical) for every mode, plus G40 programmed arcs
function chk(q,label){
 ok(Math.abs(Math.hypot(q.S[0]-q.C[0],q.S[1]-q.C[1])-q.R)<1e-6,label+" start-centre = R");
 ok(Math.abs(Math.hypot(q.E[0]-q.C[0],q.E[1]-q.C[1])-q.R)<1e-6,label+" end-centre = R");
 for(const s of q.segs){if(s.k!=="arc")continue;
  const I=s.c[0]-s.a[0],K=s.c[1]-s.a[1];
  ok(Math.abs(Math.hypot(I,K)-s.R)<1e-6,label+" hypot(I,K) = arc R");
  ok(Math.abs(Math.hypot(s.b[0]-s.c[0],s.b[1]-s.c[1])-s.R)<1e-6,label+" end to centre = arc R");
 }
}
for(const side of ["od","id"])for(const type of ["concave","convex"])for(const tang of ["cyl","face"])for(const comp of ["comp","g40"])for(const ex of ["face","open"])for(const st of ["cyl","face"])for(const d of [50,46,48]){
 const q=solve(Object.assign({},B,{d,side,type,tang,comp,exit:ex,start:st}));
 chk(q,[side,type,tang,comp,ex,st,d].join(" "));
}
// tangent-to-face: centre positions as specified
let q=solve(Object.assign({},B,{side:"od",type:"concave",tang:"face"}));
ok(Math.abs(q.C[0]-28)<1e-12&&Math.abs(q.C[1]-(-40+4))<1e-12,"OD concave face centre (D/2, Zs+R)");
q=solve(Object.assign({},B,{side:"od",type:"convex",tang:"face"}));
ok(Math.abs(q.C[0]-25)<1e-12&&Math.abs(q.C[1]-(-40-4))<1e-12,"OD convex face centre (d/2, Zs-R)");
q=solve(Object.assign({},B,{side:"id",type:"concave",tang:"face"}));
ok(Math.abs(q.C[0]-25)<1e-12&&Math.abs(q.C[1]-(-36))<1e-12,"ID concave face centre (d/2, Zs+R)");
q=solve(Object.assign({},B,{side:"id",type:"convex",tang:"face"}));
ok(Math.abs(q.C[0]-28)<1e-12&&Math.abs(q.C[1]-(-44))<1e-12,"ID convex face centre (D/2, Zs-R)");

// Full 90 fallback h >= R
eq(P({d:46,side:"od",type:"concave"}),"G01 X46.000 Z-36.000\nG02 X54.000 Z-40.000 R4.000\nG01 X56.000 Z-40.000","full OD concave theo");
eq(P({d:46,side:"od",type:"concave",comp:"g40"}),"G01 X46.000 Z-36.800\nG02 X52.400 Z-40.000 R3.200\nG01 X56.000 Z-40.000","full OD concave G40");
eq(P({d:46,side:"id",type:"concave"}),"G01 X56.000 Z-36.000\nG03 X48.000 Z-40.000 R4.000\nG01 X46.000 Z-40.000","full ID concave theo");
eq(P({d:46,side:"id",type:"concave",comp:"g40"}),"G01 X56.000 Z-36.800\nG03 X49.600 Z-40.000 R3.200\nG01 X46.000 Z-40.000","full ID concave G40");
eq(P({d:46,side:"od",type:"convex"}),"G01 X46.000 Z-36.000\nG01 X48.000 Z-36.000\nG03 X56.000 Z-40.000 R4.000","full OD convex theo");
eq(P({d:46,side:"od",type:"convex",comp:"g40"}),"G01 X46.000 Z-36.000\nG01 X46.400 Z-36.000\nG03 X56.000 Z-40.800 R4.800","full OD convex G40 cyl");
eq(P({d:46,side:"od",type:"convex",comp:"g40",start:"face"}),"G01 X44.400 Z-36.000\nG01 X46.400 Z-36.000\nG03 X56.000 Z-40.800 R4.800","full OD convex G40 face");
eq(P({d:50,D:62,R:4,Z:-40,side:"od",type:"convex",comp:"g40"}),"G01 X50.000 Z-36.000\nG01 X52.400 Z-36.000\nG03 X62.000 Z-40.800 R4.800","Sanjay h>R OD convex cyl");
eq(P({d:50,D:62,R:4,Z:-40,side:"id",type:"convex",comp:"g40"}),"G01 X62.000 Z-36.000\nG01 X59.600 Z-36.000\nG02 X50.000 Z-40.800 R4.800","Sanjay h>R ID convex cyl");
eq(P({d:46,side:"id",type:"convex"}),"G01 X56.000 Z-36.000\nG01 X54.000 Z-36.000\nG02 X46.000 Z-40.000 R4.000","full ID convex theo");
eq(P({d:46,side:"id",type:"convex",comp:"g40"}),"G01 X56.000 Z-36.000\nG01 X55.600 Z-36.000\nG02 X46.000 Z-40.800 R4.800","full ID convex G40 cyl");
eq(P({d:46,side:"id",type:"convex",comp:"g40",start:"face"}),"G01 X57.600 Z-36.000\nG01 X55.600 Z-36.000\nG02 X46.000 Z-40.800 R4.800","full ID convex G40 face");
eq(P({d:48,side:"od",type:"concave",comp:"g40"}),"G01 X48.000 Z-36.800\nG02 X54.400 Z-40.000 R3.200\nG01 X56.000 Z-40.000","h=R OD concave G40");
eq(P({d:48,side:"od",type:"convex",comp:"g40"}),"G01 X48.000 Z-36.067\nG03 X56.000 Z-40.800 R4.800","h=R OD convex G40 cyl");
eq(P({d:48,side:"od",type:"convex",comp:"g40",start:"face"}),"G01 X46.400 Z-36.000\nG03 X56.000 Z-40.800 R4.800","h=R OD convex G40 face");
// Regression: tang=face concave ignores stale exit="open"
eq(P({tang:"face",side:"od",type:"concave",comp:"g40",exit:"open"}),P({tang:"face",side:"od",type:"concave",comp:"g40",exit:"face"}),"tang=face ignores exit=open");
eq(P({tang:"face",side:"id",type:"concave",comp:"g40",exit:"open"}),P({tang:"face",side:"id",type:"concave",comp:"g40",exit:"face"}),"tang=face ID ignores exit=open");
// Regression: tang=face convex respects start="cyl" (no gouge) vs start="face"
eq(P({tang:"face",side:"od",type:"convex",comp:"g40"}),"G01 X50.000 Z-40.067\nG03 X55.600 Z-41.625 R4.800\nG03 X56.000 Z-42.154 R0.800","tang=face OD convex G40 cyl");
eq(P({tang:"face",side:"od",type:"convex",comp:"g40",start:"face"}),"G01 X48.400 Z-40.000\nG03 X55.600 Z-41.625 R4.800\nG03 X56.000 Z-42.154 R0.800","tang=face OD convex G40 face");
ok(solve(Object.assign({},B,{d:46})).full===true,"h>R flagged full");
ok(solve(Object.assign({},B,{d:48})).full===true,"h=R flagged full");
ok(solve(B).full===false,"h<R partial");
// full 90 ignores tangent-to choice
eq(P({d:46,tang:"face",side:"od",type:"convex",comp:"g40"}),P({d:46,side:"od",type:"convex",comp:"g40"}),"full ignores tangent");
// benchmark full 90 spec: R=4 r=0.8 R_eff 3.2, Z_start_tip = Zs+3.2, X_end_tip = d+2*3.2
{const f=solve(Object.assign({},B,{d:46,comp:"g40"}));const a=f.segs[0];ok(Math.abs(a.a[1]-(-40+3.2))<1e-6);ok(Math.abs(2*f.segs[0].b[0]-(46+2*3.2))<1e-9);ok(Math.abs(f.segs[0].b[1]-(-40))<1e-9)}

// Guardrails
assert.throws(()=>solve(Object.assign({},B,{D:50})),/more than small diameter/);n++;
assert.throws(()=>solve(Object.assign({},B,{D:40})),/more than small diameter/);n++;
assert.throws(()=>solve(Object.assign({},B,{R:0})),/Radius R/);n++;
assert.throws(()=>solve(Object.assign({},B,{d:""})),/Small diameter/);n++;
assert.throws(()=>solve(Object.assign({},B,{Z:""})),/Shoulder Z/);n++;
assert.throws(()=>solve(Object.assign({},B,{comp:"g40",r:""})),/Nose radius/);n++;
assert.throws(()=>solve(Object.assign({},B,{comp:"g40",type:"concave",r:4})),/more than nose radius/);n++;
assert.throws(()=>solve(Object.assign({},B,{comp:"g40",type:"concave",r:4.5})),/more than nose radius/);n++;
// BC <= r : h small so arc Z length <= r. h=0.05, BC=sqrt(16-(4-0.05)^2)=0.630
{const h=0.05,BC=Math.sqrt(16-(4-h)**2);ok(BC<0.8);
 assert.throws(()=>solve(Object.assign({},B,{d:56-2*h,comp:"g40",type:"concave"})),/Nose hits Z shoulder/);n++;
 assert.throws(()=>solve(Object.assign({},B,{d:56-2*h,comp:"g40",type:"concave",side:"id"})),/Nose hits Z shoulder/);n++;
 ok(solve(Object.assign({},B,{d:56-2*h,type:"concave"})).prog.length>0,"theoretical OK when BC<r");
}
// Pixel repro: tang=face concave d=50 D=54 R=4 Z=-40 r=0.8 (dzArc=0.536 < r, but h=2 > r -> valid, Z-39.766)
eq(P({d:50,D:54,R:4,Z:-40,tang:"face",comp:"g40",type:"concave",r:0.8}),"G01 X50.000 Z-39.766\nG02 X52.400 Z-40.000 R3.200\nG01 X54.000 Z-40.000","Pixel tang=face concave valid");
// tangent to face concave: h <= r -> guard (d=50, D=51.6 -> h=0.8 <= r=0.8)
assert.throws(()=>solve(Object.assign({},B,{d:50,D:51.6,tang:"face",comp:"g40",type:"concave",r:0.8})),/Nose hits Z shoulder/);n++;
// convex G40 allowed with r >= R
ok(P({comp:"g40",type:"convex",r:4}).length>0);

// inch: same numbers, units flag
eq(solve(Object.assign({},B,{units:"inch"})).units,"inch");
eq(solve(Object.assign({},B,{units:"inch"})).prog,P({}));
eq(solve(Object.assign({},B,{ctrl:"haas"})).ctrl,"haas");

// G40 nose path never cuts inside the part: sample programmed tip path, offset back to nose centre, distance to part arc centre
function noseCheck(o,label){
 const q=solve(Object.assign({},B,o));
 const qq=q.q;
 for(const s of q.segs){if(s.k!=="arc"||s.roll)continue;
  for(let k=0;k<=40;k++){
   // point on programmed arc
   const a0=Math.atan2(s.a[1]-s.c[1],s.a[0]-s.c[0]);let da=Math.atan2(s.b[1]-s.c[1],s.b[0]-s.c[0])-a0;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
   const a=a0+da*k/40;const tp=s.c[0]+s.R*Math.cos(a),tz=s.c[1]+s.R*Math.sin(a);
   const nc=[tp+qq*q.r,tz+q.r];
   const dist=Math.hypot(nc[0]-q.C[0],nc[1]-q.C[1]);
   ok(Math.abs(dist-q.Re)<1e-6,label+" nose centre on offset circle");
  }
 }
}
noseCheck({side:"od",type:"concave",comp:"g40",exit:"face"},"nc1");
noseCheck({side:"od",type:"convex",comp:"g40",start:"face"},"nc2");
noseCheck({side:"id",type:"concave",comp:"g40",exit:"open"},"nc3");
noseCheck({side:"od",type:"convex",tang:"face",comp:"g40"},"nc4");

console.log("ok  step-radius tests:",n,"checks");
