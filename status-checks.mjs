import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {inflict,slowFactor,volley,advance} from './combat.js';
import {combos} from './data.js';
function setup(items,extra={}){
 const b=new Battle(),s=b.state,h=s.hero;
 b.map.fill(0);h.aim=0;s.items=items;s.bases=[];
 b.spawn(h,'enemies','heavy');
 const t=Object.assign(s.enemies[0],{x:h.x+28,y:h.y,hp:5000,maxHp:5000},extra);
 return {b,s,h,t};
}
const tick=b=>b.tick(1/30,new Set());
function projectile(b,opts={}){
 const h=b.state.hero;
 b.shots.push({x:h.x,y:h.y,dx:1,dy:0,r:4,left:200,power:100,bounce:0,travel:0,hits:[],...opts});
 advance(b,.05);
}
for(const [kind,slow] of [[{},.6],[{boss:'ram',wave:7},.8],[{boss:'heart',wave:50},.9],[{boss:'flux',id:-2,zone:'붉은샛'},.9],[{boss:'eclipse',wave:100,march:true},.9]]){
 const {b,h,t}=setup({gravity:1},kind);
 projectile(b,{freeze:true});
 assert.equal(t.hp,kind.boss?4850:4900);
 assert.equal(slowFactor(t),slow);
 assert.equal(!!t.root,!kind.boss);assert.equal(!!t.freeze,!kind.boss);
 for(const k of ['stun','fear','charm']){inflict(t,k,2,h);assert.equal(!!t[k],!kind.boss);}
 t.stun=t.root=t.charm=t.freeze=t.fear=1;advance(b,.04);
 if(t.boss)for(const k of ['stun','root','charm','freeze','fear'])assert.equal(t[k],0);
 advance(b,3.2);assert.equal(slowFactor(t),1);
}
for(const boss of [null,'abyss']){
 const {b,h,t}=setup({drum:1,nova:1,hammer:1,quakeShot:1},{boss});
 h.volley=34;volley(b);assert.equal(!!t.fear,!boss);assert.equal(!!t.stun,!boss);
 const w=setup({frost:1,gravity:1,chain:1},{boss});
 w.h.setShots={winter:4};volley(w.b);assert.equal(!!w.t.freeze,!boss);
 assert.equal(w.t.hp,5000-w.b.stats().damage*(boss?1.5:1));
 const c=setup({orbit:1,lure:1},{boss});c.h.volley=4;volley(c.b);advance(c.b,.1);
 assert.equal(!!c.t.charm,!boss);
 if(!boss){
   c.s.enemies.push({...c.t,x:c.t.x+50,id:100,charm:0,hp:5000});tick(c.b);assert(c.s.enemies[1].hp<5000);
 }
 const v=setup({toxin:1,auger:1,blast:1,ember:1},{boss});
 v.s.enemies.push({...v.t,x:v.t.x+30,id:111});
 projectile(v.b);assert(v.t.fracture&&v.t.burn&&v.t.acid&&v.s.enemies[1].acid);
 const hp=v.t.hp;v.b.damage(v.h,v.t,100,true,'impact');assert.equal(v.t.hp,hp-120);
 advance(v.b,.25);assert(v.t.hp<hp-120);
}
const moon=setup({laser:1,satellite:1});volley(moon.b);assert(moon.b.effects.some(e=>e.color==='#49ffbc'));
const fire=setup({ember:1,returner:1});projectile(fire.b,{left:2});assert.equal(fire.b.shots[0].power,150);
const chips=setup({split:1,snowbell:1});projectile(chips.b,{freeze:true});assert.equal(chips.b.shots.filter(p=>p.iceChip).length,2);
const march=setup({},{boss:'flux',march:true,wave:100,chill:3,x:1200,y:528,speed:100});
march.b.build('core',9,15);let speed;
march.b.walk=(_,goal,dt,pace)=>{speed=pace;};tick(march.b);assert.equal(speed,90);
assert.equal(combos.length,81);
console.log('Control immunity, legacy saves, freeze conversion, 100th march speed and 8 synergies passed');
for(const [key,partner,n] of [['coalMoon','frost',3],['sinkBell','ember',6]]){
 const {b,h,t}=setup({[key]:1,[partner]:1});
 h.volley=n-1;volley(b);
 const shot=b.shots[0];assert(shot[key==='coalMoon'?'freeze':'ignite']);
 if(key==='sinkBell')assert(Math.abs(shot.power/b.stats().damage-.975)<1e-6);
 b.shots=[shot];advance(b,.05);
 assert(key==='coalMoon'?t.freeze:t.burn&&t.chill);
}
