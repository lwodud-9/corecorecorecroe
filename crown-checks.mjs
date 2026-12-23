import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {crownBoss} from './frontier.js';
import {hostile,enemyFire} from './combat.js';
for(const players of [1,4])for(const kind of ['umbra','eclipse','riders','omega'])for(const stage of [1,2]){
 const b=new Battle(null,{players,clears:5,expedition:true}),s=b.state,h=s.hero;b.map.fill(0);
 const u={x:660,y:520,id:900};h.x=850;h.y=520;
 crownBoss(s,u,true,kind);u.stage=stage;
 if(kind==='umbra'&&players===1)assert.equal(u.maxHp,156563);
 assert.equal(u.power,65);
 const seen=new Set;
 for(let k=0;k<14;k++){
   s.bolts=[];b.effects=[];u.cool=0;u.dash=0;u.sweep=0;h.hp=100;h.safe=0;
   hostile(b,u,h,.01);
   const w=u.wind;assert(w);seen.add(w.cast||w.type);
   assert(!['stomp','echo','minefield','pillars'].includes(w.type));
   hostile(b,u,h,3);
   assert(!s.bolts.some(p=>p.delay>0||!p.royal));
   if(w.cast==='maw'){assert.equal(b.effects.filter(v=>v.kind==='beam'&&v.r===39).length,1);assert.equal(h.hp,80)}
   if(w.cast==='mill'){
     const prev=u.aim;s.time+=.12;hostile(b,u,h,.12);assert.notEqual(u.aim,prev);
     assert.equal(b.effects.filter(e=>e.kind==='beam').length,8);
   }
   if(w.cast==='harvest'){
     assert.equal(s.bolts[0].r,20);
     for(let i=0;i<22;i++)enemyFire(b,1/30);
     assert(s.bolts.length>=20);
   }
   if(w.cast==='lattice')assert.equal(s.bolts.length,22);
   if(w.cast==='zigzag')assert.equal(s.bolts.length,84);
   assert(s.bolts.length<=400);
 }
 if(kind==='umbra')assert(['harvest','mill','lattice'].every(v=>seen.has(v)));
 if(kind==='eclipse'){assert(seen.has('maw'));assert.equal(seen.has('court'),stage===1)}
}
console.log('Crown OK')
