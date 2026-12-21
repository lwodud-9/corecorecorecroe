import {createServer} from 'node:http';
import {WebSocket} from 'ws';
import {rooms} from './rooms.mjs';
import {Battle} from './sim.js';
import {decodeMotion} from './stream.js';
import assert from 'node:assert/strict';

// Two deaths on either side of the price boundary, and one browser that
// stops acknowledging frames. All injections are local to this test.
const tick=Battle.prototype.tick;
let first=false,second=false;
Battle.prototype.tick=function(...args){
 const s=this.state;
 if(!first){
   s.others[0].hp=0;s.ore=6100;s.wave=50;s.lastBossWave=50;first=true;
 }else if(s.time>1.2&&!second){
   s.hero.hp=0;s.wave=51;second=true;
 }
 tick.apply(this,args);
};
const server=createServer(),peers=[],counts=[0,0,0,0],spent=[0,0];
let run=false,recovered=false,ready=0;
rooms(server,()=>true,()=>null,()=>{});
const timer=setTimeout(()=>{throw Error('stream timeout')},10000);
function join(code){
 const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/coop');
 peers.push(ws);
 let state,ack=0,bought=false;
 const send=(action,d={})=>ws.send(JSON.stringify({action,...d}));
 ws.on('open',()=>send('join',{code,role:'hero',compact:1,stream:2}));
 ws.on('message',data=>{
   const m=JSON.parse(data);
   if(!code&&m.names?.length===1)for(let i=0;i<3;i++)join(m.room);
   if(!code&&m.names?.length===4&&!run){run=true;send('start');}
   if(!m.state||ws.readyState!==1)return;
   const s=m.state,id=s.hero.id%1000000,v=m.packed;
   state=decodeMotion(v,state);assert(state);
   if(id===3&&counts[id]>0&&v.reset)recovered=true;
   if(id!==3||!ack||s.time>1.6)ack=v.frame;
   send('keys',{keys:['arrowright'],frame:ack,seq:++counts[id]});
   if(s.hero.hp<=0&&!bought){
     assert(id<2);assert.equal(s.reviveCost,id?1000:5000);
     send('revive',{cost:s.reviveCost});send('revive',{cost:s.reviveCost});
     bought=true;
   }else if(s.hero.hp>0&&bought)spent[id]||=s.reviveCost;
   if(s.time<3.2||ws.finished)return;
   ws.finished=true;
   assert(s.ore>=100&&s.ore<300);assert(s.hero.hp>0);
   if(++ready===4){
     clearTimeout(timer);peers.forEach(p=>p.close());server.close();
     assert.deepEqual(spent,[5000,1000]);
     assert(recovered&&counts[3]<counts[0]-3);
     assert(counts.slice(0,3).every(n=>n>=30));
     console.log('4 streams, delayed peer rejoined from keyframe, single debits at 50/51',counts);
   }
 });
}
server.listen(0,'127.0.0.1',()=>join(''));
