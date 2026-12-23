import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {starterMods} from './outpost.js';
for(const [weapon,id] of Object.entries(starterMods)){
 const b=new Battle(null,{weapon});assert.equal(b.state.items[id],1);
 assert.equal(b.stats().damage,23);assert.equal(new Battle(b.state).state.items[id],1);
 if(weapon==='amber'){b.fireHero(new Set(['arrowright']));assert.equal(b.shots[0].power,34.5);}
}
const b=new Battle(null,{lab:true}),s=b.state;
s.rules.practice=true;b.map.fill(0);s.bases=[];b.grid();b.effects.push({life:.2});
for(let i=0;i<30;i++)b.tick(1/30,new Set());
assert(b.visible.every(Boolean));assert(s.seen.every(Boolean));assert(!b.effects.length);
for(const n of [1,3,5]){
 assert(b.startArena('heavy','runner',n));
 for(let i=0;i<1200&&!s.arena.result;i++)b.tick(1/30,new Set());
 assert(s.arena.result);b.clearPractice();assert(!s.enemies.length);
}
import {signatures,modules,width,size} from './data.js';
import {hostile} from './combat.js';
import {crownBoss} from './frontier.js';
for(const id of Object.values(starterMods))assert.equal((modules[id]||signatures[id]).tier,'C');
for(const id of ['steelEdge','furnaceJet'])for(const wave of [3,17]){
 const game=new Battle(),s=game.state;s.wave=wave;s.items.hammer=2;
 game.takeItem({id});game.decideCurse(id,false);assert.equal(s.items.hammer,2);
 game.takeItem({id});game.decideCurse(id,true);assert(!s.items.hammer);
 for(;s.wave<=30;s.wave++){
  game.waveItem();game.waveItem();
  assert.equal(s.hero.focusCount,Math.floor(s.wave/5));
  assert.equal(Object.values(s.items).reduce((a,b)=>a+b),1+Math.floor(s.wave/5));
  for(const key in s.items)if(key!==id)assert.equal(signatures[key].tree,id);
 }
}
assert(!b.startArena('flux','heavy',1));
assert(b.startArena([{id:'flux',count:1}],[{id:'eclipse',count:1},{id:'heavy',count:4}],null,{'@flux':true,'@eclipse':true}));
for(let i=0;i<3600&&!s.arena.result;i++)b.tick(1/30,new Set());
assert(s.arena.result);
const u={x:150,y:200,id:890};crownBoss(s,u,true,'eclipse');u.cool=0;s.hero.x=width*size-22;s.hero.y=200;
hostile(b,u,s.hero,.01);assert.equal(u.wind.len,width*size-150);hostile(b,u,s.hero,2);
assert.equal(u.sweep,3);
for(let i=0;i<91;i++){s.time+=1/30;hostile(b,u,null,1/30);}
assert(u.sweep<=0);assert(b.effects.filter(v=>v.kind==='beam'&&v.tx===width*size).length>15);
