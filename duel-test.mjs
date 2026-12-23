import WebSocket from 'ws';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
const origin='http://localhost:19064';
const server=spawn(process.execPath,[fileURLToPath(new URL('./server.mjs',import.meta.url))],{env:{...process.env,PORT:19064,GAME_ORIGIN:origin,DB_PATH:':memory:',GOA_AUTH:'',GOA_KEY:''},stdio:'inherit'});
const players=[];
async function post(path,data,session=''){
 const r=await fetch(origin+'/'+path,{method:'POST',headers:{origin,authorization:'Bearer '+session},body:JSON.stringify(data)});
 return r.json();
}
async function until(test){for(let i=0;i<120;i++){if(test())return;await delay(30);}throw Error('timeout');}
try{
 await delay(500);
 for(let i=0;i<4;i++){
   const {session}=await post('register',{name:'test'+i,password:'temporaryPassword'});
   assert(session);
   const g=await post('clan',{action:i?'join':'create',tag:'team'},session);
   assert.equal(g.members.length,i+1);
   if(i)assert((await post('clan',{action:'kick',target:'test0'},session)).error);
   assert((await post('presence',{},session)).online.includes('test0'));
   assert((await post('presence',{})).online.includes('test'+i));
   const w=new WebSocket('ws://localhost:19064/coop',{origin});
   players.push(w);
   w.on('message',raw=>w.frame=JSON.parse(raw));
   w.on('open',()=>w.send(JSON.stringify({action:'duel',token:session,code:i?players[0].frame.code:''})));
   await until(()=>w.frame);assert.equal(w.frame.side,i%2);
 }
 for(const w of players)w.send(JSON.stringify({action:'deploy',kind:0,lane:1}));
 await until(()=>players.every(w=>w.frame.units.length===4));
 assert.equal(players[0].frame.energy,5);players[3].close();
 await until(()=>players[0].frame.end);
 console.log('4 clients OK');
}finally{for(const w of players)w.terminate();server.kill();}
