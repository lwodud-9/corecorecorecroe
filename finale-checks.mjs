import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {launch} from './rooms.mjs';
import {hostile,volley} from './combat.js';
import {flock,recruit,assistWing} from './wing.js';
import {modules} from './data.js';
import {siege} from './frontier.js';
assert.deepEqual([1,2,3].map(i=>flock.filter(p=>!p.exclusive&&p.stars===i).length),[7,10,5]);
for(const [n,stars] of [[0,1],[.74999,1],[.75,2],[.98999,2],[.99,3],[.99999,3]]){
 const p={cores:600};
 assert.equal(recruit(p,()=>n).pet.stars,stars);
 assert.equal(p.cores,300);
 assert(recruit(p,()=>n).duplicate);assert.equal(p.cores,100);
 assert.equal(recruit(p),null);
}
for(const p of flock){
 const b=new Battle(null,{pet:p.id}),s=b.state;
 b.map.fill(0);b.spawn(s.hero,'enemies','heavy');assistWing(b);assert(s.hero.dealt>0,p.name);
}
for(const [n,tier] of [[.579,'D'],[.58,'C'],[.87,'B'],[.95,'A']]){
 const b=new Battle(),s=b.state;b.random=()=>n;s.ore=10000;b.fabricate();b.fabricate();
 assert.equal(s.ore,0);assert.equal(s.rewards.length,1);assert.equal(modules[s.rewards[0].id].tier,tier);
}
for(const id of Object.keys(modules).slice(-10)){
 const b=new Battle(),s=b.state;s.items[id]=1;s.hero.aim=0;
 for(let i=0;i<8;i++)volley(b);
 assert(b.shots.length>8||b.effects.some(e=>e.kind==='beam'),id);
}
for(let n=2;n<=4;n++){
 const r={players:Array.from({length:n},(_,index)=>({index,name:'guest'+index,role:'hero',keys:new Set(),pet:index}))};
 launch(r);const b=r.game,s=b.state;
 assert.equal(b.income(),.8/n);assert.equal(b.bundle({resource:'ore'}),45/n);
 assert.equal(s.others.at(-1).pet,n-1);
 const u=s.others[0];b.damage(u,{type:'heavy',hp:5},250,true,'impact');assert.equal(u.dealt,5);
 assert(!s.hero.dealt);
 s.wave=39;s.next=0;b.tick(1/30,new Set());
 assert(s.march);assert(s.omen);assert.equal(s.wave,40);
 const count=s.pending.length;assert(count>0);
 assert(s.enemies.some(e=>e.enraged));assert(s.enemies.some(e=>e.march));
 s.next=0;for(let i=0;i<25;i++)b.tick(1/30,new Set());
 assert.equal(s.wave,40);assert(s.pending.length<count);
}
const b=new Battle(),s=b.state;b.map.fill(0);
const t=s.bases.find(x=>x.id===-2);
s.hero.x=t.x-125;s.hero.y=t.y;siege(b);t.cool=0;hostile(b,t,s.hero,.05);assert.equal(t.wind.type,'blink');
const dest=t.wind;hostile(b,t,s.hero,1);assert.equal(t.x,dest.x);assert.equal(t.y,dest.y);assert.equal(s.bolts.length,24);
console.log('22 companions, tier boundaries, ten weapons, shared income, damage, march, blink passed');
{
 const r={players:Array.from({length:4},(_,index)=>({index,name:'p'+index,role:'hero',keys:new Set()}))};
 launch(r);
 const g=r.game,s=g.state;
 for(const [i,p] of r.players.entries()){
   const h=p.hero;
   g.damage(h,{hp:100,x:h.x,y:h.y},10+i,true,'impact');
   g.damage({owner:h.id,type:'turret',x:h.x,y:h.y,damage:0},{hp:100,x:0,y:0},20+i,true,'shot');
   g.damage({owner:h.id,type:'soldier',x:h.x,y:h.y},{hp:100,x:0,y:0},5,true,'shot');
   assert.equal(h.dealt,35+2*i);
 }
}
