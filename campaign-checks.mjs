import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {index,classes,frontCount,modules,expansion,training} from './data.js';
const tick=b=>b.tick(1/30,new Set());
function create(role,clears=0,wide=false){
 const b=new Battle(null,{role,clears,wide});
 assert.equal(b.state.ore,300);
 assert(!b.build('core',9,15));
 return b;
}
assert.equal(Object.keys(expansion).length,101);
assert.equal(Object.keys(modules).length,183);
for(let i=0;i<40;i++){
 const rank=i%7,b=create('hero',rank,i%2===0),s=b.state;
 assert.equal(s.bases.length,frontCount(rank)+1+(s.rules.hexes?.includes("적 기지 증가")?2:0));
 const routes=b.field(9,15,true);
 for(const base of s.bases){
   const x=Math.floor(base.x/32),y=Math.floor(base.y/32);
   assert(b.ground(x,y));
   assert([[1,0],[0,1],[-1,0],[0,-1]].some(([u,v])=>routes[index(x+u,y+v)]>=0));
 }
 const core=s.bases.find(t=>t.id===-2);
 const hp=core.hp;
 b.damage(s.hero,core,100,true,'impact');
 assert(Math.abs(hp-core.hp-100*(1-b.shield()))<.01);
 s.wave=1;s.next=0;tick(b);
 assert.equal(s.enemies.filter(u=>u.master==null).length,s.bases.length);
 const shield=b.shield();s.bases[0].hp=0;tick(b);assert(b.shield()<shield);
}
const w=create('warden'),s=w.state;
s.hero.hp=0;tick(w);assert.equal(s.hero.hp,150);
const loaded=new Battle(JSON.parse(JSON.stringify(s)));
assert.equal(loaded.state.hero.revive,0);
loaded.state.hero.hp=-10;tick(loaded);assert.equal(loaded.state.status,'lost');
const c=create('chemist');c.use();assert(c.state.effectsUntil.rapid&&c.state.effectsUntil.fast);
c.state.next=0;tick(c);assert(c.state.pocket.includes('알약'));
assert.equal(create('captain').state.friends.length,2);
const a=create('hero');assert.equal(a.price('mill'),0);a.build('mill',8,16);assert.equal(a.price('mill'),40);
const p=create('builder');p.build('turret',10,16);const t=p.state.buildings.at(-1);t.hp=50;tick(p);assert(t.hp>50);
const r=create('tracker');assert.equal(r.stats().range,300);
r.build('barracks',10,16);const barracks=r.state.buildings.at(-1);
r.state.metal=0;assert(!r.queue(barracks,'lancer'));assert(r.queue(barracks,'soldier'));
assert(!r.upgrade(barracks));r.state.metal=20;assert(r.upgrade(barracks));
console.log('40 maps, 6 classes, resource gates, shield and reinforcements passed');
