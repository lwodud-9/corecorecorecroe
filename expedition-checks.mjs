import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {buildings} from './data.js';
import {launch} from './rooms.mjs';
const sites=new Set();
for(let i=0;i<100;i++){
 const b=new Battle(null,{wide:i%2===0,players:i%2?1:4,clears:i%8,beginner:true}),s=b.state;
 assert.equal(s.ore,500);assert.equal(s.deadline,45);
 assert(!b.build('core',9,i%2?15:17));
 const home=s.buildings[0],d=v=>Math.hypot(v.x-home.x,v.y-home.y);
 assert.equal(home.hp,Math.ceil(buildings.core.hp*1.5));
 const fort=s.bases.find(v=>v.id===-2);
 sites.add(fort.x+','+fort.y);
 for(const v of s.bases){
   assert(d(v)<=d(fort));assert(b.ground(v.x>>5,v.y>>5));
   for(const u of s.bases)if(u!==v)assert(Math.hypot(u.x-v.x,u.y-v.y)>=192);
 }
 const load=new Battle(JSON.parse(JSON.stringify(s)));assert.deepEqual(load.state.bases,s.bases);
}
assert(sites.size>40);
const r={players:[4,2].map((clears,i)=>({name:'p'+i,keys:new Set(),role:'hero',clears,beginner:true}))};
launch(r);assert.equal(r.game.state.rules.clears,2);assert.equal(r.game.state.rules.beginner,true);
const b=new Battle(),s=b.state;b.map.fill(0);
const keys=new Set(['arrowright']);
s.items.novaLance=1;
for(let i=0;i<45;i++){s.time+=1/30;b.fireHero(keys,1/30)}
assert.equal(b.effects.filter(e=>e.kind==='beam'&&e.color==='#ff2457').length,6);
s.items={siegeDial:1,ionKite:1};
for(let i=0;i<10;i++){s.time+=1/30;b.fireHero(keys,1/30)}
assert(s.hero.cursor.x>s.hero.x);assert(b.effects.some(e=>e.color==='#57eaff'));
b.fireHero(new Set());b.fireHero(new Set());
assert.equal(b.shots.filter(p=>p.warhead).length,1);
console.log('Expedition tests passed',sites.size);
