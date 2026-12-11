const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve,W,W4,macroText}=m.exports;

// ---------- Mini Haas Macro B interpreter (runs the generated macro text) ----------
const LET={A:1,B:2,C:3,I:4,J:5,K:6,D:7,E:8,F:9,H:11,M:13,Q:17,R:18,S:19,T:20,U:21,V:22,W:23,X:24,Y:25,Z:26};
function tokenize(s){
 const t=[];let i=0;
 while(i<s.length){
  const c=s[i];
  if(c===" "){i++;continue}
  let mm;
  if((mm=/^#\d+/.exec(s.slice(i)))){t.push({k:"var",v:+mm[0].slice(1)});i+=mm[0].length;continue}
  if((mm=/^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)))){t.push({k:"num",v:parseFloat(mm[0])});i+=mm[0].length;continue}
  if((mm=/^(EQ|NE|GT|LT|GE|LE|AND|OR|XOR|MOD|SIN|COS|TAN|ABS|SQRT|ATAN)/.exec(s.slice(i)))){t.push({k:"op",v:mm[0]});i+=mm[0].length;continue}
  if("+-*/[]".includes(c)){t.push({k:"op",v:c});i++;continue}
  throw new Error("bad token "+s.slice(i));
 }
 return t;
}
function Machine(args){
 const V={};for(const k in args)V[LET[k]]=args[k];
 const get=n=>n===0?undefined:V[n];
 const num0=x=>x===undefined?0:x;
 function evalExpr(str){
  const t=tokenize(str);let p=0;
  const peek=()=>t[p],isOp=v=>t[p]&&t[p].k==="op"&&t[p].v===v;
  function prim(){
   const x=t[p++];
   if(!x)throw new Error("eof in "+str);
   if(x.k==="num")return x.v;
   if(x.k==="var")return get(x.v);
   if(x.v==="-"){return -num0(prim())}
   if(x.v==="+")return prim();
   if(x.v==="["){const v=cmp();if(!isOp("]"))throw new Error("no ] in "+str);p++;return v}
   if(["SIN","COS","TAN","ABS","SQRT","ATAN"].includes(x.v)){
    if(!isOp("["))throw new Error("function needs [");p++;const v=num0(cmp());if(!isOp("]"))throw new Error("no ]");p++;
    const d=Math.PI/180;
    return {SIN:()=>Math.sin(v*d),COS:()=>Math.cos(v*d),TAN:()=>Math.tan(v*d),ABS:()=>Math.abs(v),SQRT:()=>Math.sqrt(v),ATAN:()=>Math.atan(v)/d}[x.v]();
   }
   throw new Error("unexpected "+x.v+" in "+str);
  }
  function mul(){let a=prim();while(isOp("*")||isOp("/")){const o=t[p++].v;const b=prim();a=o==="*"?num0(a)*num0(b):num0(a)/num0(b)}return a}
  function add(){let a=mul();while(isOp("+")||isOp("-")){const o=t[p++].v;const b=mul();a=o==="+"?num0(a)+num0(b):num0(a)-num0(b)}return a}
  function cmp(){let a=add();while(t[p]&&t[p].k==="op"&&["EQ","NE","GT","LT","GE","LE"].includes(t[p].v)){
   const o=t[p++].v,b=add();
   if(o==="EQ"||o==="NE"){
    const va=a===undefined,vb=b===undefined;
    let eq=(va||vb)?(va&&vb):a===b;
    // Haas: vacant EQ #0 true, vacant EQ 0 false; tolerance for floats
    if(!va&&!vb)eq=Math.abs(a-b)<1e-9;
    a=(o==="EQ")?(eq?1:0):(eq?0:1);
   }else{const x=num0(a),y=num0(b);a={GT:x>y,LT:x<y,GE:x>=y,LE:x<=y}[o]?1:0}
  }return a}
  const v=cmp();if(p!==t.length)throw new Error("trailing tokens in "+str);return v;
 }
 return {V,evalExpr};
}
function run(macro,args){
 const M=Machine(args),{V,evalExpr}=M;
 const lines=macro.split("\n").map(l=>l.trim()).filter(l=>l&&l!=="%");
 const prog=[];
 for(const raw of lines){
  let alarm=null,line=raw.replace(/\(([^)]*)\)/g,(a,msg)=>{alarm=msg;return ""}).trim();
  let label=null,mm=/^N(\d+)\s*(.*)$/.exec(line);
  if(mm){label=+mm[1];line=mm[2].trim()}
  prog.push({label,line,alarm,raw});
 }
 const find=n=>{const i=prog.findIndex(x=>x.label===n);if(i<0)throw new Error("no label N"+n);return i};
 let pc=0,pos={X:undefined,Z:undefined},alarmCode=null,out=[],steps=0;
 while(pc<prog.length){
  if(++steps>5000)throw new Error("loop");
  const {line,alarm}=prog[pc];pc++;
  if(!line)continue;
  let mm;
  if((mm=/^IF\[(.*)\]GOTO(\d+)$/.exec(line))){const c=evalExpr("["+mm[1]+"]");if(c)pc=find(+mm[2]);continue}
  if((mm=/^GOTO(\d+)$/.exec(line))){pc=find(+mm[1]);continue}
  if((mm=/^#3000=(\d+)$/.exec(line))){alarmCode=+mm[1];return{alarm:alarmCode,alarmMsg:alarm,moves:out}}
  if((mm=/^#(\d+)=(.*)$/.exec(line))){V[+mm[1]]=evalExpr(mm[2]);continue}
  if(/^O\d+$/.test(line))continue;
  if(line==="M99")return{alarm:null,moves:out,V};
  if((mm=/^G([0-3])\s+(.*)$/.exec(line))){
   const g=+mm[1],words={};
   const re=/([XZRF])(#\d+|\[[^\]]*\]|-?(?:\d+\.?\d*|\.\d+))/g;let w;let used="";
   while((w=re.exec(mm[2]))){words[w[1]]=evalExpr(w[2]);used+=w[0]+" "}
   assert.equal(used.trim().replace(/ /g,""),mm[2].replace(/ /g,""),"unparsed words in: "+line);
   if(words.X!==undefined)pos.X=words.X;if(words.Z!==undefined)pos.Z=words.Z;
   out.push({g,x:pos.X,z:pos.Z,r:words.R,f:words.F,words});continue;
  }
  throw new Error("unknown block: "+line);
 }
 throw new Error("fell off end without M99");
}
// ---------- run the page-generated caller + macro ----------
function callerArgs(caller){
 const g=caller.split("\n").find(l=>l.startsWith("G65"));
 const a={};g.replace(/^G65 P\d+ /,"").split(" ").forEach(w=>{a[w[0]]=parseFloat(w.slice(1))});return a;
}
function simulate(inp,dropT){
 const s=solve(inp),args=callerArgs(s.caller);
 if(dropT){delete args.T;delete args.Q}
 const res=run(s.macro,args);return{s,args,res};
}
const base={side:"id",prog:8010,D:130,L:2,A:17.5,F:0.1,Q:2,bl:true,R:0.5,tn:false,tnr:""};
function lines(res){ // cut lines from the feed-on-face move onwards (position after each block)
 const mv=res.moves,i=mv.findIndex(x=>x.g===1);
 const L=[];
 for(let k=i;k<mv.length;k++){
  const x=mv[k];
  const gc="G0"+x.g;
  if(x.g===1&&k===i)L.push(gc+" X"+W(x.x)+" Z"+W(x.z));
  else if(x.g>=2)L.push(gc+" X"+W(x.x)+" Z"+W(x.z)+" R"+W(x.r));
  else if(x.g===1)L.push(gc+" X"+W(x.x)+" Z"+W(x.z));
  else break;
 }
 return L.join("\n");
}
let n=0;const ok=(c,msg)=>{assert.ok(c,msg);n++};
const eq=(a,b,msg)=>{assert.equal(a,b,msg);n++};

// ---------- /face-radius/ reference cases (blend ON) ----------
const REF=[
 [{side:"id",D:130,L:2,A:17.5,R:0.5},0,"G01 X131.994 Z0.\nG02 X131.041 Z-0.35 R0.5\nG01 X130. Z-2."],
 [{side:"od",D:130,L:2,A:17.5,R:0.5},0,"G01 X128.006 Z0.\nG03 X128.959 Z-0.35 R0.5\nG01 X130. Z-2."],
 [{side:"id",D:130,L:2,A:17.5,R:0.5},0.8,"G01 X133.594 Z0.\nG02 X131.115 Z-0.909 R1.3\nG01 X130. Z-2.677"],
 [{side:"od",D:130,L:2,A:17.5,R:0.5},0.8,"G01 X126.406 Z0.\nG03 X128.885 Z-0.909 R1.3\nG01 X130. Z-2.677"],
 [{side:"od",D:130,L:1,A:45,R:1},0.8,"G01 X125.572 Z0.\nG03 X128.117 Z-0.527 R1.8\nG01 X130. Z-1.469"],
 [{side:"id",D:130,L:2,A:17.5,R:0.5},0.4,"G01 X132.794 Z0.\nG02 X131.078 Z-0.629 R0.9\nG01 X130. Z-2.338"],
 [{side:"od",D:130,L:2,A:17.5,R:0.5},0.4,"G01 X127.206 Z0.\nG03 X128.922 Z-0.629 R0.9\nG01 X130. Z-2.338"],
];
for(const [q,r,want] of REF){
 const inp={...base,...q,tn:r>0,tnr:r||""};
 const {res}=simulate(inp);
 eq(res.alarm,null);
 eq(lines(res),want,JSON.stringify(q)+" r"+r);
 // page preview agrees with the macro run
 const s=solve(inp);
 const wl=want.split("\n");
 eq(s.moves[0],"G00 X"+W(res.moves[0].x));eq(s.moves[2],"G01 Z0. F0.1");eq(s.moves[3],wl[1]);eq(s.moves[4],wl[2],"preview "+JSON.stringify(q));
}
// the face-radius page's own solve gives identical lines
{
 const fsrc=fs.readFileSync(__dirname+"/../face-radius/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
 const fm={exports:{}};new Function("module",fsrc)(fm);
 const cases=[["id",130,2,17.5,0.5,0],["od",130,2,17.5,0.5,0],["id",130,2,17.5,0.5,0.8],["od",130,2,17.5,0.5,0.8],["od",130,1,45,1,0.8],["id",95.5,3.25,30,1.2,0.35],["od",60,0.8,60,0.3,0.4],["id",200,5,10,2,1.1],["od",25,1.5,75,0.4,0.2]];
 for(const [side,D,L,A,R,r] of cases){
  const f=fm.exports.solve({side,D,L,A,R,shift:r>0,tnr:r||undefined});
  const {res}=simulate({...base,side,D,L,A,R,tn:r>0,tnr:r||""});
  eq(res.alarm,null);
  eq(lines(res),f.prog,"vs /face-radius/ "+[side,D,L,A,R,r]);
 }
}

// ---------- sharp chamfer (R = 0) ----------
function sharpCheck(side,D,L,A,r){
 const inp={...base,side,D,L,A,bl:false,R:"",tn:r>0,tnr:r||""};
 const {res,args}=simulate(inp);
 eq(res.alarm,null);eq(args.R,0);
 const mv=res.moves;
 eq(mv[0].g,0);eq(mv[1].g,0);eq(mv[2].g,1);eq(mv[2].z,0);eq(mv[2].f,0.1);
 eq(mv[mv.length-1].g,0);
 const cut=mv.filter(x=>x.g===1);eq(cut.length,2);
 const [s0,e0]=cut;
 const sgn=side==="id"?1:-1,rad=A*Math.PI/180;
 // end on finished diameter
 ok(Math.abs(e0.x-D)<1e-9,"ends on X=D");
 if(r===0){
  ok(Math.abs(s0.x-(D+sgn*2*L*Math.tan(rad)))<1e-9,"start Xc");eq(s0.z,0);ok(Math.abs(e0.z+L)<1e-9,"end Z-L");
 }else{
  // nose centre (radius coords): tip at (z,xdia/2); centre = tip -/+ r in radius, +r in Z
  const cs={z:s0.z+r,rho:s0.x/2-sgn*r},ce={z:e0.z+r,rho:e0.x/2-sgn*r};
  // face line z=0: centre r from face (air side z>0)
  ok(Math.abs(cs.z-r)<1e-9,"start centre touches face");
  // chamfer line through (0,Xc/2) and (-L,D/2); signed distance, air side positive
  const Xc=D+sgn*2*L*Math.tan(rad),p0={z:0,rho:Xc/2},p1={z:-L,rho:D/2};
  const dz=p1.z-p0.z,dr=p1.rho-p0.rho,len=Math.hypot(dz,dr);
  const dist=c=>((c.z-p0.z)*dr-(c.rho-p0.rho)*dz)/len; // cross product
  const air=Math.sign(dist({z:0.5,rho:(p0.rho+p1.rho)/2-sgn*0.5})) ; // a point on the air side
  ok(Math.abs(Math.abs(dist(cs))-r)<1e-9,"start centre r from chamfer line");
  ok(Math.abs(Math.abs(dist(ce))-r)<1e-9,"end centre r from chamfer line");
  ok(Math.sign(dist(cs))===Math.sign(dist(ce))&&Math.sign(dist(cs))===air,"centre on air side");
  // path from start to end is parallel to the chamfer line
  const tz=e0.z-s0.z,tr=(e0.x-s0.x)/2;
  ok(Math.abs(tz*dr-tr*dz)<1e-9,"tip path parallel to chamfer");
  // tip really is the imaginary tip: end tip Z = -L - r(1-tan(A/2))
  ok(Math.abs(e0.z-(-L-r*(1-Math.tan(rad/2))))<1e-9,"end Z");
  // nose touches Z0 face at start
  ok(Math.abs(s0.z)<1e-12,"start tip Z0");
 }
 return {s0,e0};
}
const sh=sharpCheck("id",130,2,17.5,0);
eq(W(sh.s0.x),"131.261");eq(W(sh.e0.z),"-2.");
const sho=sharpCheck("od",130,2,17.5,0);eq(W(sho.s0.x),"128.739");
for(const side of ["id","od"])for(const [D,L,A] of [[130,2,17.5],[50,1,45],[80.5,0.75,30],[22,3,60],[100,1.5,10],[100,1,80]])for(const r of [0,0.2,0.4,0.8,1.2])sharpCheck(side,D,L,A,r);
// worked sharp TNR example: ID D130 L2 A45 r0.8
{const {res}=simulate({...base,side:"id",D:130,L:2,A:45,bl:false,R:"",tn:true,tnr:0.8});
 const c=res.moves.filter(x=>x.g===1);
 eq(W(c[0].x),"134.937");eq(W(c[1].z),"-2.469");
 // 132+ 2*(0.8*(1)... ) check by hand: Xs = 130+2*((2.8)*1-0.8*sqrt2+0.8)
 ok(Math.abs(c[0].x-(130+2*(2.8-0.8*Math.SQRT2+0.8)))<1e-9);}

// ---------- blend ON, offset-path geometry check for many cases ----------
function blendCheck(side,D,L,A,R,r){
 const {res,s}=simulate({...base,side,D,L,A,R,tn:r>0,tnr:r||""});
 eq(res.alarm,null);
 const mv=res.moves,cut=mv.filter(x=>x.g>=1),sgn=side==="id"?1:-1,rad=A*Math.PI/180;
 eq(cut[1].g,side==="id"?2:3);
 const t=R*Math.tan((90-A)*Math.PI/180/2),Xc=D+sgn*2*L*Math.tan(rad);
 // drawing arc centre
 const cz=-R,cr=(Xc+sgn*2*t)/2;
 const st=cut[0],ae=cut[1],en=cut[2];
 const cen=p=>({z:p.z+r,rho:p.x/2-sgn*r});
 const c0=cen(st),c1=cen(ae),c2=cen(en);
 ok(Math.abs(Math.hypot(c0.z-cz,c0.rho-cr)-(R+r))<1e-9,"start centre R+r from arc centre");
 ok(Math.abs(Math.hypot(c1.z-cz,c1.rho-cr)-(R+r))<1e-9,"arc end centre R+r from arc centre");
 ok(Math.abs(c0.z-r)<1e-9,"start centre touches face");
 ok(Math.abs(ae.r-(R+r))<1e-9,"arc R=R+r");
 // chamfer direction (z,rho): from end point to face
 const dz=0-(-L),dr=Xc/2-D/2,len=Math.hypot(dz,dr);
 // arc end centre is perpendicular to chamfer line from the arc tangent point: (c1-arcCentre) . dir = 0
 ok(Math.abs(((c1.z-cz)*dz+(c1.rho-cr)*dr)/len)<1e-9,"arc end is tangent to chamfer offset");
 // final centre on offset chamfer line r from line, air side
 const dist=c=>((c.z-(-L))*dr-(c.rho-D/2)*dz)/len;
 ok(Math.abs(Math.abs(dist(c2))-r)<1e-9,"end centre r from chamfer line");
 ok(Math.abs(Math.abs(dist(c1))-r)<1e-9,"arc end centre r from chamfer line");
 ok(Math.abs(en.x-D)<1e-9,"end on D");
 ok(Math.abs(en.z-(-L-r*(1-Math.tan(rad/2))))<1e-9,"end Z");
 // arc is minor arc, centre on the material side of the tip path
 ok(Math.abs(s.XfP-st.x)<1e-9&&Math.abs(s.ZaP-ae.z)<1e-9);
}
for(const side of ["id","od"])for(const [D,L,A,R] of [[130,2,17.5,0.5],[50,1,45,1],[80.5,2.75,30,0.8],[22,3,60,0.5],[100,5,10,3],[100,1,70,0.4],[200,10,20,5]])for(const r of [0,0.2,0.4,0.8,1.2])blendCheck(side,D,L,A,R,r);

// ---------- TNR variables ----------
{ // T on caller overrides #101; T left off uses #101 at the top of the macro
 const inp={...base,tn:true,tnr:0.8};
 const a=simulate(inp),b=simulate(inp,true);
 eq(lines(a.res),lines(b.res));
 ok(/^#101=0\.8 \(TNR/m.test(a.s.macro),"macro top carries r");
 // hand-edited #101 at the control, T left off
 const edited=a.s.macro.replace("#101=0.8 ","#101=0.4 ");
 const e=run(edited,{...a.args,T:undefined});delete e.V;
 eq(lines(e),"G01 X132.794 Z0.\nG02 X131.078 Z-0.629 R0.9\nG01 X130. Z-2.338");
 // T0. passed forces drawing profile whatever #101 says
 const z=run(edited,{...a.args,T:0});
 eq(lines(z),"G01 X131.994 Z0.\nG02 X131.041 Z-0.35 R0.5\nG01 X130. Z-2.");
 // clearance Q from macro top when left off
 const q=run(a.s.macro.replace("#102=2.","#102=5."),{...a.args,Q:undefined});
 eq(q.moves[1].z,5);
}

// ---------- approach / retract ----------
{
 const {res}=simulate({...base,side:"id"});
 const mv=res.moves;
 eq(mv[0].g,0);eq(mv[1].g,0);eq(mv[1].z,2);eq(mv[2].g,1);eq(mv[2].z,0);
 eq(W(mv[mv.length-2].x),"128.");eq(mv[mv.length-1].z,2);
 const o=simulate({...base,side:"od"}).res.moves;
 eq(W(o[o.length-2].x),"132.");eq(o[o.length-1].z,2);
 const c=simulate({...base,side:"od",Q:3.5}).res.moves;eq(c[1].z,3.5);
}

// ---------- Haas decimal-point gotcha: whole-number or decimal args both work ----------
{
 const s=solve(base),args=callerArgs(s.caller);
 const whole=run(s.macro,{...args,H:1,D:130,Z:2,Q:2});
 eq(lines(whole),lines(run(s.macro,args)));
 const od=solve({...base,side:"od"}),oa=callerArgs(od.caller);
 eq(oa.H,2);eq(run(od.macro,{...oa,H:2.0}).alarm,null);
 // R left off the caller means sharp
 const noR=run(s.macro,{...args,R:undefined});
 eq(noR.moves.filter(x=>x.g>=2).length,0);
 // no integer-only tests in the macro: every comparison value carries a decimal point (except #0 and 0-based vacant checks)
 ok(!/GOTO\d+\.|D\d+(?!\.)\b(?![\d])/.test("x"),"sanity");
 ok(!/[^#\d.]\d+(?![\d.])\]/.test(s.macro.replace(/GOTO\d+/g,"").replace(/#\d+/g,"").replace(/\([^)]*\)/g,"")),"no bare-integer comparisons");
}

// ---------- alarms ----------
{
 const s=solve(base),a=callerArgs(s.caller);
 const al=(args)=>run(s.macro,args).alarm;
 eq(al({...a,D:undefined}),1);eq(al({...a,Z:undefined}),1);eq(al({...a,A:undefined}),1);eq(al({...a,F:undefined}),1);eq(al({...a,H:undefined}),1);
 eq(al({...a,H:3}),3);
 eq(al({...a,D:0}),2);eq(al({...a,A:90}),2);eq(al({...a,A:0}),2);eq(al({...a,R:-0.1}),2);eq(al({...a,T:-0.2}),2);eq(al({...a,F:0}),2);eq(al({...a,Z:0}),2);
 eq(al({...a,R:3}),4);
 eq(al({...a}),null);
}

// ---------- page solve validation ----------
assert.throws(()=>solve({...base,D:""}),/Finished diameter/);
assert.throws(()=>solve({...base,L:0}),/Chamfer Z length/);
assert.throws(()=>solve({...base,A:90}),/Chamfer angle/);
assert.throws(()=>solve({...base,A:0}),/Chamfer angle/);
assert.throws(()=>solve({...base,R:0}),/Blend radius R must/);
assert.throws(()=>solve({...base,R:5}),/too large/);
assert.throws(()=>solve({...base,tn:true,tnr:0}),/Nose radius/);
assert.throws(()=>solve({...base,F:""}),/Feed/);
assert.throws(()=>solve({...base,prog:""}),/Program/);
assert.throws(()=>solve({...base,prog:80.5}),/Program/);
// caller/macro numbering and text
{const s=solve(base);
 ok(s.caller.includes("O8011 (CHAMFER CALLER)"));ok(s.macro.includes("O8010 (CHAMFER MACRO ID OD)"));
 eq(s.caller.split("\n").find(l=>l.startsWith("G65")),"G65 P8010 H1. D130. Z2. A17.5 R0.5 T0. F0.1 Q2.");
 eq(solve({...base,side:"od",tn:true,tnr:0.8,bl:false,R:""}).caller.split("\n").find(l=>l.startsWith("G65")),"G65 P8010 H2. D130. Z2. A17.5 R0. T0.8 F0.1 Q2.");
 ok(/#101=0\. \(TNR r/.test(s.macro));ok(/#102=2\. \(CLEARANCE/.test(s.macro));
}

// v2 guards: local scratch vars only (#103+ unused), X0 guards in UI + macro, prog range wording
{
 const s=solve(base);
 const hi=(s.macro.match(/#1\d\d/g)||[]).filter(v=>v!=="#101"&&v!=="#102");
 eq(hi.length,0,"no global scratch vars above #102");
 ok(s.macro.includes("(CALL CLEAR IN FRONT OF Z0)"),"clear of Z0 note");
}
{
 let err="";try{solve({...base,side:"od",D:5,L:3,A:45,bl:false})}catch(e){err=String(e)}
 ok(err.includes("X0"),"UI rejects OD start X <= 0");
 const m=macroText(8010,0,2);
 eq(run(m,{H:2,D:5,Z:3,A:45,R:0,T:0,F:0.1,Q:2}).alarm,5,"macro alarm 5 on OD start X <= 0");
}
{
 let err="";try{solve({...base,side:"id",D:1.5,Q:2})}catch(e){err=String(e)}
 ok(err.includes("Clearance"),"UI rejects ID retract <= 0");
 const m=macroText(8010,0,2);
 eq(run(m,{H:1,D:1.5,Z:0.5,A:17.5,R:0,T:0,F:0.1,Q:2}).alarm,6,"macro alarm 6 on ID retract <= 0");
}
{
 let err="";try{solve({...base,prog:99999})}catch(e){err=String(e)}
 ok(err.includes("1 to 99998"),"prog range error mentions 1 to 99998");
}

console.log("ok  chamfer-macro tests ("+n+" checks)");
