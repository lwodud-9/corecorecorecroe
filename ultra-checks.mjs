import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {hardReward,creditsAllowed,awardBreach} from './data.js';
import {siege} from './frontier.js';
import {hostile} from './combat.js';
import {launch,ballot} from './rooms.mjs';
const tick=b=>b.tick(1/30,new Set());
function init(extra={}){
 const b=new Battle(null,{expedition:true,...extra});b.map.fill(0);b.state.drops=[];
 assert(!b.build('core',9,15));b.random=()=>.999;return b;
}
const b=init({ultra:true}),s=b.state,normal=init();
for(const k of ['ore','wood','metal'])assert.equal(b.income(k),normal.income(k)*.75);
for(const g of [normal,b])g.spawn(g.state.hero,'enemies','heavy');
assert.equal(s.enemies.pop().hp,Math.round(normal.state.enemies.pop().hp*1.5));
s.next=0;b.rush();assert(s.counter);
for(let i=1;i<=29;i++){
 s.wave=i;siege(b);siege(b);
 assert.equal(s.enemies.filter(v=>v.boss&&v.wave===i).length,i%5===0?1:0);
}
const boss=s.enemies.find(u=>u.boss);
boss.hp*=.8;b.bossRecovery(boss,1);assert.equal(boss.regen,.001);
boss.wind={left:1,type:'beam'};hostile(b,boss,s.hero,.5);assert(Math.abs(boss.wind.left-.35)<1e-6);
for(const clears of [0,3,4,5]){
 const u=init({ultra:true,clears}),v=u.state;
 v.wave=25;tick(u);assert(v.omen&&!v.march);
 v.wave=29;v.next=0;tick(u);
 assert(v.march);assert.equal(v.wave,30);
 const chief=v.enemies.find(e=>e.march&&e.finalForm);
 assert(chief);assert.equal(chief.wave,30);
 if(!clears)assert.equal(chief.maxHp,94000);
 assert(v.enemies.some(e=>e.wave===30&&e.boss&&!e.finalForm));
}
function clearMain(u){
 const v=u.state;v.bases=[];tick(u);
 if(v.rules.ultra){
   assert(v.afterMask&&!v.portal);
   tick(u);
   const masks=v.enemies.filter(e=>e.boss==='flux'&&e.march);
   assert.equal(masks.length,1);assert(masks[0].finalForm);
   masks[0].hp=0;tick(u);
 }else assert(!v.afterMask);
 assert(v.portal);
}
for(const beginner of [true,false]){
 const u=init({beginner,ultra:!beginner,clears:4}),v=u.state;
 clearMain(u);assert.equal(hardReward(v),0);
 if(!beginner){u.chooseGate(false);assert(v.portal&&v.status==='playing');}
 u.chooseGate(true);
 for(let i=1;i<=10;i++){
   v.next=0;tick(u);assert.equal(v.dark,i);assert.equal(hardReward(v),0);
   const boss=v.enemies.find(e=>e.boss);
   if(i===10)assert.equal(boss.maxHp,Math.round(72000*1.72*1.25*(beginner?.7:2)));
   for(const e of v.enemies)e.hp=0;
   tick(u);
 }
 assert.equal(v.status,'won');assert(v.darkCleared);assert.equal(v.trueEnd,!beginner);
 assert.equal(creditsAllowed(v),!beginner);assert.equal(hardReward(v),beginner?0:20000);
 assert(awardBreach({owned:['hero']},v));
 const fail=init({beginner,ultra:!beginner});clearMain(fail);fail.chooseGate(true);fail.state.hero.hp=0;tick(fail);
 assert.equal(fail.state.status,beginner?'won':'lost');assert.equal(hardReward(fail.state),0);
}
const room={players:[0,1,2,3].map(index=>({index,name:'p'+index,keys:new Set(),role:'hero',ultra:!index,superHard:true}))};
launch(room);const game=room.game,v=game.state;assert(v.rules.ultra&&!v.rules.superHard);
v.wave=30;v.lastBossWave=30;clearMain(game);game.chooseGate(false);assert(v.portal);game.chooseGate(true);
for(const p of room.players.slice(0,2))ballot(room,p,{wave:101});
assert(v.vote.locked);v.next=0;tick(game);assert.equal(v.dark,1);
console.log('Ultra and beginner routes passed');
