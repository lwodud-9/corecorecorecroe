import {createServer} from 'node:http';
import {rooms} from './rooms.mjs';
import {Battle} from './sim.js';
import {WebSocket} from 'ws';
import assert from 'node:assert/strict';
// Start directly at the end of wave seven, in this isolated test process.
const tick=Battle.prototype.tick;
Battle.prototype.tick=function(...args){
 const s=this.state;
 if(!s.time){s.wave=7;s.lastBossWave=7;s.unresolved=[7];s.ore=6000;}
 return tick.apply(this,args);
};
const server=createServer();
rooms(server,()=>true,()=>null,()=>{});
server.listen(0,'127.0.0.1',()=>{
 const clients=[],responses=[],after=new Map();
 const timeout=setTimeout(()=>{throw Error('Room timeout')},5000);
 function join(code){
   const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/coop');
   clients.push(ws);
   const send=(action,d={})=>ws.send(JSON.stringify({action,...d}));
   ws.on('open',()=>send('join',{code,role:'hero'}));
   ws.on('message',data=>{
     const v=JSON.parse(data);
     if(!code&&v.room&&v.names.length===1)join(v.room);
     if(!code&&v.room&&v.names.length===2)send('start');
     if(v.trade)responses.push(v.purchased);
     if(!v.state?.market)return;
     const s=v.state,offer=s.market.offers[0];
     if(!ws.requested){ws.requested=true;send('buy',{wave:7,slot:0});}
     if(offer.sold)after.set(ws,s);
     if(after.size===2&&responses.length===2){
       assert.equal(responses.filter(Boolean).length,1);
       assert.equal([...after.values()].filter(st=>st.items[offer.id]).length,1);
       for(const st of after.values())assert.equal(Math.floor(st.ore),6000-offer.cost);
       console.log('Shared stock, single debit, buyer-only equip OK');
       clearTimeout(timeout);clients.forEach(c=>c.close());server.close();
     }
   });
 }
 join('');
});
