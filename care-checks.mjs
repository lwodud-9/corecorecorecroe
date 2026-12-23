import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {launch,stepRoom} from './rooms.mjs';
import {crownBoss,bossStages} from './frontier.js';
import {winterAction,wearGear,outfit} from './wing.js';
const p={cores:10000,winterOwned:[0,3],winter:0};
const op=(o,t=0)=>winterAction(p,o,t);
assert(op({action:'dual'}).opened);assert.equal(p.cores,0);assert(op({action:'dual'}).error);
wearGear(p,0,false,true);assert.equal(p.winter2,null);
wearGear(p,3,false,true);assert.equal(outfit(p).winter2,3);
const solo=new Battle(null,{winter:0,...outfit(p)});assert.equal(solo.stats().damage,23*1.04);assert.equal(solo.stats().range,210*1.07);
assert(op({action:'care'}).started);
for(let n=0;n<10;n++){
 const {start,needs,spots}=p.care;
 for(let step=0;step<4;step++){
   const o={action:'care',start,step,spot:spots[step],choice:needs[step]??3},t=start+step*20000;
   if(step>0&&step<3){assert.notEqual(needs[step],needs[step-1]);assert.notEqual(spots[step],spots[step-1]);}
   if(step<3)assert(op({...o,spot:-1},t).error);
   assert(op(o,t-1).error);assert(!op(o,t).error);assert(op(o,t).error);
 }
}
assert.equal(p.cores,300);assert.equal(p.growth,10);
for(const mode of ['ultra','superHard']){
 const b=new Battle(null,{clears:3,[mode]:true}),s=b.state,u={type:'heavy',id:999,x:800,y:500};
 crownBoss(s,u,true,'flux');s.enemies.push(u);
 const hit=()=>b.damage(s.hero,u,1e8,true,'impact');
 hit();assert.equal(u.hp,u.maxHp/2);bossStages(b);hit();assert(Math.abs(u.hp-u.maxHp*.1)<1e-6);bossStages(b);
 assert.equal(u.wind.type,'vanish');const before=u.hp;hit();assert.equal(u.hp,before);
}
const r={players:[0,1].map(index=>({index,name:'t'+index,role:'hero',keys:new Set(),winter:index?3:0,winter2:index?0:3}))};
launch(r);const b=r.game,s=b.state;
assert.deepEqual([s.hero.winter2,s.others[0].winter2],[3,0]);
const bases=s.bases.filter(t=>t.type==='outpost');assert(bases.length>=2);
bases[0].hp=bases[1].hp=0;for(let i=0;i<105;i++)stepRoom(r);
assert.equal(s.wave,2);assert.equal(s.retaliation,0);
const a=new Battle(),v=a.state;a.map.fill(0);v.drops=[];a.grid();assert(!a.build('core',9,15));
v.ore=v.wood=v.metal=99999;assert(!a.build('barracks',11,15));
const barracks=v.buildings.find(t=>t.type==='barracks');
while(v.friends.length<299)assert(a.spawn(barracks,'friends','soldier'));
v.items.twin=10;assert(a.queue(barracks));const ore=v.ore;assert(!a.queue(barracks));assert.equal(v.ore,ore);
barracks.queue[0].left=0;a.tick(1/30,new Set());assert.equal(v.friends.length,300);assert(!a.spawn(barracks,'friends','soldier'));
v.friends.pop();assert(a.queue(barracks));
console.log('care, gear, retaliation, 300 cap & damage gates OK')
