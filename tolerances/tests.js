const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
const m={exports:{}};new Function("module",src)(m);const {solve,parseCallout,fmtClean,fmtSigned}=m.exports;
let n=0;
const eq=(a,b,msg)=>{assert.equal(a,b,msg);n++};
const near=(a,b,msg)=>{assert.ok(Math.abs(a-b)<1e-9,`${msg}: got ${a}, want ${b}`);n++};

// Adam's 4 examples + PB bush 120 E9
function chk(raw,kind,min,max,mean,pm,up,lo){
 const p=parseCallout(raw);
 assert.ok(p,"parse "+raw);
 eq(p.kind,kind,"kind "+raw);
 const r=solve(p);
 near(r.min,min,"min "+raw);
 near(r.max,max,"max "+raw);
 near(r.mean,mean,"mean "+raw);
 near(r.pm,pm,"pm "+raw);
 near(r.up,up,"up "+raw);
 near(r.lo,lo,"lo "+raw);
}
chk("100.00h7","shaft",99.965,100.000,99.9825,0.0175,0,-0.035);
chk("100.00f7","shaft",99.929,99.964,99.9465,0.0175,-0.036,-0.071);
chk("10.00h7","shaft",9.985,10.000,9.9925,0.0075,0,-0.015);
chk("100.00H7","hole",100.000,100.035,100.0175,0.0175,0.035,0);
chk("120E9","hole",120.072,120.159,120.1155,0.0435,0.159,0.072);

// Additional ISO 286-2 checks: JS/js, J/j, K7/M7/N7/P7 (Delta rule), M6@250-315, N9>3mm
chk("50js7","shaft",49.9875,50.0125,50.000,0.0125,0.0125,-0.0125);
chk("50JS7","hole",49.9875,50.0125,50.000,0.0125,0.0125,-0.0125);
chk("100J7","hole",99.987,100.022,100.0045,0.0175,0.022,-0.013);
chk("100j6","shaft",99.991,100.013,100.002,0.011,0.013,-0.009);
chk("100K7","hole",99.975,100.010,99.9925,0.0175,0.010,-0.025); // ES = -3 + 13 = +10, EI = -25
chk("50P7","hole",49.958,49.983,49.9705,0.0125,-0.017,-0.042); // ES = -26 + 9 = -17, EI = -42
chk("300M6","hole",299.959,299.991,299.975,0.016,-0.009,-0.041); // note b: ES = -9
chk("50N9","hole",49.938,50.000,49.969,0.031,0,-0.062); // N > IT8 above 3 mm: ES = 0
chk("100K9","hole",99.913,100.000,99.9565,0.0435,0,-0.087); // K > IT8 above 3 mm: ES = 0
chk("10K9","hole",9.964,10.000,9.982,0.018,0,-0.036); // K > IT8 above 3 mm: ES = 0
chk("20g6","shaft",19.980,19.993,19.9865,0.0065,-0.007,-0.020);
chk("500h7","shaft",499.937,500.000,499.9685,0.0315,0,-0.063);
chk("3H7","hole",3.000,3.010,3.005,0.005,0.010,0);

// Bad inputs rejected
for(const bad of [{kind:"shaft",nom:0,letter:"h",grade:7},{kind:"shaft",nom:501,letter:"h",grade:7},{kind:"shaft",nom:10,letter:"j",grade:8},{kind:"hole",nom:10,letter:"j",grade:5},{kind:"hole",nom:100,letter:"h",grade:14},{kind:"shaft",nom:100,letter:"h",grade:3},{kind:"shaft",nom:0.5,letter:"a",grade:9}]){
 let threw=false;try{solve(bad)}catch(e){threw=true}
 assert.ok(threw,"should reject "+JSON.stringify(bad));n++;
}
eq(parseCallout("100Js7"),null,"mixed case rejected");
eq(parseCallout("100h"),null,"missing grade rejected");

console.log("ok  tolerances tests ("+n+" checks)");
