import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {monarchs,crownBoss} from './frontier.js';
import {hostile,enemyFire} from './combat.js';
const ids=['raider','heavy','runner','caster','sniperBot','gyro','boneBlade','boneThrow','siegebot','medusa','stalker','forker','echoBot','cleaner','rotRush','rotSpit'];
const b=new Battle(null,{lab:true}),s=b.state;b.map.fill(0);s.bases=[];b.grid();s.rules.practice=true;
const known=Object.fromEntries(Object.keys(monarchs).map(id=>['@'+id,true]));
const tick=()=>b.tick(1/30,new Set());
for(const l of ids)for(const r of ids){
 assert(b.startArena(l,r,1));
 const hp=s.hero.hp;
 for(let i=0;i<3600&&!s.arena.result;i++)tick();
 assert(s.arena.result,l+' vs '+r);assert.equal(s.hero.hp,hp);
}
for(const name of Object.keys(monarchs)){
 assert(b.startArena(name,'eclipse',1,known));
 const u=s.enemies[0];
 let wind=false;
 for(let i=0;i<5400&&!s.arena.result;i++){
   tick();wind||=!!u.wind;
   assert(s.enemies.every(t=>[0,1].includes(t.arenaTeam)));
   assert(s.bolts.every(p=>[0,1].includes(p.arenaTeam)));
 }
 assert(wind,'no attack pattern for '+name);assert(s.arena.result,name);
}
// Both sides are real emperor bosses, not left/right hands.
assert(b.startArena('eclipse','eclipse',1,known));
const [left,right]=s.enemies;
left.x=300;right.x=600;left.y=right.y=300;
left.cool=right.cool=0;left.cycle=right.cycle=0;
hostile(b,left,right,.01);hostile(b,right,left,.01);
assert.equal(left.wind.cast,'maw');assert.equal(right.wind.cast,'maw');
assert.equal(left.side,undefined);assert.equal(right.side,undefined);
hostile(b,left,right,2);
assert(right.hp<right.maxHp);assert.equal(left.hp,left.maxHp);
assert.equal(left.sweep,3);
assert(s.hero.hp>0);
// The split's children retain the allegiance of the parent projectile.
s.bolts=[{arenaTeam:0,x:400,y:300,dx:1,dy:0,speed:20,left:50,power:10,split:0,children:4}];
enemyFire(b,1/30);assert(s.bolts.length===4&&s.bolts.every(p=>p.arenaTeam===0));
// Phase transition: the rider's three summoned knights are allies.
assert(b.startArena('riders','flux',1,known));
tick();
assert(s.enemies.filter(u=>u.master===s.enemies[0].id).length===3);
assert(s.enemies.filter(u=>u.master===s.enemies[0].id).every(u=>u.arenaTeam===0));
// Spectator movement uses the standard movement path without joining combat.
assert(b.startArena('gyro','heavy',1));
const h=s.hero,x=h.x,y=h.y,hp=h.hp;
for(let i=0;i<15;i++)b.tick(1/30,new Set(['d','arrowright']));
assert(h.x>x+20);assert.equal(h.y,y);assert.equal(h.hp,hp);
assert.equal(b.shots.length,0);assert.equal(h.moving,true);
tick();assert.equal(h.moving,false);
for(let i=0;i<3600&&!s.arena.result;i++)tick();
assert(s.arena.result);assert.equal(h.hp,hp);
const before=h.y;b.tick(1/30,new Set(['w']));assert(h.y<before);
assert.equal(b.shots.length,0);
console.log('Arena: 256 normal matchups, all bosses, team isolation, phase summons and beam patterns, and spectator movement passed');
