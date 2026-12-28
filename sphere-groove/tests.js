const fs=require("fs"),src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve,W3,TX}=m.exports,assert=require("assert");
let n=0;
function eq(a,b,msg){assert.equal(a,b,msg);n++}
function ok(c,msg){assert.ok(c,msg);n++}
function near(a,b,tol,msg){assert.ok(Math.abs(a-b)<=tol,msg+" got "+a+" want "+b);n++}
function throws(f,msg){let t=false;try{f()}catch(e){t=true}ok(t,msg)}
const B={SR:50,B:97.6,clr:1,Zc:-12.7,Rs:"49.5, 49.85, 50",Zg:-19.2,W:2,r:1.5,c:0.05,tnr:0.4};
const S=o=>solve(Object.assign({},B,o));

// ---- Test case ----
const q=S({});
eq(q.D,96.6,"pass start X = bore - clearance");
eq(W3(q.D),"96.600");
near(q.passes[0].zf,-1.8667179488,1e-9);near(q.passes[0].zb,-23.5332820512,1e-9);
near(q.passes[1].zf,-0.3657995800,1e-9);near(q.passes[1].zb,-25.0342004200,1e-9);
near(q.passes[2].zf,0.2271033105,1e-9);near(q.passes[2].zb,-25.6271033105,1e-9);
eq(W3(q.meet.zf),"-1.811","sphere meets bore front");
eq(W3(q.meet.zb),"-23.589","sphere meets bore back");
eq(q.prog,[
"G01 G41 X96.600 Z-1.867",
"G03 X96.600 Z-23.533 R49.500",
"G01 X96.600 Z-0.366",
"G03 X96.600 Z-25.034 R49.850",
"G01 X96.600 Z0.227",
"G03 X96.600 Z-25.627 R50.000",
"G01 G41 X99.292 Z-18.200",
"G03 X98.767 Z-20.200 R1.500"].join("\n"),"test case program");
eq(W3(2*q.g.C[0]),"96.828","arc centre dia");
// Arc centre Z is -19.05549 by geometry, which rounds to -19.055 (a brief said -19.056).
near(q.g.C[1],-19.0554869826,1e-9,"arc centre Z");
eq(W3(q.g.C[1]),"-19.055");
near(q.g.depth,0.3295159,1e-6);eq(q.g.depth.toFixed(2),"0.33","depth 2 d.p.");
// Breakthrough = straight chord between the two groove-circle / SR-circle intersections.
near(q.bt.chord,1.8983986,1e-6);eq(q.bt.chord.toFixed(2),"1.90","breakthrough");
eq(W3(q.g.peak),"99.828","peak dia = 2*(arc centre radial + r)");
eq(q.warns.length,0,"no warnings on test case");

// Rounding rule: groove point X truncated toward zero to 3 d.p.; everything else rounded (half up) to 3 d.p.
eq(TX(99.29254755519169),"99.292");eq(TX(98.76745415368366),"98.767");
eq(W3(99.29254755519169),"99.293");eq(TX(12.3459),"12.345");eq(TX(-12.3459),"-12.345");eq(TX(0.0004),"0.000");

// Defaults: clearance 1.0 on dia, c 0.05
eq(S({clr:""}).D,96.6,"default clearance 1");
eq(S({clr:undefined}).D,96.6);
near(S({c:""}).g.depth,q.g.depth,1e-12,"default c 0.05");
// Clearance other values
eq(S({clr:0}).D,97.6);eq(S({clr:2}).prog.split("\n")[0],"G01 G41 X95.600 Z"+W3(S({clr:2}).passes[0].zf));

// Sphere centre from finish pass Z ends (midpoint)
const e=S({zmode:"ends",Zc:"",Zf:0.22710331048685184,Zb:-25.627103310486852});
near(e.Zc,-12.7,1e-9);eq(e.prog,q.prog,"ends midpoint == Zc");
eq(S({zmode:"ends",Zf:"0.227",Zb:"-25.627"}).prog,q.prog);

// Arc direction: bore going -Z, arc bulges outward into the wall -> G03 (checked by cross product in Z-radial plane)
function dir(C,S0,E){const cr=(S0[1]-C[1])*(E[0]-C[0])-(S0[0]-C[0])*(E[1]-C[1]);return cr<0?"G02":"G03"}
eq(dir([0,-12.7],[48.3,0.2271],[48.3,-25.6271]),"G03","sphere pass direction");
eq(dir(q.g.C,q.g.p1,q.g.p2),"G03","groove direction");
ok(q.g.C[0]<q.g.p1[0]&&q.g.C[0]<q.g.p2[0],"groove arc centre on axis side, arc bulges outward");

// ---- Guards ----
throws(()=>S({Rs:"48.3"}),"R = D/2 blocked");
throws(()=>S({Rs:"40"}),"R < D/2 blocked");
throws(()=>S({Rs:""}),"no radii");
throws(()=>S({Rs:"abc"}),"bad radius");
throws(()=>S({SR:""}),"SR required");
throws(()=>S({B:0}),"B required");
throws(()=>S({clr:-1}),"negative clearance");
throws(()=>S({clr:100}),"clearance >= bore");
throws(()=>S({Zc:""}),"Zc required");
throws(()=>S({zmode:"ends",Zf:1}),"both ends required");
throws(()=>S({W:3.2}),"r < W/2 blocked");
throws(()=>S({r:0}),"r required");
throws(()=>S({Zg:-70}),"groove end beyond SR - c");
throws(()=>S({comp:"g40",tnr:1.5}),"TNR >= r blocked in G40");
throws(()=>S({comp:"g40",tnr:""}),"TNR required in G40");
const w41=S({tnr:1.5});ok(w41.warns.some(x=>/TNR/.test(x)),"TNR >= r warns in G41");eq(w41.grooveLines,q.grooveLines,"G41 output unaffected by TNR");
const shallow=S({W:0.5});ok(shallow.warns.some(x=>/does not reach/.test(x)),"depth <= 0 warning");
const beyond=S({Zg:-2});ok(beyond.warns.some(x=>/beyond/.test(x)),"groove end beyond sphere/bore warning");
const beyond2=S({Zg:-24.5,W:1});ok(beyond2.warns.some(x=>/beyond/.test(x)),"back groove end beyond sphere/bore warning");

// ---- Inverse mode ----
for(const w of [0.8,1.2,1.6,2,2.4,2.8]){
 const d=S({W:w}).g.depth;
 const iv=S({gmode:"depth",dep:d,W:""});
 near(iv.w,w,1e-6,"inverse round trip W="+w);
 eq(iv.prog,S({W:w}).prog,"inverse program matches W="+w);
}
const iv=S({gmode:"depth",dep:0.33});near(iv.g.depth,0.33,1e-9);near(iv.w,2.001,0.002);
throws(()=>S({gmode:"depth",dep:5}),"unreachable depth");
throws(()=>S({gmode:"depth",dep:""}),"depth required");

// ---- G40 vs G41 ----
// G40 convention (same as step-radius ID / bore Tip 2):
//  nose centre = profile point moved TNR toward the groove arc centre along the radius from that centre;
//  imaginary tip = nose centre + TNR radial (X) and - TNR in Z; programmed arc radius = r - TNR.
for(const tnr of [0.2,0.4,0.8]){
 const a=S({tnr}),g=S({tnr,comp:"g40"});
 near(Math.hypot(g.tc.n1[0]-a.g.p1[0],g.tc.n1[1]-a.g.p1[1]),tnr,1e-12,"nose centre offset TNR at start");
 near(Math.hypot(g.tc.n2[0]-a.g.p2[0],g.tc.n2[1]-a.g.p2[1]),tnr,1e-12,"nose centre offset TNR at end");
 near(Math.hypot(g.tc.n1[0]-a.g.C[0],g.tc.n1[1]-a.g.C[1]),a.r-tnr,1e-12,"nose centre on r - TNR circle");
 near(g.tc.t1[0]-g.tc.n1[0],tnr,1e-12);near(g.tc.t1[1]-g.tc.n1[1],-tnr,1e-12);
 near(g.tc.t2[0]-g.tc.n2[0],tnr,1e-12);near(g.tc.t2[1]-g.tc.n2[1],-tnr,1e-12);
 near(Math.hypot(g.tc.t1[0]-g.tc.C[0],g.tc.t1[1]-g.tc.C[1]),a.r-tnr,1e-12,"tip path radius r - TNR");
 ok(g.grooveLines.startsWith("G01 G40 "),"G40 line starts G01 G40");
 ok(g.grooveLines.includes(" R"+W3(a.r-tnr)),"G40 arc radius r - TNR");
 ok(g.prog.split("\n").slice(0,6).join("\n")!==a.prog.split("\n").slice(0,6).join("\n"),"G40 sphere passes differ from G41");
 near(g.g.depth,a.g.depth,1e-12,"reported numbers are profile values in G40");
}
eq(S({comp:"g40",tnr:0.4}).grooveLines,"G01 G40 X"+TX(2*S({comp:"g40"}).tc.t1[0])+" Z"+W3(S({comp:"g40"}).tc.t1[1])+"\nG03 X"+TX(2*S({comp:"g40"}).tc.t2[0])+" Z"+W3(S({comp:"g40"}).tc.t2[1])+" R1.100");

// ---- Pass radius must not exceed SR ----
for(const comp of ["g41","g40"]){
 assert.throws(()=>S({comp,Rs:"51"}),/R51\.000 is more than sphere radius SR 50\.000/);n++;
 assert.throws(()=>S({comp,Rs:"49.5, 50, 51"}),/more than sphere radius/);n++;
 assert.throws(()=>S({comp,Rs:"50.001"}),/more than sphere radius/);n++;
 ok(S({comp,Rs:"50"}).prog.length>0,"pass R = SR allowed");
}

// Reconstruct the arc from the displayed G-code (minor arc, centre on the axis side).
// Convert Tip 2 programmed points back to the nose centre and return the cut surface radius
// (distance from sphere centre to nose centre + TNR) at samples along the arc.
function cutRadii(start,end,tnr,Zc){
 const st=parse(start),en=parse(end),R=en.R;
 const p1=[st.X/2,st.Z],p2=[en.X/2,en.Z];
 const dx=p2[0]-p1[0],dz=p2[1]-p1[1],d=Math.hypot(dx,dz);
 const h=Math.sqrt(R*R-d*d/4);
 const m=[(p1[0]+p2[0])/2,(p1[1]+p2[1])/2];
 const c1=[m[0]-h*dz/d,m[1]+h*dx/d],c2=[m[0]+h*dz/d,m[1]-h*dx/d];
 const c=c1[0]<c2[0]?c1:c2;
 const a0=Math.atan2(p1[1]-c[1],p1[0]-c[0]),a1=Math.atan2(p2[1]-c[1],p2[0]-c[0]);
 const out=[];
 for(let k=0;k<=40;k++){
  const a=a0+(a1-a0)*k/40;
  const nose=[c[0]+R*Math.cos(a)-tnr,c[1]+R*Math.sin(a)+tnr];
  out.push(Math.hypot(nose[0],nose[1]-Zc)+tnr);
 }
 return out;
}
// ---- G40 sphere passes ----
// Nose centre: D/2 - TNR radial, on the circle R - TNR around the sphere centre.
// Programmed point: Tip 2 imaginary tip = nose centre + TNR radial, - TNR in Z, so X = pass start X.
function parse(L){
 const o={};
 for(const m of L.matchAll(/([XZR])(-?\d+\.\d+)/g))o[m[1]]=Number(m[2]);
 return o;
}
eq(S({comp:"g40",tnr:0.4}).prog.split("\n").slice(0,6).join("\n"),[
"G01 G40 X96.600 Z-2.311",
"G03 X96.600 Z-23.889 R49.100",
"G01 X96.600 Z-0.816",
"G03 X96.600 Z-25.384 R49.450",
"G01 X96.600 Z-0.226",
"G03 X96.600 Z-25.974 R49.600"].join("\n"),"G40 sphere passes TNR 0.4");

for(const tnr of [0.2,0.4,0.8]){
 const a=S({tnr}),g=S({tnr,comp:"g40"});
 const L=g.prog.split("\n");
 ok(L[0].startsWith("G01 G40 "),"G40 starts with G40");
 ok(!g.prog.includes("G41"),"no G41 in G40 output");
 eq(a.prog,S({tnr:0.4}).prog,"G41 output independent of TNR");
 eq(g.grooveLines,S({tnr,comp:"g40",ctrl:"haas"}).grooveLines);
 g.passes.forEach((p,ix)=>{
  const c=p.comp, st=parse(L[2*ix]), en=parse(L[2*ix+1]);
  near(c.t1[0]*2,g.D,1e-12);near(c.t2[0]*2,g.D,1e-12);
  near(c.n1[0],g.D/2-tnr,1e-12);near(c.n2[0],g.D/2-tnr,1e-12);
  near(c.R,p.R-tnr,1e-12);near(en.R,p.R-tnr,0.0005+1e-12);
  eq(dir(c.C,c.t1,c.t2),"G03","G40 pass direction");
  ok(c.t1[1]>c.t2[1],"G40 pass goes -Z");
  const a0=Math.atan2(c.n1[1]-g.Zc,c.n1[0]),a1=Math.atan2(c.n2[1]-g.Zc,c.n2[0]);
  for(let k=0;k<=20;k++){
   const ang=a0+(a1-a0)*k/20;
   const tip=[c.C[0]+c.R*Math.cos(ang),c.C[1]+c.R*Math.sin(ang)];
   const nose=[tip[0]-tnr,tip[1]+tnr];
   near(Math.hypot(nose[0],nose[1]-g.Zc),p.R-tnr,1e-9,"nose centre exactly TNR inside pass radius");
  }
  for(const cr of cutRadii(L[2*ix],L[2*ix+1],tnr,g.Zc))near(cr,p.R,0.002,"G40 displayed code cuts the pass radius");
 });
}
// With TNR 0.4 the old uncompensated output did not follow the sphere; the new output does.
// Tip 2: at the sphere middle the tip itself is the outer edge, so the error varies along the arc.
{
 const tnr=0.4,g=S({comp:"g40",tnr}),a=S({tnr});
 const G=g.prog.split("\n"),A=a.prog.split("\n");
 g.passes.forEach((p,ix)=>{
  const newErr=Math.max(...cutRadii(G[2*ix],G[2*ix+1],tnr,g.Zc).map(v=>Math.abs(v-p.R)));
  const old=cutRadii(A[2*ix],A[2*ix+1],tnr,a.Zc);
  const oldOver=Math.max(...old.map(v=>v-p.R));
  ok(newErr<0.002,"compensated pass follows the sphere within rounding");
  ok(oldOver>0.05,"old uncompensated pass cut oversize on part of the arc");
  ok(newErr<oldOver/10,"compensation removes the oversize");
  eq(parse(G[2*ix+1]).R,Number((p.R-tnr).toFixed(3)),"G40 pass radius reduced by TNR");
 });
}
// G41 unchanged apart from G41 on the first sphere pass
eq(q.prog.split("\n")[0],"G01 G41 X96.600 Z-1.867");
eq(q.prog.split("\n").slice(1,6).filter(l=>/G4[01]/.test(l)).length,0,"only first sphere pass carries G41");
eq(q.grooveLines,"G01 G41 X99.292 Z-18.200\nG03 X98.767 Z-20.200 R1.500","G41 groove unchanged");
eq(S({ctrl:"haas"}).prog,q.prog);

// G40 impossible passes are blocked
throws(()=>S({comp:"g40",tnr:0.4,B:0.6,clr:0,SR:50,Rs:"50"}),"G40 TNR larger than start radius blocked");
assert.throws(()=>S({comp:"g40",SR:1,B:1.2,clr:0,Rs:"1",tnr:1.2,r:1.5,Zc:0,Zg:0,W:0.2}),/G40: TNR must be less than pass radius/);n++;

// ---- Controller toggle ----
eq(S({ctrl:"haas"}).prog,S({ctrl:"fanuc"}).prog,"no cycle blocks, so Fanuc and Haas output identical");
eq(S({ctrl:"haas"}).ctrl,"haas");eq(S({}).ctrl,"fanuc");

// ---- Sweep ----
for(const SR of [20,35,50,80])for(const B0 of [SR*1.2,SR*1.6,SR*1.9])for(const clr of [0,0.5,1,2]){
 for(const w of [1,2,2.6]){
  const inp={SR,B:B0,clr,Zc:-SR/4,Rs:[SR-0.5,SR-0.15,SR].join(","),Zg:-SR/4-SR/8,W:w,r:1.5,c:0.05,tnr:0.4};
  let s;try{s=solve(inp)}catch(err){continue}
  const D=B0-clr;
  for(const p of s.passes){
   near(Math.hypot(D/2,p.zf-s.Zc),p.R,1e-9,"pass front on circle");
   near(Math.hypot(D/2,p.zb-s.Zc),p.R,1e-9,"pass back on circle");
   ok(p.zf>p.zb,"front > back");
  }
  if(s.meet){near(Math.hypot(B0/2,s.meet.zf-s.Zc),SR,1e-9);near(Math.hypot(B0/2,s.meet.zb-s.Zc),SR,1e-9)}
  near(Math.hypot(s.g.p1[0],s.g.Z1-s.Zc),SR-0.05,1e-9,"groove start on SR - c");
  near(Math.hypot(s.g.p2[0],s.g.Z2-s.Zc),SR-0.05,1e-9,"groove end on SR - c");
  near(Math.hypot(s.g.p1[0]-s.g.C[0],s.g.Z1-s.g.C[1]),1.5,1e-9,"start on groove circle");
  near(Math.hypot(s.g.p2[0]-s.g.C[0],s.g.Z2-s.g.C[1]),1.5,1e-9,"end on groove circle");
  near(s.g.depth,s.g.dist+1.5-SR,1e-12);
  if(s.bt){near(Math.hypot(s.bt.i1[0],s.bt.i1[1]-s.Zc),SR,1e-7);near(Math.hypot(s.bt.i1[0]-s.g.C[0],s.bt.i1[1]-s.g.C[1]),1.5,1e-7)}
  const lines=s.prog.split("\n");
  eq(lines.length,s.passes.length*2+2);
  for(const L of lines)ok(/^(G01|G03)( G4[01])?( X-?\d+\.\d{3})?( Z-?\d+\.\d{3})?( R\d+\.\d{3})?$/.test(L),"line format "+L);
  const iv=solve(Object.assign({},inp,{gmode:"depth",dep:s.g.depth}));
  near(iv.w,w,1e-6,"sweep inverse");
 }
}

// ---- Show the maths ----
{
 const {mathSteps,mathFail,calcMath}=m.exports;
 const map=steps=>Object.fromEntries(steps.map(st=>[st.id,st]));
 const def=S({}), dm=map(mathSteps(def,B));
 eq(dm.startX.expr,"97.6−1");eq(dm.startX.answer,"96.600");
 eq(dm.startR.answer,"48.300");
 eq(dm["gx1.d"].expr,"18.2−12.7","d front");
 eq(dm["gx2.d"].expr,"20.2−12.7");
 eq(dm.gx2.answer,"98.767");eq(dm.gx1.answer,"99.292");
 eq(dm.gx2.expr,"2√((50−0.05)²−7.5²)");
 eq(dm["pass2.start"].expr,dm["pass2.h"].answer.replace(/0+$/,"").replace(/\.$/,"")+"−12.7");
 eq(dm["pass2.start"].answer,"0.227");
 eq(dm["pass2.start"].z,"Z0.227");
 ok(/in front of the face/i.test(dm["pass2.start"].note),"explains point in front of face");
 eq(dm["pass2.end"].z,"Z-25.627");
 eq(dm.g1.answer,"18.200");eq(dm.g2.answer,"20.200");
 eq(dm.check.answer,"PASS");
 ok(!dm.centre,"no midpoint step when centre entered directly");
 ok(!Object.keys(dm).some(k=>k.startsWith("g40.")),"no G40 steps in G41");

 function checkMaths(i,label){
  const q=solve(i),steps=mathSteps(q,i),M=map(steps),L=q.prog.split("\n");
  const parseLine=l=>parse(l);
  eq(M.startX.answer,W3(q.D),label+" start X");
  q.passes.forEach((p,k)=>{
   const st=parseLine(L[2*k]),en=parseLine(L[2*k+1]);
   if(!q.g40){
    eq(M.startX.answer,W3(st.X));eq(M.startX.answer,W3(en.X));
    eq(M["pass"+k+".start"].z,"Z"+W3(st.Z),label+" pass start");
    eq(M["pass"+k+".end"].z,"Z"+W3(en.Z),label+" pass end");
   }else{
    const e="g40.p"+k;
    eq(M[e+".x"].answer,W3(st.X));eq(M[e+".x"].answer,W3(en.X));
    eq(M[e+".start"].z,"Z"+W3(st.Z),label+" G40 pass start");
    eq(M[e+".end"].z,"Z"+W3(en.Z),label+" G40 pass end");
    eq(M[e+".r"].answer,W3(en.R),label+" G40 pass radius");
   }
  });
  if(q.meet){
   eq(M["meet.start"].z,"Z"+W3(q.meet.zf));eq(M["meet.end"].z,"Z"+W3(q.meet.zb));
  }
  eq(M.g1.z,"Z"+W3(q.g.Z1));eq(M.g2.z,"Z"+W3(q.g.Z2));
  const gs=parseLine(L[L.length-2]),ge=parseLine(L[L.length-1]);
  if(!q.g40){
   eq(M.gx1.answer,W3(gs.X),label+" groove front X");
   eq(M.gx2.answer,W3(ge.X),label+" groove back X");
   eq(M.g1.z,"Z"+W3(gs.Z));eq(M.g2.z,"Z"+W3(ge.Z));
  }else{
   eq(M["g40.g1.x"].answer,W3(gs.X),label+" G40 groove front X");
   eq(M["g40.g2.x"].answer,W3(ge.X),label+" G40 groove back X");
   eq(M["g40.g1.z"].z,"Z"+W3(gs.Z),label+" G40 groove front Z");
   eq(M["g40.g2.z"].z,"Z"+W3(ge.Z),label+" G40 groove back Z");
   eq(M["g40.gr"].answer,W3(ge.R),label+" G40 groove radius");
  }
  eq(W3(Number(M.chord.answer)),W3(q.g.d),"chord");
  eq(W3(2*Number(M.arcR.answer)).slice(0,3),W3(2*q.g.C[0]).slice(0,3));
  near(2*Number(M.arcR.answer),2*q.g.C[0],0.00101);
  eq(M.arcZ.z,"Z"+W3(q.g.C[1]));
  eq(M.depth.answer,W3(Math.abs(q.g.depth)),label+" groove depth");
  eq(M.check.answer,"PASS");
  if(i.zmode==="ends")eq(M.centre.answer,W3(Math.abs(q.Zc)),label+" midpoint");
  if(q.inv)eq(M.invW.answer,W3(q.w),label+" inverse W");

  for(const st of steps){
   ok(st.formula.length>0&&st.answer.length>0,label+" "+st.id+" has formula and answer");
   const text=[st.label,st.formula,st.expr,st.answer,st.note].join(" ");
   ok(!/(?:^|[(=,:×÷+√≥→])\s*[-−–]\s*\d/.test(text)&&!/[-−–]\s*\d/.test(st.answer)&&!/^\s*[-−–]/.test(st.expr),label+" "+st.id+" negative distance: "+text);
   ok(!/(^|\s)[-−–]/.test([st.answer,st.expr].join(" ")),label+" leading minus "+st.id);
   if(st.z)ok(/^Z(?:-\d+\.\d{3}|\d+\.\d{3})$/.test(st.z),"program Z "+st.z);
   if(st.id!=="check"&&st.id!=="invW"){
    const ev=calcMath(st.expr);
    ok(isFinite(ev)&&ev>=-1e-9,label+" "+st.id+" calculator expression "+st.expr+" = "+ev);
    const trunc=st.id==="gx1"||st.id==="gx2"||st.id==="rad1"||st.id==="rad2"||/^g40\.g[12]\.x$/.test(st.id);
    const dp=(st.answer.split(".")[1]||"").length;
    let shown;
    if(dp===3)shown=trunc?TX(Math.abs(ev)):W3(Math.abs(ev));
    else{
     const f=Math.pow(10,dp);
     shown=(Math.round(Math.abs(ev)*f+1e-9)/f).toFixed(dp).replace(/0+$/,"").replace(/\.(\d{0,2})$/,(a,d)=>"."+d.padEnd(3,"0"));
    }
    eq(shown,st.answer,label+" "+st.id+" typed expression gives answer: "+st.expr);
   }
  }
 }
 checkMaths(B,"default G41");
 checkMaths(Object.assign({},B,{comp:"g40"}),"default G40");
 checkMaths(Object.assign({},B,{zmode:"ends",Zf:0.227,Zb:-25.627}),"midpoint in front");
 checkMaths(Object.assign({},B,{zmode:"ends",Zf:-2,Zb:-23.4,comp:"g40"}),"midpoint behind");
 checkMaths(Object.assign({},B,{gmode:"depth",dep:0.33}),"inverse");
 checkMaths(Object.assign({},B,{gmode:"depth",dep:0.33,comp:"g40"}),"inverse G40");
 checkMaths(Object.assign({},B,{Zg:-2}),"groove on face side");
 checkMaths(Object.assign({},B,{Zg:-12.7,comp:"g40"}),"groove across centre");
 checkMaths(Object.assign({},B,{Zc:5,Zg:0,comp:"g40"}),"centre in front of face");
 checkMaths(Object.assign({},B,{W:0.5}),"groove short of wall");
 const front=Object.assign({},B,{Zg:-6});
 eq(map(mathSteps(solve(front),front))["gx1.d"].expr,"12.7−5","face-side d = centre − end");
 const mid=Object.assign({},B,{zmode:"ends",Zf:0.227,Zb:-25.627});
 eq(map(mathSteps(solve(mid),mid)).centre.expr,"(25.627−0.227)÷2");
 // Wording and consistent precision in step 4-6
 for(const comp of ["g41","g40"])for(const gmode of ["w","depth"]){
  const i=Object.assign({},B,{comp,gmode,dep:0.33});
  const q=solve(i),steps=mathSteps(q,i),M=map(steps);
  eq(M.rad1.label,"Front end, half X (from centreline)");
  eq(M.rad2.label,"Back end, half X (from centreline)");
  for(const k of ["rad1","rad2"])ok(/X ÷ 2/.test(M[k].note)&&/not the groove radius/.test(M[k].note),k+" explains half X");
  ok(M.depth.note.includes("r = R1.5")&&/how far the arc cuts past the sphere wall/.test(M.depth.note)&&/less than R1\.5/.test(M.depth.note),"depth note");
  const text=steps.map(st=>[st.label,st.formula,st.note].join(" ")).join("\n");
  ok(!/Groove (front|back) radius|(front|back) radius/i.test(text),"old half X labels removed");
  ok(!/\bSR − c\b/.test(text),"clearance labelled");
  ok(M.gx1.formula.includes("clearance (0.05)")&&M.rc.formula.includes("clearance (0.05)"),"live clearance label");
  const trim=v=>v.includes(".")?v.replace(/0+$/,"").replace(/\.$/,""):v;
  const carried=st=>trim(st.carry!=null?st.carry:st.answer);
  eq(M.dr.expr,carried(M.rad1)+"−"+carried(M.rad2),"radial difference uses shown half X values");
  for(const st of steps)if(st.carry!=null)ok(st.note.includes(st.carry),"extra carried digits are visible "+st.id);
  for(const st of steps)if(st.trunc)ok(st.note.includes("Casio shows ")&&st.note.includes("cuts it to "+st.answer)&&st.note.includes("Normal rounding would give "),"cutoff explanation "+st.id);
 }
 eq(dm.rad1.answer,"49.646");eq(dm.rad2.answer,"49.383");
 eq(dm.gx1.note,"Cut off at 3 decimals. Casio shows 99.29255; the page cuts it to 99.292 to match the proven program. Normal rounding would give 99.293.");
 {
  const i=Object.assign({},B,{c:0.1,r:1.6});
  const M=map(mathSteps(solve(i),i));
  ok(M.gx1.formula.includes("clearance (0.1)")&&M.gx1.expr.startsWith("2√((50−0.1)²"),"clearance follows input");
  ok(M.depth.note.includes("R1.6"),"depth note follows groove radius");
 }
 const fail=mathFail(Object.assign({},B,{W:3.2}));
 eq(map(fail).check.answer,"FAIL","failed groove radius check shown");
 eq(mathFail(Object.assign({},B,{})).length,0,"no failure steps for valid groove");
 eq(mathFail(Object.assign({},B,{SR:""})).length,0,"incomplete input gives no failure steps");

 for(const Zg of [-4,-8,-12.7,-16,-22])for(const comp of ["g41","g40"]){
  checkMaths(Object.assign({},B,{Zg,comp,W:1.6}),"sweep "+Zg+" "+comp);
 }
}
// ---- Page, privacy, offline ----
const html=fs.readFileSync(__dirname+"/index.html","utf8");
ok(html.includes("Rear-turret (Fanuc / Haas)"),"rear turret label");
ok(html.indexOf('<details id="maths"')>html.indexOf('<div id="res"')&&html.includes("<summary>Show the maths</summary>"),"maths section under results");
ok(html.includes("Leicester, England")&&html.includes("Union Jack")&&html.includes("dti-dial.svg"),"header styling");
ok(/<option value="fanuc" selected>Fanuc<\/option><option value="haas">Haas<\/option>/.test(html),"controller toggle");
ok(!/id="D"/.test(html),"no pass start diameter input");
const sw=fs.readFileSync(__dirname+"/sw.js","utf8");
ok(sw.includes("'sphere-groove-v4'"),"sw cache name");
for(const f of ["index.html","app.css","manifest.json","icon-192.png","icon-512.png","icon.svg","dti-dial.svg","sw.js"])ok(fs.existsSync(__dirname+"/"+f),"file "+f);
const home=fs.readFileSync(__dirname+"/../index.html","utf8");
ok(home.includes('href="sphere-groove/"'),"home tile");
ok(home.indexOf('href="sphere-groove/"')>home.indexOf('href="step-radius/"'),"tile after Step Radius");
const hsw=fs.readFileSync(__dirname+"/../sw.js","utf8");
ok(hsw.includes("sphere-groove/index.html"),"home sw caches page");
const hv=Number((hsw.match(/lathecalcs-home-v(\d+)/)||[])[1]);ok(hv>=17,"home cache bumped");
for(const f of ["index.html","sw.js","manifest.json","tests.js"]){
 const t=fs.readFileSync(__dirname+"/"+f,"utf8").toLowerCase();
 ok(!t.includes("bow"+"man")&&!t.includes("00"+"394")&&!t.includes("."+"cnc"),"generic "+f);
}
console.log("ok  sphere-groove tests:",n,"checks");
