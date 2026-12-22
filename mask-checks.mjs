import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {bossTempo,hardReward,curses} from './data.js';
import {siege,bossStages} from './frontier.js';
import {fluxMoves,hostile,enemyFire} from './combat.js';

function fixture(players=1){
 const b=new Battle(null,{players,coop:players>1}),s=b.state,f=s.bases.find(t=>t.id===-2);
 b.map.fill(0);s.hero.x=f.x-641;s.hero.y=f.y;siege(b);assert(!f.boss);
 s.hero.x++;siege(b);assert(f.boss);s.hero.x=f.x-115;
 f.cool=0;
 return {b,s,f,h:s.hero};
}
for(const players of [1,2,3,4]){
 const {b,s,f,h}=fixture(players);
 assert.equal(f.maxHp,[23500,47000,75200,105750][players-1]);
 assert.equal(bossTempo(players),[1.15,1.2,1.25,1.3][players-1]);
 hostile(b,f,h,.01);const wind=f.wind.time;
 hostile(b,f,h,wind/bossTempo(players)-.01);assert(f.wind);
 hostile(b,f,h,.02);assert(!f.wind);assert.equal(s.bolts.length,24);
 assert.equal(hardReward({...s,status:'won'}),0);s.rules.superHard=true;
 assert.equal(hardReward({...s,status:'won'}),0);assert.equal(hardReward({...s,status:'won',afterMask:true,darkCleared:true,dark:10}),10000);assert.equal(hardReward({...s,status:'lost'}),0);
}
for(const phase of [1,2]){
 const {b,s,f,h}=fixture();f.stage=phase;
 const moves=new Set();
 for(let n=0;n<24;n++){
   f.cool=0;f.x=f.home.x;f.y=f.home.y;f.repeatMove=null;f.dash=0;
   hostile(b,f,h,.01);assert(f.wind);
   moves.add(f.lastMove);
   hostile(b,f,h,2);
   if(f.lastMove==='seekers'){assert(s.bolts.some(v=>v.homeTime));enemyFire(b,.04);}
   assert(s.bolts.length<=400);s.bolts=[];
 }
 assert.deepEqual(moves,new Set(fluxMoves));
}
const {b,s,f,h}=fixture();f.cycle=2;f.faceOrder=['blink','trample'];f.deckIndex=1;
for(let j=0;j<3;j++){
 f.cool=0;hostile(b,f,h,.01);assert.equal(f.wind.type,'stomp');
 const hp=h.hp;h.safe=0;if(!j)h.x+=80;
 hostile(b,f,h,2);assert.equal(h.hp,hp-(j?20:0));
}
assert(!f.repeatMove);f.stage=2;f.hp=f.maxHp*.1;bossStages(b);assert.equal(f.wind.type,'vanish');
b.damage(h,f,1e8,true,'impact');assert(f.hp>0);hostile(b,f,h,2);assert.equal(s.bolts.length,48);
assert(Object.values(curses).every(v=>v.desc.split(' · ').length>1));
console.log('24 moves, stomp dodge, final stand, scaling, rewards passed');
