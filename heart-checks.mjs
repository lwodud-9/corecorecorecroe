import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {hostile,enemyFire} from './combat.js';
import {launch} from './rooms.mjs';
const b=new Battle(),s=b.state,h=s.hero;
b.map.fill(0);
s.wave=49;
const hit=()=>b.damage(s.bases[0],h,9999,false,'impact');
hit();hit();assert.equal(h.hp,90);
s.time=1.19;hit();assert.equal(h.hp,90);
s.time=1.2;s.wave=50;hit();assert.equal(h.hp,70);
s.time=3;s.wave=100;h.machine=10;hit();assert.equal(h.hp,60);assert.equal(h.machine,0);
b.healHero(h,9);assert.equal(h.hp,60);b.healHero(h,1);assert.equal(h.hp,70);
s.wave=0;s.ore=999;
assert(!b.build('core',9,15));assert(!b.build('clinic',10,16));
assert.match(b.build('clinic',11,16),/한 채/);
b.tick(1/30,new Set());assert.equal(h.hp,90);b.tick(1/30,new Set());assert.equal(h.hp,90);
const r={players:Array.from({length:4},(_,index)=>({index,name:'P'+index,role:'hero',keys:new Set(),clears:0}))};
launch(r);
const g=r.game,v=g.state;
let last=0;
for(let i=0;i<12;i++){
 const n=v.nextHeart;
 assert(n-last>=5&&n-last<=10);last=n;
 v.wave=n-1;v.next=v.time;v.unresolved=[];g.rush();
 for(const p of r.players)assert.equal(p.hero.machine,(i+1)*20);
}
const restored=new Battle(JSON.parse(JSON.stringify(v)));
assert.equal(restored.state.nextHeart,v.nextHeart);assert.equal(restored.state.hero.machine,240);
g.hurtHero(v.others[0]);assert.equal(v.hero.machine,240);assert.equal(v.others[0].machine,220);
for(const [type,n] of [['forker',2],['gyro',8],['echoBot',3]]){
 const game=new Battle(),t=game.state;
 game.map.fill(0);game.spawn(t.bases[0],'enemies',type);
 const u=t.enemies.at(-1);
 hostile(game,u,t.hero,.03);assert(u.wind);assert.equal(t.bolts.length,0);
 hostile(game,u,t.hero,1);assert.equal(t.bolts.length,n);
 const x=t.bolts.at(-1).x,dx=t.bolts[0].dx;
 enemyFire(game,1/30);
 if(type==='echoBot')assert.equal(t.bolts.at(-1).x,x);else assert.notEqual(t.bolts[0].dx,dx);
}
console.log('Heart damage, invulnerability, recovery, unique clinic, 4-player grants, saves, three enemy patterns passed');
