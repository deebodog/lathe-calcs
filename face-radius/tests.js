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

assert.throws(()=>solve({side:"id",D:130,L:2,A:0,R:0.5}),/Chamfer angle A/);
assert.throws(()=>solve({side:"id",D:130,L:2,A:90,R:0.5}),/Chamfer angle A/);
assert.throws(()=>solve({side:"id",D:130,L:2,A:17.5,R:0}),/Blend radius R/);
assert.throws(()=>solve({side:"id",D:"",L:2,A:17.5,R:0.5}),/Finished diameter D/);
assert.throws(()=>solve({side:"id",D:0,L:2,A:17.5,R:0.5}),/Finished diameter D/);
assert.throws(()=>solve({side:"id",D:130,L:0,A:17.5,R:0.5}),/Chamfer Z length/);
assert.throws(()=>solve({side:"id",D:130,L:2,A:17.5,R:""}),/Blend radius R/);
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
assert.equal(id04.prog,"G01 X132.794 Z0.\nG02 X131.078 Z-0.629 R0.9\nG01 X130. Z-2.338");
assert.equal(id04.Rp,0.9);
let c=tipCentre(id04);
assert.ok(Math.abs(c.dFace-0.9)<1e-9,"ID TNR 0.4 face centre dist");
assert.ok(Math.abs(c.dArc-0.9)<1e-9,"ID TNR 0.4 arc centre dist");

const od04=solve({side:"od",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:0.4});
assert.equal(od04.prog,"G01 X127.206 Z0.\nG03 X128.922 Z-0.629 R0.9\nG01 X130. Z-2.338");
c=tipCentre(od04);
assert.ok(Math.abs(c.dFace-0.9)<1e-9);
assert.ok(Math.abs(c.dArc-0.9)<1e-9);

const id08=solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:0.8});
assert.equal(id08.prog,"G01 X133.594 Z0.\nG02 X131.115 Z-0.909 R1.3\nG01 X130. Z-2.677");
assert.equal(solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:"0.8"}).prog,id08.prog);
c=tipCentre(id08);
assert.ok(Math.abs(c.dFace-1.3)<1e-9,"ID TNR 0.8 face centre dist");
assert.ok(Math.abs(c.dArc-1.3)<1e-9,"ID TNR 0.8 arc centre dist");

const od08=solve({side:"od",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:0.8});
assert.equal(od08.prog,"G01 X126.406 Z0.\nG03 X128.885 Z-0.909 R1.3\nG01 X130. Z-2.677");
c=tipCentre(od08);
assert.ok(Math.abs(c.dFace-1.3)<1e-9);
assert.ok(Math.abs(c.dArc-1.3)<1e-9);

const blank=solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:""});
assert.equal(blank.tnr,0.5);
assert.equal(blank.Rp,1);
assert.equal(solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true}).tnr,0.5);
assert.throws(()=>solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:0}),/Nose radius r/);
assert.throws(()=>solve({side:"id",D:130,L:2,A:17.5,R:0.5,shift:true,tnr:-0.1}),/Nose radius r/);


const od45=solve({side:"od",D:130,L:1,A:45,R:1,shift:true,tnr:0.8});
assert.equal(od45.prog,"G01 X125.572 Z0.\nG03 X128.117 Z-0.527 R1.8\nG01 X130. Z-1.469");
assert.ok(Math.abs(od45.G-0.8*(1-Math.tan(22.5*Math.PI/180)))<1e-12);
assert.equal(W(od45.XeP),"130.");
assert.equal(W(od45.ZeP),"-1.469");

assert.ok(Math.abs(id08.G-0.8*(1-Math.tan(8.75*Math.PI/180)))<1e-12);
assert.equal(W(id08.XeP),"130.");
assert.equal(W(id08.ZeP),"-2.677");
assert.equal(W(od08.XeP),"130.");
assert.equal(W(od08.ZeP),"-2.677");
// Offset chamfer line through the old contact point hits X=D at ZeP
function lineHitsD(q){
 const rad=q.A*Math.PI/180,cA=Math.cos(rad),sA=Math.sin(rad),sgn=q.side==="id"?1:-1;
 const xTouch=q.D+sgn*2*q.tnr*(1-cA),zTouch=-q.L-q.tnr*(1-sA);
 const dR=(q.D-xTouch)/2, dZ=dR/(sgn*Math.tan(rad));
 return zTouch+dZ;
}
assert.ok(Math.abs(lineHitsD(id08)-id08.ZeP)<1e-9,"ID 0.8 line through touch hits X=D at ZeP");
assert.ok(Math.abs(lineHitsD(od08)-od08.ZeP)<1e-9,"OD 0.8 line through touch hits X=D at ZeP");
assert.ok(Math.abs(lineHitsD(od45)-od45.ZeP)<1e-9,"OD 45 line through touch hits X=D at ZeP");

console.log("ok  face-radius tests");
