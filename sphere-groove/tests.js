const fs=require("fs"),assert=require("assert");
const html=fs.readFileSync(__dirname+"/index.html","utf8");
const src=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);
const {solve,W3,TX,mathSteps,calcMath}=m.exports;
let n=0;
function eq(a,b,msg){assert.equal(a,b,msg);n++}
function ok(c,msg){assert.ok(c,msg);n++}
function near(a,b,tol,msg){assert.ok(Math.abs(a-b)<=tol,msg+" got "+a+" want "+b);n++}
function throws(f,msg){let t=false;try{f()}catch(e){t=true}ok(t,msg)}
const B={SR:50,Zc:12.7,Zg:19.2,W:2,r:1.5,c:0.05};
const S=o=>solve(Object.assign({},B,o));

const q=S({});
eq(q.prog,"G01 G41 X99.292 Z-18.200\nG03 X98.767 Z-20.200 R1.500","test case program");
const dm=mathSteps(q);
eq(dm.rc,"49.95");eq(dm.clearance,"0.05");eq(dm.lines.length,2);
eq("Front: "+dm.lines[0].expr+" = X"+dm.lines[0].answer,"Front: 2√(49.95² − 5.5²) = X99.292");
eq("Back: "+dm.lines[1].expr+" = X"+dm.lines[1].answer,"Back: 2√(49.95² − 7.5²) = X98.767");
eq(dm.r,"1.5");
{
 const box={},defaultsSrc=src.match(/const defaults=\{[^}]+\}/)[0];
 const defaults=new Function(defaultsSrc+";return defaults")();
 const renderSrc=src.slice(src.indexOf("function renderMaths(m){"),src.indexOf("function calc(){"));
 const render=new Function("$",renderSrc+";return renderMaths")(()=>box);
 const shown=o=>{render(mathSteps(solve(o)));return box.innerHTML.replace(/<\/div>/g,"\n").replace(/<[^>]+>/g,"").trim().split("\n")};
 const expected=[
 "Front end: 19.2 − 1 = 18.2   (1 = half the groove width)",
 "Back end: 19.2 + 1 = 20.2",
 "Front d: 18.2 − 12.7 = 5.5",
 "Back d: 20.2 − 12.7 = 7.5"];
 const L=shown(defaults);
 eq(L[2],"d = groove end depth − sphere centre depth");
 eq(L.slice(3,7).join("\n"),expected.join("\n"),"default depth working");
 ok(L[7].startsWith("Front: 2√("),"depth working before X lines");
 eq(L.length,10);
 eq(shown({...defaults,Zg:6}).slice(3,7).join("\n"),[
 "Front end: 6 − 1 = 5   (1 = half the groove width)",
 "Back end: 6 + 1 = 7",
 "Front d: 12.7 − 5 = 7.7",
 "Back d: 12.7 − 7 = 5.7"].join("\n"),"face side of centre");
 eq(shown({...defaults,Zg:12.7,W:1.5}).slice(3,7).join("\n"),[
 "Front end: 12.7 − 0.75 = 11.95   (0.75 = half the groove width)",
 "Back end: 12.7 + 0.75 = 13.45",
 "Front d: 12.7 − 11.95 = 0.75",
 "Back d: 13.45 − 12.7 = 0.75"].join("\n"),"groove across centre");
}

eq(TX(99.29254755519169),"99.292");eq(TX(98.76745415368366),"98.767");
eq(W3(99.29254755519169),"99.293");eq(W3(0),"0.000");
eq(S({c:""}).prog,q.prog,"default clearance");
eq(S({c:undefined}).prog,q.prog,"default clearance");
eq(mathSteps(S({c:0.1})).rc,"49.9","live clearance");
eq(mathSteps(S({c:0.1})).clearance,"0.1");
eq(S({Zc:0,Zg:0}).prog.split("\n")[0],"G01 G41 X"+TX(2*Math.sqrt(49.95*49.95-1))+" Z1.000","front of face");
eq(S({Zc:0,Zg:1}).prog.split("\n")[0],"G01 G41 X"+TX(2*49.95)+" Z0.000","zero depth");
eq(S({Zg:6}).prog,"G01 G41 X"+TX(2*Math.sqrt(49.95**2-7.7**2))+" Z-5.000\nG03 X"+TX(2*Math.sqrt(49.95**2-5.7**2))+" Z-7.000 R1.500","groove in front of sphere centre");

for(const SR of [20,35,50,80])for(const off of [-0.4,0,0.2,0.5])for(const w of [1,2,2.6])for(const c of [0,0.05,0.1]){
 const s=solve({SR,Zc:SR/2,Zg:SR/2+SR*off,W:w,r:1.6,c});
 const mm=mathSteps(s),L=s.prog.split("\n");
 eq(L.length,2);
 for(const p of [s.g.p1,s.g.p2])near(Math.hypot(p[0],p[1]+SR/2),SR-c,1e-8,"groove end on SR - c");
 eq(L[0],"G01 G41 X"+mm.lines[0].answer+" Z"+W3(-(SR/2+SR*off)+w/2));
 eq(L[1],"G03 X"+mm.lines[1].answer+" Z"+W3(-(SR/2+SR*off)-w/2)+" R1.600");
 mm.lines.forEach(l=>eq(TX(calcMath(l.expr)),l.answer,"Casio line "+l.expr));
 ok(/^G01 G41 X\d+\.\d{3} Z-?\d+\.\d{3}$/.test(L[0]),"first line format");
 ok(/^G03 X\d+\.\d{3} Z-?\d+\.\d{3} R\d+\.\d{3}$/.test(L[1]),"second line format");
}

// Guards
throws(()=>S({r:0.9}),"r less than W/2");
throws(()=>S({Zg:12.7,r:1,W:2.0002}),"semicircle just too small");
ok(S({Zg:12.7,W:2,r:1}).prog.includes("R1.000"),"minimum arc fits");
// X changes add to the chord near the edge of the sphere
throws(()=>S({Zg:61,r:1.2}),"arc does not fit actual chord");
throws(()=>S({Zg:61.7}),"back end beyond sphere");
throws(()=>S({Zc:60,Zg:11}),"front end beyond sphere");
throws(()=>S({SR:0}),"SR zero");
throws(()=>S({W:0}),"W zero");
throws(()=>S({r:0}),"r zero");
throws(()=>S({c:-0.1}),"negative clearance");
throws(()=>S({c:50}),"clearance equals SR");
throws(()=>S({Zc:-12.7}),"negative sphere centre depth");
throws(()=>S({Zg:-19.2}),"negative groove centre depth");
for(const k of ["SR","Zc","Zg","W","r"]){
 throws(()=>S({[k]:""}),"missing "+k);
 throws(()=>S({[k]:"abc"}),"invalid "+k);
 throws(()=>S({[k]:Infinity}),"infinite "+k);
}

// ---- Diagram ----
{
 const vm=require("vm"),els={};
 const el=id=>els[id]||(els[id]={id,value:"",innerHTML:"",textContent:"",hidden:false});
 const store={};
 const ctx={document:{getElementById:el},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},navigator:{},setTimeout,console};
 vm.createContext(ctx);vm.runInContext(src,ctx);
 const initial=els.svg.innerHTML;
 eq(els.diag.hidden,false,"default diagram shown");
 for(const t of ["Front face Z0","Spindle centreline","SR 50","Sphere centre depth 12.7","Groove centre depth 19.2","X99.292 Z-18.200","X98.767 Z-20.200","G03 R1.5"])
  ok(initial.includes(">"+t+"<"),"default diagram label "+t);
 for(const part of ["face","spindle","sphere","sphere-centre","groove-centre","groove","direction"])
  ok(initial.includes('data-part="'+part+'"'),"default diagram "+part);
 eq((initial.match(/data-part="end"/g)||[]).length,2,"two groove end points");

 const set=(k,v)=>{el(k).value=String(v);el(k).oninput()};
 set("Zg",20);
 ok(els.svg.innerHTML!==initial&&els.svg.innerHTML.includes("Groove centre depth 20"),"diagram updates live");
 set("c",1);ok(els.svg.innerHTML.includes('data-part="clearance"'),"readable clearance shown");
 set("c",0);ok(!els.svg.innerHTML.includes('data-part="clearance"'),"zero clearance not drawn");

 set("r",.5);
 eq(els.diag.hidden,true,"invalid groove hides diagram");
 eq(els.svg.innerHTML,"","invalid groove clears diagram");
 ok(els.err.textContent.length>0,"invalid groove error");
 set("r",1.5);eq(els.diag.hidden,false,"diagram restored");
 set("Zg",100);eq(els.diag.hidden,true,"outside sphere hides diagram");

 for(const o of [{},{Zg:6},{Zg:60,r:5},{c:1},{Zc:1000,Zg:1006.5},{Zc:1,Zg:2}]){
  const svg=m.exports.diagramSvg(S(o));
  ok(!/NaN|Infinity|undefined/.test(svg),"finite diagram "+JSON.stringify(o));
 }
 ok(html.indexOf('<div id="diag"')>html.indexOf('<div id="res"'),"diagram after output");
}

// Page
eq([...html.matchAll(/<input[^>]*\sid="([^"]+)"/g)].map(x=>x[1]).join(","),"SR,Zc,Zg,W,r,c","only six inputs");
eq((html.match(/<input/g)||[]).length,6);
ok(!/<select|<details|<div class="out"/.test(html),"removed controls and outputs");
ok(html.includes("Sphere centre depth (positive)")&&html.includes("Groove centre depth (positive)"),"positive depth labels");
ok(/id="c"[^>]*value="0.05"/.test(html),"default clearance field");
ok(html.includes('<pre id="prog"></pre>'),"program output");
ok(html.indexOf('<div id="maths"')>html.indexOf('<div id="res"'),"formula box under results");
ok(html.includes("Leicester, England")&&html.includes("Union Jack")&&html.includes("dti-dial.svg"),"header styling");
ok(!/passes|tnr|G40|breakthrough|solveW/i.test(html),"old sphere pass and other code removed");

const sw=fs.readFileSync(__dirname+"/sw.js","utf8");
ok(sw.includes("'sphere-groove-v9'"),"sw cache name");
for(const f of ["index.html","app.css","manifest.json","icon-192.png","icon-512.png","icon.svg","dti-dial.svg","sw.js"])ok(fs.existsSync(__dirname+"/"+f),"file "+f);
const home=fs.readFileSync(__dirname+"/../index.html","utf8");
ok(home.includes('<a href="sphere-groove/">Sphere Oil Groove</a>'),"home tile");
ok(home.indexOf('href="sphere-groove/"')>home.indexOf('href="step-radius/"'),"tile after Step Radius");
const hsw=fs.readFileSync(__dirname+"/../sw.js","utf8");
ok(hsw.includes("sphere-groove/index.html"),"home sw caches page");
const hv=Number((hsw.match(/lathecalcs-home-v(\d+)/)||[])[1]);ok(hv>=18,"home cache bumped");
for(const f of ["index.html","sw.js","manifest.json","tests.js"]){
 const t=fs.readFileSync(__dirname+"/"+f,"utf8").toLowerCase();
 ok(!t.includes("bow"+"man")&&!t.includes("00"+"394")&&!t.includes("."+"cnc"),"generic "+f);
}
function finish(){console.log("ok  sphere-groove tests:",n,"checks");}
// ---- Saved values from older versions ----
{
 const vm=require("vm");
 const run=data=>{
  const els={},store=Object.assign({},data);
  const ctx={document:{getElementById:id=>els[id]||(els[id]={id,value:"",innerHTML:"",textContent:"",hidden:false})},
   localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},navigator:{},setTimeout,console};
  vm.createContext(ctx);vm.runInContext(src,ctx);return els;
 };
 for(const mode of ["w","depth"]){
  const old={SR:"50",B:"97.6",clr:"1",zmode:"zc",Zc:"-12.7",Rs:"49.5,50",Zg:"-19.2",gmode:mode,W:"2",r:"1.5",c:"0.05",comp:"g40",tnr:"0.4"};
  const e=run({spheregroove:JSON.stringify(old)});
  eq(e.err.textContent,"","old saved values "+mode);
  eq(e.Zc.value,"12.7");eq(e.prog.textContent,q.prog);
  eq(e.diag.hidden,false,"old saved values show diagram");
 }
 const e=run({spheregroove:"{bad"});
 eq(e.prog.textContent,q.prog,"corrupt saved values use defaults");
}

// ---- Service worker updates and offline use ----
(async()=>{
 const vm=require("vm");
 const swCode=fs.readFileSync(__dirname+"/sw.js","utf8");
 const handlers={},stores=new Map(),calls=[];
 let online=true,skipped=false,claimed=false,navigated=0,failStatus=0;
 const base="https://example.test/lathe-calcs/sphere-groove/";
 stores.set("sphere-groove-v8",new Map());
 stores.set("lathecalcs-home-v18",new Map());
 const key=r=>typeof r==="string"?new URL(r,base).href:r.url;
 const cache=name=>{
  if(!stores.has(name))stores.set(name,new Map());
  const m=stores.get(name);
  return {
   addAll:async reqs=>{for(const r of reqs){calls.push({url:key(r),cache:r.cache});m.set(key(r),new Response("initial"))}},
   put:async(r,v)=>{m.set(key(r),v)},
   match:async r=>{const v=m.get(key(r));return v?v.clone():undefined}
  };
 };
 const caches={
  open:async n=>cache(n),keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n),
  match:async(r,o)=>{
   for(const name of stores.keys()){
    for(const [k,v] of stores.get(name)){
     const a=new URL(k),b=new URL(key(r));
     if(k===b.href||(o&&o.ignoreSearch&&a.origin+a.pathname===b.origin+b.pathname))return v.clone();
    }
   }
  }
 };
 const ctx={URL,Request,Response,Promise,setTimeout,console,caches,
  fetch:async(r,o={})=>{
   if(!online)throw new Error("offline");
   calls.push({url:key(r),cache:o.cache});
   return new Response("latest",{status:failStatus||200});
  },
  self:{
   location:{href:base+"sw.js",origin:new URL(base).origin},
   addEventListener:(n,f)=>handlers[n]=f,
   skipWaiting:async()=>{skipped=true},
   clients:{claim:async()=>{claimed=true},matchAll:async()=>[{url:base,navigate:async()=>{navigated++}}]}
  }
 };
 vm.createContext(ctx);vm.runInContext(swCode,ctx);
 const life=async n=>{let p;handlers[n]({waitUntil:x=>p=x});await p};
 const get=async(url,mode="navigate")=>{let p;const req={url,method:"GET",mode};handlers.fetch({request:req,respondWith:x=>p=x,waitUntil:()=>{}});return p};
 await life("install");
 ok(skipped,"new worker activates immediately");
 ok(calls.length>0&&calls.every(c=>c.cache==="reload"),"precache bypasses HTTP cache");
 await life("activate");
 ok(claimed,"new worker controls open pages");
 ok(!stores.has("sphere-groove-v8")&&stores.has("lathecalcs-home-v18"),"old cache removed, home cache kept");
 await new Promise(r=>setTimeout(r,10));
 eq(navigated,1,"open page refreshed after upgrade");
 for(const url of [base,base+"index.html"]){
  calls.length=0;
  eq(await (await get(url)).text(),"latest","page fetched from network");
  ok(calls[0]&&calls[0].cache==="no-store","page bypasses HTTP cache");
 }
 online=false;
 eq(await (await get(base)).text(),"latest","offline page");
 eq(await (await get(base+"?x=1")).text(),"latest","offline page with query");
 online=true;failStatus=503;
 eq(await (await get(base)).text(),"latest","server error falls back to cache");
 finish();
})().catch(e=>{console.error(e);process.exit(1)});


