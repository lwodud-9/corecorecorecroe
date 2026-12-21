import assert from 'node:assert/strict';
import {encodeMotion,decodeMotion} from './stream.js';
import {Battle} from './sim.js';
import {localTargets} from './combat.js';
let seed=33;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const wire=v=>JSON.parse(JSON.stringify(v));
let prev=null,decoded=null;
for(let i=1;i<170;i++){
 const reset=i===1||i%50===0;
 const full={enemies:[[7,'raider',i,1,2,90,i%2,0,0,0,i%4===0?{left:i/50}:null],{boss:'n',x:i}],
   friends:[[8,'soldier',9,14,17,4,3,2,1,20,80,10,undefined]],
   shots:[[30,i,i,9,8,null,5,0,undefined]],bolts:[],effects:[[5,'beam',i,i,0,0,'#f88',4]]};
 if(i%7===0)full.friends=[];
 if(i%3===0)full.enemies.push([50,'gyro',2,4,8,9]);
 const delta={};
 prev=encodeMotion(full,delta,prev);
 const packet=wire({...(reset?full:delta),frame:i,reset});
 if(!reset)assert.equal(decodeMotion(wire({...packet,frame:i+1}),decoded),null);
 decoded=decodeMotion(packet,decoded);
 assert(decoded);
 for(const k of Object.keys(full))assert.deepEqual(packet[k],wire(full[k]));
}
// Validate candidate ordering and the tile mask even at map edges.
const b=new Battle(null,{coop:true,wide:true});
const targets=Array.from({length:300},(_,id)=>({id,x:Math.random()*3072,y:Math.random()*2048,hp:id%4}));
const query=localTargets(targets,192,100);
for(let i=0;i<1000;i++){
 const point={x:Math.random()*3072,y:Math.random()*2048};
 const r=i%240;
 assert.equal(b.nearest(point,query(point,r),r),b.nearest(point,targets,r));
}
b.state.friends=targets.slice(0,40);
b.state.enemies=targets.slice(40);
const sites=b.sites();
for(let x=0;x<96;x++)for(let y=0;y<64;y++)
 assert.equal(b.canBuild('core',x,y,sites),b.canBuild('core',x,y));
console.log('Motion deltas, recovery, spatial queries and placement preview agree');
