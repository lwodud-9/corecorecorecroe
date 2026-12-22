import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {winterAction,koreaDay,questBoard,outfit,errands,benchInfo} from './wing.js';
import {hardReward} from './data.js';
import {volley} from './combat.js';
import {launch} from './rooms.mjs';
const p={cores:90000,pets:[0,7]},now=Date.now(),run=op=>winterAction(p,op,now);
for(const kind of ['pet','gear']){
 assert(run({action:'buyPack',kind}).purchased);assert(run({action:'buyPack',kind}).error);
 const op={action:'strike',kind,id:22,perfect:true};
 for(let i=0;i<4;i++){
   const before=p.cores;
   assert.equal(run({...op,level:i}).power,125+25*i);
   assert.equal(p.cores,before-1000*(i+1));
   assert(run({...op,level:i}).error);
 }
 assert(run({...op,level:4}).error);
}
assert.equal(benchInfo(p,'pet',0).cost,100);assert.equal(benchInfo(p,'pet',7).cost,600);
assert.deepEqual(outfit(p),{petBoost:200,gearBoost:200});
const s1=new Battle(null,{winter:22,...outfit(p)});assert.equal(s1.stats().damage,23*1.2);
const room={players:[0,1].map(i=>({name:'p'+i,keys:new Set(),role:'hero',winter:22,...(i?outfit(p):{})}))};launch(room);
assert.equal(room.game.state.others[0].gearBoost,200);assert(!room.game.state.hero.gearBoost);
const day=koreaDay(now),q=questBoard(p,day);assert.equal(new Set(q.ids).size,3);
for(const id of q.ids){
 const [key,value,,reward]=errands[id],op={action:'claimTask',id,day};
 assert(run(op).error);q.best[key]=value;assert.equal(run(op).reward,reward);assert(run(op).error);
}
assert(!questBoard(p,day+1).taken.length);
for(const id of ['rustSeed','tailFin','bitCrush','mintFuse','sunLoop','amberJaw','ghostRail','polarFan','meteorVeil','coronaArc','jadeBloom','novaJaw']){
 const b=new Battle(),s=b.state;s.items[id]=1;s.hero.aim=0;s.hero.moving=id==='tailFin';
 for(let i=0;i<7;i++)volley(b);
 assert(b.shots.length>7||b.effects.length,id);
}
for(const clears of [3,5]){
 const b=new Battle(null,{superHard:true,expedition:true,clears}),s=b.state;b.map.fill(0);b.build('core',9,15);
 const tick=()=>b.tick(1/30,new Set());s.bases=[];tick();
 assert(s.afterMask&&!s.portal);const mask=s.enemies.find(v=>v.boss==='flux');assert(mask);
 tick();assert.equal(s.enemies.filter(v=>v.boss==='flux').length,1);
 mask.hp=0;tick();assert(s.portal);b.chooseGate(false);assert(s.portal);
 b.chooseGate(true);s.buildings[0].hp=0;tick();assert.equal(s.status,'lost');assert.equal(hardReward(s),0);
}
console.log('Atelier, missions, party, modules and hard campaign passed');
