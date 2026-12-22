import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {hardReward} from './data.js';
import {launch} from './rooms.mjs';
function start(n,opts){
 let seed=385;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 if(n===1){
   const b=new Battle(null,opts);assert(!b.build('core',9,15));return b;
 }
 const room={players:Array.from({length:n},(_,index)=>({index,name:'p'+index,role:'hero',keys:new Set(),...(index?{beginner:true}:opts)}))};
 launch(room);return room.game;
}
const old=Math.random;
try {
 for(const n of [1,2,4]){
   const easy=start(n,{beginner:true,superHard:true,ultra:true}).state;
   assert(easy.rules.beginner&&!easy.rules.superHard&&!easy.rules.ultra);
   const saved=JSON.parse(JSON.stringify(easy));saved.rules.superHard=true;
   assert.equal(hardReward({...saved,status:'won'}),0);
   assert(!new Battle(saved).state.rules.superHard);
   const normal=start(n,{});normal.state.next=0;normal.rush();
   assert.equal(normal.state.enemies.length,3);
   const b=start(n,{superHard:true}),s=b.state;
   assert(s.rules.superHard&&!s.rules.beginner);
   assert.equal(hardReward({...s,status:'won'}),0);assert.equal(hardReward({...s,status:'won',afterMask:true,darkCleared:true,dark:10}),10000);
   s.next=0;b.rush();
   assert.equal(s.enemies.length,5);
   assert.equal(s.lastCount,({1:28,2:42,4:68})[n]);
   s.time=.31;b.rush();assert.equal(s.enemies.length,8);
   s.time=5;b.rush();assert(s.enemies.length>=Math.min(s.lastCount,46));
 }
 const b=start(4,{superHard:true}),s=b.state;
 s.next=0;s.wave=8;s.kills=s.lastCount=50;b.rush();
 s.time=60;b.rush();assert.equal(s.enemies.length,260);assert(s.pending.length>0);
 let total=0;
 do {total+=s.enemies.length;s.enemies=[];b.rush()}while(s.enemies.length);
 assert.equal(total,s.lastCount);assert.equal(s.pending.length,0);
 console.log('Difficulty isolation, reinforcement cadence and queue checks passed');
}finally{Math.random=old}
