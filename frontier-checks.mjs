import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {invasion,weather,siege} from './frontier.js';
import {launch} from './rooms.mjs';
import {classes,modules} from './data.js';
const tick=b=>b.tick(1/30,new Set());
function game(level=0){
 const b=new Battle(null,{clears:level});
 b.map.fill(0);assert(!b.build('core',9,15));return b;
}
for(const level of [0,1,2,4]){
 const b=game(level),s=b.state;
 s.wave=7;siege(b);assert(s.enemies.some(u=>u.boss));s.enemies=[];
 s.wave=30;siege(b);
 assert.equal(s.enemies[0].boss,['abyss','dawn','heart','heart'][Math.min(3,level)]);
 s.enemies=[];const c=s.bases.find(t=>t.id===-2);
 s.hero.x=c.x-75;s.hero.y=c.y;siege(b);assert.equal(c.boss,level===4?'riders':level>=2?'eclipse':'flux');
 const {hp,power}=c;
 s.wave=40;invasion(b);assert(s.march&&c.hp===hp*2&&c.power===power*2);assert(s.enemies.includes(c));
 s.hero.x=304;s.hero.y=528;
 const x=c.x;for(let i=0;i<150;i++)tick(b);
 assert(c.x<x&&s.status==='playing');for(const rider of s.enemies)if(rider.master===c.id)rider.hp=0;
 c.hp=0;tick(b);assert.equal(s.status,'won');
}
for(let test=0;test<12;test++)for(let n=2;n<=4;n++){
 const r={players:Array.from({length:n},(_,index)=>({index,name:'P'+index,role:'hero',keys:new Set(),clears:index===1?1:5}))};
 launch(r);const s=r.game.state;
 assert.equal(s.rules.clears,1);assert.equal(s.cols,96);assert.equal(s.bases.length,6+2*(n-1));
 assert.equal(new Set(s.bases.map(t=>t.x+','+t.y)).size,s.bases.length);
}
const b=game(),s=b.state;
b.build('wall',11,16);s.time=100;s.nextSky=100;b.random=()=>.4;weather(b,1/30);assert.equal(s.sky,'지진');
s.time=103;weather(b,1/30);s.time=106;weather(b,1/30);assert.equal(s.buildings[1].hp,0);assert(s.buildings[0].hp>0);
s.nextSky=106;b.random=()=>0;weather(b,1/30);s.time=109;weather(b,1/30);s.time=111;weather(b,1/30);assert(s.hero.hp<100);
for(let i=0;i<8;i++){
 const before=[s.hero.maxHp,b.stats().rate,b.stats().range,b.stats().speed][i%4];
 let rolls=[0,(i+.5)/14,.99];b.random=()=>rolls.shift();s.pocket.push('알약');b.use();
 const after=[s.hero.maxHp,b.stats().rate,b.stats().range,b.stats().speed][i%4];assert(i<4?after>before:after<before);
}
assert.equal(Object.keys(classes).length,13);assert.equal(Object.keys(modules).length,183);
console.log('Boss stages, invasion, movement, victory, weather, pills and minimum mutation passed');
