import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {index,modules} from './data.js';
import {siege} from './frontier.js';
const b=new Battle(),s=b.state,h=s.hero;
b.map.fill(0);s.drops=[];s.ore=s.metal=s.wood=5000;
assert(!b.build('core',9,15));
const boss=s.bases.find(v=>v.id===-2),post=s.bases[0];
// Keep unrelated outpost exclusion zones outside the boundary under test.
s.bases.filter(v=>v!==boss).forEach((u,i)=>{u.x=144;u.y=144+i*96});b.grid();
const x=boss.x>>5,y=boss.y>>5;
h.x=boss.x-560;h.y=boss.y;b.reveal();
for(const type of ['rail','turret','tesla','icegun','mortar']){
 assert(b.build(type,x-12,y));
 assert(b.restricted(type,x-20,y));assert(!b.canBuild(type,x-21,y));
 assert(b.restricted(type,(post.x>>5)-9,post.y>>5));
}
assert(b.restricted('wall',x-3,y));assert(!b.restricted('wall',x-11,y));
h.x=boss.x-230;siege(b);assert(boss.boss);assert(!b.byCell.has(index(x,y)));
h.x-=60;
for(let i=0;i<60;i++)b.tick(1/30,new Set());
assert(boss.x<boss.home.x-30);assert(b.restricted('rail',x+12,y));
const g=new Battle(),v=g.state;g.map.fill(0);v.drops=[];v.ore=1100;v.items.thrift=4;
assert(!g.build('core',9,15));v.ore=1000;
for(const [i,t] of [[10,2],[11,3],[12,1],[13,4]])g.map[index(i,16)]=t;
g.map[index(10,17)]=4;
assert(g.build('clearLand',12,16));assert.equal(v.ore,1000);
assert(!g.build('clearLand',11,16));assert.equal(v.ore,500);
assert.deepEqual([10,11,12,13].map(i=>g.map[index(i,16)]),[0,0,1,4]);
assert.equal(v.land[index(10,17)],4);assert.equal(v.landRev,1);
assert.equal(new Battle(JSON.parse(JSON.stringify(v))).map[index(10,16)],0);
const a={hp:55,maxHp:65,x:315,y:529,type:'doctor'},c={...a,hp:65};
v.friends=[a,c];v.hero.hp=30;
g.doctor(a,null,.03);assert.equal(a.hp,60);assert.equal(v.hero.hp,30);
g.doctor(c,null,.03);assert.equal(v.hero.recovery,2);
const other={...c,charges:6,nextHeal:0};g.doctor(other,null,.03);assert.equal(other.charges,6);
for(let i=1;i<=12;i++){v.time=i*4;g.doctor(c,null,.03);}
assert.equal(c.charges,0);assert.equal(v.hero.hp,40);
g.doctor(c,v.buildings[0],12);assert.equal(v.hero.recovery,4);
const rail={x:0,y:0,type:'rail',damage:0,cool:0,level:1,hp:100};
const targets=[1,2,3,4].map(id=>({id,x:id*30,y:0,hp:100,maxHp:100}));
g.tower(rail,targets);assert.deepEqual(targets.map(t=>t.hp),[53,78.85,78.85,100]);assert.equal(rail.cool,2.6);
let seed=123;g.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const tiers={A:0,B:0,C:0,D:0};
let skipped=0;for(v.wave=1;v.wave<=3000;v.wave++){g.waveItem();if(v.hero.pendingFocus){skipped++;tiers.B++;g.decideCurse(v.hero.pendingFocus,false);}}
assert.equal(v.rewards.length+skipped,1000);
for(const r of v.rewards)tiers[modules[r.id].tier]++;
assert(tiers.D>tiers.A+tiers.B);
console.log('Zones, pursuit, clearing, healing locks, rail and rewards passed',tiers);
boss.hp-=5000;
const damaged=boss.hp;
h.x=304;h.y=528;
for(let i=0;i<210;i++)b.tick(1/30,new Set());
assert(Math.hypot(boss.x-boss.home.x,boss.y-boss.home.y)<16);
assert(boss.hp>damaged&&boss.returning);
const healed=boss.hp;b.damage(rail,boss,5000,true,'impact');assert(Math.abs(boss.hp-healed+500*(1-b.shield()))<1e-6);
for(const type of ['rail','turret','icegun','mortar','tesla']){
 const mid={...boss,id:989,hp:1000,maxHp:1000};
 b.damage({...rail,type},mid,100,true,'impact');assert.equal(mid.hp,990);
 b.damage(h,mid,100,true,'impact');assert.equal(mid.hp,890);
}
assert(b.restricted('turret',x-14,y));assert(b.restricted('wall',x-10,y));
s.wave=35;siege(b);
assert(s.enemies.some(u=>u.boss==='sentinel'&&u.wave===35));
console.log('Boss retreat, regeneration, tower resistance and wave 35 passed');

// Opening aid changes wave budgets and incoming wall damage only.
for(const players of [1,2,3,4]){
 const game=new Battle(null,{players,coop:players>1,wide:players>1}),run=game.state;
 run.others=Array.from({length:players-1},()=>({...run.hero}));
 for(const wave of [4,7,8,9,10,11,15,19,20,21,30,39,40]){
   run.wave=wave-1;run.next=0;run.unresolved=[];run.pending=[];run.enemies=[];
   game.rush();
   const original=run.bases.reduce((sum,base)=>sum+Math.round((base.id<=-4?.52:1)*(1+.55*(players-1))*Math.min(players>1?24:40,3+wave*2+(base.id===-2?2:0)+(wave%4===0?6:0))),0);
   if(wave===20&&players===1)assert.equal(run.lastCount,122);
   else if(wave>=20)assert.equal(run.lastCount,original);
   else assert(run.lastCount<original);
   if(wave===9)assert.equal(run.lastCount,[0,70,119,192,281][players]);
   delete run.items.bark;delete run.items.plating;
   for(const type of ['wall','core']){
     const target={type,level:1,x:100,y:50,hp:190};
     game.damage(run.hero,target,100,false,'red');
     assert.equal(Math.round(target.hp),90+(type==='wall'?3*Math.max(0,Math.min(10,20-wave)):0));
   }
 }
}
{
 const trial=new Battle(null,{trial:true}),wall={type:'wall',level:1,x:10,y:10,hp:190};
 trial.state.wave=8;trial.state.next=0;trial.rush();
 assert.equal(trial.state.lastCount,33);
 trial.damage(trial.state.hero,wall,100,false,'red');assert.equal(wall.hp,90);
}
