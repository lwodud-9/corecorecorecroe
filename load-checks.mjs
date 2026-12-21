// Isolated four-client load test. No accounts, cloud calls or test commands on the live server.
import {createServer} from 'node:http';
import {rooms} from './rooms.mjs';
import {Battle} from './sim.js';
import {WebSocket} from 'ws';
import assert from 'node:assert/strict';

// Use --close for a concentrated battle instead of a spread-out 96×64 map.
// cpuMsPerSec includes test clients. Wire bytes are measured after WS compression.
const close=process.argv.includes('--close');
let seed=752;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const tick=Battle.prototype.tick,steps=[],gaps=[],clients=[],sockets=[];
let last,initial,raw=0,start,bytes,cpu,started=false;
Battle.prototype.tick=function(...args){
 const s=this.state;
 if(s.time===0){
  this.map.fill(0);
  if(!close)s.others.forEach((h,i)=>{h.x=560+650*i;h.y=176+520*i;});
  for(let i=0;i<240;i++){
    assert(this.spawn(s.bases[i%s.bases.length],'enemies',i%7?'heavy':'caster',i));
    const u=s.enemies.at(-1);
    if(close){u.x=455+i%16*10;u.y=410+Math.floor(i/16)*14;u.hp=u.maxHp=1600;}
  }
  for(let i=0;i<60;i++)assert(this.spawn(s.buildings[0],'friends','soldier',i));
  for(let i=0;i<100;i++)s.buildings.push({...s.buildings[0],id:s.id++,x:48+32*(i%50),y:80+32*(i>>5),type:'wall'});
  for(let i=0;i<120;i++)s.bolts.push({x:600+i,y:550,dx:.323,dy:.946,speed:80,left:700,power:19});
  this.grid();this.reveal();
 }
 const t=performance.now();
 tick.apply(this,args);
 if(start)steps.push(performance.now()-t);
};
const server=createServer();
rooms(server,()=>true,()=>null,()=>{});
server.on('connection',s=>sockets.push(s));
const written=()=>sockets.reduce((total,s)=>total+s.bytesWritten,0);
const mean=a=>+(a.reduce((v,w)=>v+w,0)/a.length).toFixed(2);
const p95=a=>+a.sort((a,b)=>a-b)[Math.floor((a.length-1)*.95)].toFixed(2);
const timeout=setTimeout(()=>{throw Error('load test timeout')},18000);
function join(code){
 const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/coop',{perMessageDeflate:true});
 clients.push(ws);
 const send=(action,d={})=>ws.send(JSON.stringify({action,...d}));
 ws.on('open',()=>send('join',{code,role:'hero',compact:1,stream:2}));
 ws.on('message',data=>{
   const msg=JSON.parse(data);
   if(!code&&msg.names?.length===1)for(let i=1;i<4;i++)join(msg.room);
   if(!code&&msg.names?.length===4&&!started){started=true;send('start');}
   if(!msg.state||ws.readyState!==1)return;
   assert.equal(msg.state.others.length,3);
   if(start)raw+=data.length;
   send('keys',{keys:['arrowright'],frame:msg.packed.frame});
   if(code)return;
   const now=performance.now();
   if(!start&&msg.state.time>=1){
     initial=msg.state.time;last=start=now;cpu=process.cpuUsage();bytes=written();
   }else if(start){
     gaps.push(now-last);last=now;
     if(msg.state.time-initial<3.99)return;
     const elapsed=(now-start)/1000,used=process.cpuUsage(cpu);
     assert(steps.length>=119&&gaps.length>=38);
     console.log({close,ticks:steps.length,tickMs:mean(steps),tickP95:p95(steps),frameMs:mean(gaps),frameP95:p95(gaps),
       cpuMsPerSec:Math.round((used.system+used.user)/1000/elapsed),wireBytesPerPlayerSec:Math.round((written()-bytes)/4/elapsed),jsonBytesPerPlayerSec:Math.round(raw/4/elapsed)});
     clearTimeout(timeout);clients.forEach(w=>w.close());server.close();
   }
 });
}
server.listen(0,'127.0.0.1',()=>join(''));
