import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {hostile} from './combat.js';
import {crownBoss,monarchs} from './frontier.js';
import {launch,stepRoom,revive} from './rooms.mjs';
function init(opts={}){
 const b=new Battle(null,opts);b.map.fill(0);b.state.drops=[];b.grid();
 assert(!b.build('core',9,15));return b;
}
const tick=b=>b.tick(1/30,new Set());
for(const opts of [{},{superHard:true},{beginner:true},{ultra:true}]){
 const b=init(opts),s=b.state;s.wave=14;s.next=0;
 for(let wave=15;wave<=18;wave++){
   tick(b);assert.equal(s.wave,wave);assert(s.pending.length);
   assert(s.pending.every(o=>o.home&&o.type==='cleaner'&&!o.base));
   assert(!b.postpone());s.time=s.next;
 }
 tick(b);assert.equal(s.wave,18);
}
{
 const b=init(),s=b.state,u=s.buildings[0];u.hp=1;
 assert(b.repair(u));assert(!b.repair(u));s.time=1;assert(b.repair(u));
 Object.assign(s,{ore:1000,wood:500,metal:100});
 const mine={type:'mine',hp:1,maxHp:100,level:1};
 b.damage({type:'cleaner'},mine,6,false,'red');
 assert.deepEqual([s.ore,s.wood,s.metal],[990,495,99]);
 for(const [k,key] of [[11,'pixel'],[12,'babel'],[13,'safe']]){
  b.random=()=>(k+.1)/14;s.pocket=['알약'];b.use();
  assert.equal(key==='safe'?s.hero.safe:s.effectsUntil[key],s.time+(k===13?3:15));
 }
}
{
 const b=init(),s=b.state;
 for(const a of s.bases.filter(v=>v.type==='outpost'))a.hp=0;
 tick(b);s.wave=19;s.next=0;tick(b);assert(s.bases.some(v=>v.rebuilt));
 const orders=s.pending.filter(o=>o.base!==-2);
 assert(orders.length&&orders.every(v=>/^(rot|bone)/.test(v.type)));
 const z=s.enemies.find(v=>v.type==='boneThrow');assert(z);z.type='rotSpit';z.hp=0;tick(b);
 assert.equal(z.type,'remains');s.time=z.riseAt;tick(b);assert.equal(z.type,'rotSpit');
 z.hp=0;tick(b);z.hp=0;tick(b);assert(!s.enemies.includes(z));
}
{
 const b=init(),s=b.state;
 for(const id in monarchs){
   const u={id:88,type:'heavy',x:430,y:440};
   crownBoss(s,u,false,id);u.cool=0;u.cycle=1;
   hostile(b,u,s.hero,.03);assert(u.wind);
   hostile(b,u,s.hero,3);if(id==='abyss'){assert.equal(u.sweep,2);hostile(b,u,s.hero,.1);assert(b.effects.some(v=>v.kind==='beam'&&v.r===17));}
 }
 b.spawn(s.hero,'enemies','heavy');const foe=s.enemies.at(-1);Object.assign(foe,{x:s.hero.x,y:s.hero.y,stun:1});tick(b);assert.equal(s.hero.hp,90);
}
for(const clears of [0,1,2,3,4,5]){
 const s=init({clears}).state;
 assert.equal(new Set(s.rules.hexes).size,clears<2?0:clears<4?1:2);
 assert.deepEqual(new Battle(JSON.parse(JSON.stringify(s))).state.rules.hexes,s.rules.hexes);
}
{
 const r={players:[0,1].map(index=>({index,name:'u'+index,keys:new Set(),role:'hero'}))};
 launch(r);const s=r.game.state;
 s.wave=14;s.next=0;s.vote={wave:15,locked:true};stepRoom(r);
 for(let i=15;i<=18;i++){assert.equal(s.wave,i);s.time=s.next;stepRoom(r)}
 s.dark=1;s.ore=5000;s.hero.hp=0;assert(revive(r,r.players[0],1000));assert.equal(revive(r,r.players[0],5000),'');assert.equal(s.ore,0);
}
console.log('Siege update OK')
for(const ore of [4000,5001]){
 const b=init(),s=b.state;
 s.dark=1;s.ore=ore;s.hero.hp=0;s.items.reviveKit=1;s.next=30;
 tick(b);assert.equal(s.hero.hp>0,ore>5000);assert.equal(Math.floor(s.ore),ore>5000?1:4000);
}
