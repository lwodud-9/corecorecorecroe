// Standalone two-client fixture. No test actions are added to the deployed server.
import {createServer} from 'node:http';
import {rooms} from './rooms.mjs';
import {Battle} from './sim.js';
import {WebSocket} from 'ws';
import assert from 'node:assert/strict';
const tick=Battle.prototype.tick;
let transferred=false,rescued=false,pinged=false,entered=false;
Battle.prototype.tick=function(...args){
 const s=this.state;
 if(!s.time){s.items.giant=1;s.hero.curse='tilt';}
 if(s.time>.7&&transferred&&!rescued&&!s.hero.rescues){
   s.others[0].hp=0;s.others[0].x=s.hero.x;s.others[0].y=s.hero.y;
 }
 if(rescued&&pinged&&!entered&&s.dark==null){this.random=()=>.3;s.bases=[];
    if(s.afterMask){const mask=s.enemies.find(e=>e.boss==='flux');if(mask)mask.hp=0;}}
 if(s.dark!=null){
   entered=true;
   if(s.vote?.locked)s.next=0;
   for(const e of s.enemies)e.hp=0;
 }
 return tick.apply(this,args);
};
const server=createServer();
rooms(server,()=>true,()=>null,()=>{});
server.listen(0,'127.0.0.1',()=>{
 const clients=[];let wins=0;
 const timeout=setTimeout(()=>{throw Error('Room timeout')},12000);
 function join(code){
   const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/coop');
   clients.push(ws);
   const send=(action,d={})=>ws.send(JSON.stringify({action,...d}));
   ws.on('open',()=>send('join',{code,role:'hero',superHard:!code,clears:code?3:5}));
   ws.on('message',data=>{
     const v=JSON.parse(data),s=v.state;
     if(!code&&v.room&&v.names.length===1)join(v.room);
     if(!code&&v.room&&v.names.length===2)send('start');
     if(!s)return;
     assert.equal(s.rules.clears,3);assert(s.rules.superHard);
     if(!code&&!ws.sent){
       ws.sent=true;
       send('give',{to:s.others[0].id,id:'giant'});
       send('give',{to:s.others[0].id,id:'giant'});
       send('curse',{id:'tilt',yes:true});send('ping',{x:200,y:200,label:'방어'});
     }
     if(code&&s.items.giant){assert.equal(s.items.giant,1);transferred=true;}
     if(code&&s.ping?.label==='방어')pinged=true;
     if(!code&&s.others[0].hp<=0)send('rescue');
     if(!code&&s.hero.rescues===1&&s.others[0].hp>0){rescued=true;assert.equal(s.items.tilt,1);}
     if(!code&&s.portal)send('gate',{enter:true});
     if(code&&s.dark!=null&&s.vote&&!s.vote.locked)send('summon',{wave:s.vote.wave,accept:true});
     if(s.status==='won'){
       assert(s.afterMask&&s.trueEnd&&s.dark===10);
       if(++wins===2){clearTimeout(timeout);clients.forEach(c=>c.close());server.close();console.log('2 clients · transfer, rescue, ping, ten ballots + ending OK');}
     }
   });
 }
 join('');
});
