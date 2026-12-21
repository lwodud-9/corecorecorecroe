import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {modules,terrainAt} from './data.js';
const keys=new Set();
const step=(b,n)=>{for(let i=0;i<n;i++)b.tick(1/30,keys);};
const late=new Battle();
step(late,749);assert.equal(late.state.status,'playing');step(late,1);assert(late.state.hunted);assert(late.state.enemies.length>=4);assert.equal(late.state.status,'playing');step(late,1200);assert.equal(late.state.status,'lost');
const b=new Battle(),s=b.state;
for(const d of [...s.bases,...s.drops])assert(b.ground(Math.floor(d.x/32),Math.floor(d.y/32)),JSON.stringify(d));
assert(!b.build('core',9,15));assert(!b.build('wall',10,16));
assert(!b.passable(10,16));
keys.add('d');step(b,16);keys.clear();assert(s.hero.x>352);
assert(!b.build('mill',10,17));assert(!b.build('forge',11,17));
assert(Math.abs(b.income('wood')-.85)<1e-6);assert.equal(b.income('metal'),.58);
assert.equal(Object.keys(modules).length,168);
for(const id of Object.keys(modules))assert('ABCD'.includes(modules[id].tier));
for(const n of [0,2,4]){
  const test=new Battle(),v=test.state;
  test.build('core',10,16);
  v.ore=v.metal=1000;
  for(let i=0;i<n;i++)test.build('turret',11,14+i);
  step(test,30*140);
  console.log(n,v.status,v.time,v.wave,v.enemies.length,v.items,v.buildings.map(o=>o.hp));
}
const c=new Battle();
c.build('core',10,16);
step(c,30*86.5);
assert.equal(c.state.enemies.length,14);
const save=JSON.parse(JSON.stringify(c.state));
const loaded=new Battle(save);
assert.equal(loaded.state.deadline,25);
console.log('ok');
// Fixed campaign map for the assault and pursuit regression.
for(const equipped of [false,true]){
let seed=402;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const end=new Battle(null,{relaxed:true});
end.build('core',10,16);
if(equipped)Object.assign(end.state.items,{squad:3,medic:2,twin:1});
for(let i=0;i<40;i++)end.spawn(end.state.buildings[0],'friends',i%3?'lancer':'soldier',i);
for(const id of [-3,-1,-4,-5,-2]){
  const base=end.state.bases.find(v=>v.id===id);
  if(!base)continue;
  for(const u of end.state.friends)u.order={x:base.x,y:base.y,target:id};
  for(let j=0;j<3600&&base.hp>0;j++)end.tick(1/30,keys);
  console.log(id,base.hp,end.state.time,end.state.status,end.state.friends.length);
}
if(!equipped){assert.equal(end.state.status,'lost');assert(end.state.bases.find(t=>t.id===-2)?.boss);continue;}
assert.equal(end.state.status,'won');
assert.equal(end.state.caches.length,4);
}
