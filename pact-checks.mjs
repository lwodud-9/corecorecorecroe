import assert from 'node:assert/strict';
import {pacts,curses,modules} from './data.js';
import {Battle} from './sim.js';
import {volley,advance} from './combat.js';
assert.equal(pacts.length,30);
assert.equal(Object.keys(curses).length,38);
assert.equal(new Set(Object.values(curses).map(v=>v.icon)).size,38);
function setup(){
 const b=new Battle(),s=b.state,h=s.hero;
 b.map.fill(0);s.bases=[];h.aim=0;
 b.spawn(h,'enemies','heavy');
 Object.assign(s.enemies[0],{x:h.x+72,y:h.y,hp:1e6,maxHp:1e6});
 return b;
}
for(const [id,tier,name,effect,icon,mods] of pacts){
 assert(!modules[id]&&/^[0-9a-f]{14}$/.test(icon)&&curses[id].desc.includes(' · '),id);
 const b=setup(),s=b.state,h=s.hero,base=b.stats();
 s.wave=5;b.random=()=>(Object.keys(curses).indexOf(id)+.5)/38;b.waveItem();assert.equal(h.curse,id);
 b.decideCurse(id,false);assert.deepEqual(b.stats(),base);
 b.offerCurse();b.decideCurse(id,true);
 const st=b.stats();
 for(const k in mods)assert.equal(st[k],base[k]*mods[k],id);
 if(id==='blackHeart'){h.hp=50;assert.equal(b.stats().damage,base.damage*3);}
 else if(effect){
   h.moving=id==='wolfHour'||id==='coldWake';
   for(let i=0;i<13;i++)volley(b);
   assert(b.shots.length>13||b.effects.some(v=>v.kind==='beam'),id);
   for(let j=0;j<100;j++)advance(b,1/30);
   assert(Number.isFinite(s.enemies[0].hp),id);
 }
}
const b=setup();
for(const [id] of pacts)b.state.items[id]=1;
for(let j=0;j<120;j++){
 b.state.hero.moving=j%2===0;volley(b);advance(b,1/30);
 assert(b.shots.length<=320&&b.shots.every(x=>Number.isFinite(x.x+x.y+x.power)));
}
console.log('30 pact offers, stats, fire and stress passed');
