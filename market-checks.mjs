import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {volley,advance} from './combat.js';
import {loadouts,modules} from './data.js';
const keys=new Set();
function game(items={}){
 const b=new Battle(),s=b.state;b.map.fill(0);s.hero.aim=0;s.items=items;
 assert(!b.build('core',9,15));return b;
}
for(const [mod,n] of [['doubleShot',2],['tripleShot',3],['quadShot',4]]){
 const b=game({[mod]:1,ruby:1,razor:1});volley(b);
 assert.equal(b.shots.filter(x=>x.knife).length,n*3);
 assert.equal(b.effects.filter(x=>x.kind==='beam').length,n);
}
for(const [tag,title,ids] of loadouts){
 const b=game();for(const id of ids)b.takeItem({id,reason:'시험'});
 assert.equal(b.state.rewards.at(-1).formed,title);b.takeItem({id:ids[0]});assert(!b.state.rewards.at(-1).formed);
 for(let n=1;n<=18;n++){
   b.shots=[];b.effects=[];volley(b);
   assert.equal(b.shots.filter(x=>x.nine).length,tag==='nine'&&n%9===0?9:0);
   if(tag==='lotus')assert.equal(b.shots.filter(x=>x.blade).length,n%4?0:8);
   if(tag==='salvo')assert.equal(b.shots.filter(x=>x.impactTime).length,n%3?1:5);
   if(tag==='swarm')assert.equal(b.shots.filter(x=>x.seekFast).length,n%2?0:3);
   if(tag==='winter'&&n%5===0)assert(b.effects.some(e=>e.r===145));
   if(tag==='sun'&&n%6===0)assert(b.effects.filter(e=>e.color==='#ffb546').length===8);
 }
}
const c=game({pilot:1,ruby:1}),h=c.state.hero;
c.spawn(h,'enemies','heavy');const victim=c.state.enemies[0];c.fireHero(new Set(['arrowright']));
assert(h.cursor.ring&&h.cursor.x>h.x&&victim.hp<victim.maxHp);
const bomb=game({mark:1,bombshell:1});bomb.spawn(bomb.state.hero,'enemies','heavy');
bomb.state.hero.cursor={x:bomb.state.enemies[0].x,y:bomb.state.hero.y};
volley(bomb);const t=bomb.state.enemies[0];advance(bomb,.15);assert.equal(t.hp,t.maxHp);advance(bomb,.35);assert(t.hp<t.maxHp);
for(const wave of [7,14,21,28,35,42,49,56,63,70,77,98]){
 const b=game({doubleShot:1,tripleShot:1}),s=b.state;s.wave=wave;s.next=0;s.unresolved=[wave];b.tick(1/30,keys);
 assert(!b.trading());s.enemies=[];b.tick(1/30,keys);
 if(wave>70){assert(!b.trading());assert(!s.market);continue;}
 const top=wave<=21?5000:wave<=42?20000:50000;
 assert(s.market.offers.some(o=>modules[o.id].tier==='A'&&o.cost===top));
 for(const o of s.market.offers)assert.equal(o.cost,top*({A:100,B:60,C:30,D:15})[modules[o.id].tier]/100);
 assert(b.trading());assert.equal(s.market.offers.length,5);assert.equal(new Set(s.market.offers.map(v=>v.id)).size,5);
 assert.equal(s.market.offers[0].id,'quadShot');
 const price=s.market.offers[0].cost;
 s.ore=price-1;b.purchase(wave,0);assert(!s.items.quadShot);
 s.ore=price;b.purchase(wave,0);assert(s.items.quadShot&&s.ore===0);
 const loaded=new Battle(JSON.parse(JSON.stringify(s)));loaded.state.ore=1000;loaded.purchase(wave,0);assert.equal(loaded.state.ore,1000);
 s.time=s.next;b.tick(1/30,keys);assert(!b.trading());
}
console.log('Weapons, 6 sets, steering, airstrike, stock, payment, reload and expiry passed');
