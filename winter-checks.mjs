import assert from 'node:assert/strict';
import {winterKit,winterAction,winterOpen,koreaDay} from './wing.js';
import {Battle} from './sim.js';
import {siege} from './frontier.js';
import {launch} from './rooms.mjs';
const date=Date.parse('2026-12-22T00:00:00+09:00'),p={cores:0};
assert.equal(koreaDay(date)-koreaDay(date-1),1);
for(let i=0;i<8;i++){
 const now=date+(i+(i>1?1:0))*86400000;
 assert.equal(winterAction(p,'claim',now).reward,i===6?150:50);
 assert(winterAction(p,'claim',now+86399999).error);
}
assert.equal(p.cores,500);assert.equal(p.stamps,1);
assert(!winterOpen(date-1));assert(winterOpen(date));assert(!winterOpen(date+10*86400000));
assert(winterAction(p,'ten',date).error);
p.cores=3000;
assert.equal(winterAction(p,'ten',date,()=>.999).lot.length,10);assert.equal(p.cores,900);assert.deepEqual(p.winterOwned,[21]);
assert.equal(winterKit.length,22);
const b=new Battle(),s=b.state,base=b.stats();
for(const g of winterKit){
 s.hero.winter=g.id;
 const stats=b.stats();
 assert(Object.keys(g.mods).length);
 for(const k in g.mods)assert(stats[k]>base[k]&&stats[k]<=base[k]*1.16);
}
b.map.fill(0);s.drops=[];s.ore=s.wood=s.metal=5000;
assert(!b.build('core',9,15));
for(let x=10;x<14;x++)assert(!b.build('wall',x,16));
const walls=s.buildings.slice(1),rows=walls.map(u=>[u.id,u.level]),q=b.wallQuote(new Set(rows.map(v=>v[0])));
s.wood=0;b.improveWalls(rows);assert(walls.every(u=>u.level===1));
s.wood=100;const before=s.ore;b.improveWalls(rows);b.improveWalls(rows);
assert.equal(before-s.ore,q.price.cost);assert.equal(s.wood,100-q.price.wood);assert(walls.every(u=>u.level===2));
b.improveWalls(walls.map(u=>[u.id,2]));assert(walls.every(u=>u.level===3));
assert.equal(b.wallQuote(new Set(rows.map(v=>v[0]))).walls.length,0);
for(const beginner of [false,true]){
 const t=new Battle(null,{beginner}),c=t.state.bases.find(u=>u.id===-2);
 c.hp--;siege(t);assert.equal(c.maxHp,beginner?16450:23500);
 c.hp=c.maxHp*.75;t.bossRecovery(c,1);assert.equal(c.regen,.0005);t.state.time=8;t.bossRecovery(c,1);assert.equal(c.regen,.0125);
}
const r={players:[0,17].map((winter,i)=>({index:i,role:'hero',name:'p'+i,keys:new Set(),winter}))};launch(r);
assert.equal(r.game.state.hero.winter,0);assert.equal(r.game.state.others[0].winter,17);
console.log('winter ok');
