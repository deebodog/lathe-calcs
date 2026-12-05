const fs=require("fs"),src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve,W}=m.exports,assert=require("assert");

const id=solve({side:"id",D:130,L:2,A:17.5,R:0.5});
assert.equal(id.prog,"G01 X131.994 Z0.\nG02 X131.041 Z-0.35 R0.5\nG01 X130. Z-2.");
assert.equal(id.arc,"G02");
assert.equal(W(id.Xf),"131.994");
assert.equal(W(id.Xa),"131.041");
assert.equal(W(id.Za),"-0.35");
assert.ok(Math.abs(Math.hypot(0-(-id.R),id.Xf/2-id.Xf/2)-id.R)<1e-12);
assert.ok(Math.abs(Math.hypot(id.Za-(-id.R),id.Xa/2-id.Xf/2)-id.R)<1e-9,"ID arc centre distance equals R");

const od=solve({side:"od",D:130,L:2,A:17.5,R:0.5});
assert.equal(od.prog,"G01 X128.006 Z0.\nG03 X128.959 Z-0.35 R0.5\nG01 X130. Z-2.");
assert.equal(od.arc,"G03");
assert.ok(Math.abs(Math.hypot(od.Za-(-od.R),od.Xa/2-od.Xf/2)-od.R)<1e-9,"OD arc centre distance equals R");
assert.ok(Math.abs(id.Xf+od.Xf-260)<1e-12);
assert.ok(Math.abs(id.Xa+od.Xa-260)<1e-12);
assert.equal(id.Za,od.Za);

const a45=solve({side:"id",D:100,L:1,A:45,R:0.5});
assert.ok(Math.abs(a45.t-0.5*Math.tan(22.5*Math.PI/180))<1e-12,"t = 0.5·tan(22.5°)");
assert.ok(Math.abs(a45.t-0.20710678118654754)<1e-12);
assert.ok(Math.abs(Math.hypot(a45.Za-(-a45.R),a45.Xa/2-a45.Xf/2)-a45.R)<1e-9,"45° arc centre distance equals R");

assert.throws(()=>solve({side:"id",D:130,L:2,A:0,R:0.5}),/between 0 and 90/);
assert.throws(()=>solve({side:"id",D:130,L:2,A:90,R:0.5}),/between 0 and 90/);
assert.throws(()=>solve({side:"id",D:130,L:2,A:17.5,R:0}),/Radius/);
assert.throws(()=>solve({side:"id",D:"",L:2,A:17.5,R:0.5}),/Diameter/);
assert.throws(()=>solve({side:"id",D:0,L:2,A:17.5,R:0.5}),/Diameter/);
assert.throws(()=>solve({side:"id",D:130,L:0,A:17.5,R:0.5}),/Chamfer length/);
assert.throws(()=>solve({side:"id",D:130,L:2,A:17.5,R:""}),/Radius/);
assert.throws(()=>solve({side:"id",D:20,L:0.2,A:17.5,R:20}),/too large/);

function tipCentre(q){
 const cX=q.side==="id"?q.Xf+2*q.tnr:q.Xf-2*q.tnr,cZ=-q.R-q.tnr;
 return{cX,cZ,dFace:Math.hypot(0-cZ,(q.XfP-cX)/2),dArc:Math.hypot(q.ZaP-cZ,(q.XaP-cX)/2)};
}

assert.equal(solve({side:"id",D:130,L:2,A:17.5,R:0.5}).prog,id.prog);
assert.equal(solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:false}).prog,id.prog);
assert.equal(solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:false,tnr:0.8}).prog,id.prog);
assert.equal(solve({side:"od",D:130,L:2,A:17.5,R:0.5,shift:false}).prog,od.prog);

const id04=solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:0.4});
assert.equal(id04.prog,"G01 X132.794 Z0.\nG02 X131.078 Z-0.629 R0.9\nG01 X130.037 Z-2.28");
assert.equal(id04.Rp,0.9);
let c=tipCentre(id04);
assert.ok(Math.abs(c.dFace-0.9)<1e-9,"ID TNR 0.4 face centre dist");
assert.ok(Math.abs(c.dArc-0.9)<1e-9,"ID TNR 0.4 arc centre dist");

const od04=solve({side:"od",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:0.4});
assert.equal(od04.prog,"G01 X127.206 Z0.\nG03 X128.922 Z-0.629 R0.9\nG01 X129.963 Z-2.28");
c=tipCentre(od04);
assert.ok(Math.abs(c.dFace-0.9)<1e-9);
assert.ok(Math.abs(c.dArc-0.9)<1e-9);

const id08=solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:0.8});
assert.equal(id08.prog,"G01 X133.594 Z0.\nG02 X131.115 Z-0.909 R1.3\nG01 X130.074 Z-2.559");
assert.equal(solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:"0.8"}).prog,id08.prog);
c=tipCentre(id08);
assert.ok(Math.abs(c.dFace-1.3)<1e-9,"ID TNR 0.8 face centre dist");
assert.ok(Math.abs(c.dArc-1.3)<1e-9,"ID TNR 0.8 arc centre dist");

const od08=solve({side:"od",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:0.8});
assert.equal(od08.prog,"G01 X126.406 Z0.\nG03 X128.885 Z-0.909 R1.3\nG01 X129.926 Z-2.559");
c=tipCentre(od08);
assert.ok(Math.abs(c.dFace-1.3)<1e-9);
assert.ok(Math.abs(c.dArc-1.3)<1e-9);

const blank=solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:""});
assert.equal(blank.tnr,0.5);
assert.equal(blank.Rp,1);
assert.equal(solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true}).tnr,0.5);
assert.throws(()=>solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:0}),/Nose radius r/);
assert.throws(()=>solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:-0.1}),/Nose radius r/);

console.log("ok  face-radius tests");
