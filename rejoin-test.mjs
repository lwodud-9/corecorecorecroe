import {createServer} from 'node:http';
import {WebSocket} from 'ws';
import {rooms} from './rooms.mjs';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
const server=createServer(),peers=[];
const now=Date.now;
let offset=0;
Date.now=()=>now()+offset;
const service=rooms(server,()=>true,t=>t==='member'?{name:'pilot'}:null,()=>{});
const until=async condition=>{
 for(let i=0;i<240;i++){if(condition())return;await wait(20);}
 throw Error('rejoin condition timed out: '+condition);
};
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
function connect(payload){
 const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/coop');
 const p={send:v=>ws.send(JSON.stringify(v)),ws};
 peers.push(p);ws.on('open',()=>p.send(payload));
 ws.on('message',data=>{
   const m=JSON.parse(data);
   if(m.state&&!p.first)p.first=m;
   Object.assign(p,m);
 });
 return p;
}
try{
 const join={action:'join',code:'',compact:1,stream:2,canResume:true,role:'hero'};
 const a=connect({...join,token:'member'});await until(()=>a.room);
 const code=a.room,b=connect({...join,code,role:'warden'});
 await until(()=>a.names.length===2);a.send({action:'start'});
 await until(()=>a.state&&b.state&&a.ticket&&b.ticket);
 const tag=b.self,id=b.state.hero.id;
 a.ws.terminate();await until(()=>b.state.reconnectWait);
 const time=b.state.time;await wait(220);assert.equal(b.state.time,time);
 const resume={action:'resume',ticket:a.ticket,code};
 const wrong=connect(resume);await until(()=>wrong.bye);
 const back=connect({...resume,token:'member'});
 await until(()=>back.state&&!back.state.suspended);
 assert(back.host&&back.first.packed.reset&&back.first.state.land&&back.first.state.rules);
 b.ws.terminate();await until(()=>back.state.reconnectWait);
 const guest=connect({...resume,ticket:b.ticket});
 await until(()=>guest.state);assert.equal(guest.self,tag);
 assert.equal(guest.state.hero.id,id);assert.equal(guest.state.hero.maxHp,150);
 guest.ws.terminate();await until(()=>back.state.reconnectWait);
 offset+=61000;await until(()=>back.state.others.length===0&&!back.state.suspended);
 const expired=connect({...resume,ticket:b.ticket});await until(()=>expired.bye);
 back.ws.terminate();await wait(150);offset+=61000;await wait(150);
 const closed=connect({...resume,token:'member'});await until(()=>closed.bye);
 console.log('Host, guest, identity, snapshot and 60s expiry OK');
}finally{
 Date.now=now;
 for(const p of peers)p.ws.terminate();
 server.close();
}
