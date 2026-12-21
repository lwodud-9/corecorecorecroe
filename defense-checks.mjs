import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {variant} from './study.js';
import {buildings,index,modules,troops,combos} from './data.js';
function game(){
 const b=new Battle(),s=b.state;
 b.map.fill(0);s.wood=s.ore=s.metal=2000;
 assert.equal(b.build('core',9,15),'');
 return b;
}
const tick=(b,n)=>{for(let i=0;i<n;i++)b.tick(1/30,new Set())};
const b=game(),s=b.state;
assert.equal(s.next,80);assert.equal(new Battle(null,{relaxed:true}).state.next,120);
assert(b.postpone());assert.equal(s.next,110);assert(!b.postpone());
assert.equal(b.income(),.8);
b.build('mine',10,16);assert.equal(b.income(),1.35);
b.map[index(11,16)]=4;b.build('mine',11,16);assert(Math.abs(b.income()-2.45)<1e-6);
const balance=s.ore;
s.drops.push({x:s.hero.x,y:s.hero.y,resource:'ore'});tick(b,1);assert(s.ore>=balance+45);
s.wave=7;s.next=15;s.unresolved=[7];tick(b,1);const boss=s.enemies.find(u=>u.boss);assert(boss);boss.hp=0;tick(b,1);assert(s.next-s.time>=104.99);
assert.equal(variant('D').astar,true);assert.equal(variant('D').adaptive,true);
assert.equal(variant('A').adaptive,false);
for(const id of Object.keys(buildings)){
 if(id==='core'||buildings[id].tool)continue;
 const g=game(),spot=g.planSpot(id);assert(spot,id);
 assert(!g.build(id,spot.x,spot.y));const item=g.state.buildings.at(-1);
 assert(g.upgrade(item));assert(g.upgrade(item));assert(!g.upgrade(item));
 if(buildings[id].gun){
   const foes=[50,75,90].map((d,i)=>({x:item.x+d,y:item.y,id:200+i,hp:300,maxHp:300}));
   g.tower(item,foes);assert(item.damage>0,id);
   if(id!=='turret')assert(foes.every(t=>t.hp<300),id);
   if(id==='icegun')assert(foes[1].chill>0);
 }
}
for(const id of Object.keys(troops)){
 const g=game();g.build('barracks',11,16);
 const barracks=g.state.buildings.at(-1);
 assert(g.queue(barracks,id));
 tick(g,30*troops[id].time+2);
 assert.equal(g.state.friends[0].type,id);
}
const g=game();g.build('workshop',11,16);
g.state.buildings[0].hp=333;tick(g,1);assert.equal(g.state.buildings[0].hp,345);
console.log('pass',Object.keys(modules).length,combos.length,Object.keys(buildings).length,Object.keys(troops).length);

const economy=game(),es=economy.state;
for(const [x,tile,type,rate] of [[10,0,'mine',.55],[11,4,'mine',1.1],[12,0,'mill',.65]]){
 economy.map[index(x,16)]=tile;
 assert(!economy.build(type,x,16));
 const f=es.buildings.at(-1);
 assert.equal(economy.productionRate(f),rate);
 for(const scale of [1.25,1.5]){
   const before=es.ore,cost=economy.upgradePrice(f).cost;
   assert(economy.upgrade(f));assert.equal(before-es.ore,cost);
   assert.equal(economy.productionRate(f),rate*scale);
 }
}
assert(Math.abs(economy.income()-3.275)<1e-6);
assert(Math.abs(economy.income('wood')-1.175)<1e-6);
console.log('Core + one level 3 mine on each terrain + level 3 mill',economy.income(),economy.income('wood'));
