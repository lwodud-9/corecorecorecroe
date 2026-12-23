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
