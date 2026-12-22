import {Battle} from './sim.js';
import {curses} from './data.js';
import {siege,bossStages,bossKind} from './frontier.js';
import {volley,hostile,enemyFire} from './combat.js';
import {launch,ballot} from './rooms.mjs';
import assert from 'node:assert/strict';
const tick=b=>b.tick(1/30,new Set());
function init(clears=0){
 const b=new Battle(null,{clears,expedition:true});
 b.map.fill(0);assert(!b.build('core',9,15));return b;
}
for(const clears of [0,1,2,3,4,5,9]){
 const b=init(clears),s=b.state,f=s.bases.find(v=>v.id===-2);
 s.hero.x=f.x-100;s.hero.y=f.y;siege(b);
 if(clears===3){assert(!f.boss);continue;} // Full seal progression in throne-checks.
 bossStages(b);
 assert.equal(f.boss,['flux','flux','eclipse','eclipse','riders','umbra'][Math.min(clears,5)]);
 assert.equal(f.stage,1);
 b.damage(s.hero,f,1e8,true,'impact');assert.equal(f.hp,f.maxHp/2);bossStages(b);
 if(clears===4){
   assert.equal(f.stage,1);assert.equal(s.enemies.filter(u=>u.master===f.id).length,3);
   for(const u of s.enemies)u.hp=0;
   bossStages(b);
 }
 assert.equal(f.stage,2);
 f.cool=0;hostile(b,f,s.hero,.03);assert(f.wind);
 hostile(b,f,s.hero,3);
 if(clears===4){assert(s.enemies.length>=12);assert(s.bolts.length>=60);}
 if(clears>=5)assert.equal(b.effects.filter(e=>e.kind==='beam').length,4);
}
for(const roll of [.59999,.6]){
 const b=init(3),s=b.state;s.bases=[];b.random=()=>roll;tick(b);
 assert.equal(!!s.portal,roll<.6);
 if(s.portal)b.chooseGate(false);assert.equal(s.status,'won');
}
for(const clears of [0,2,3,4,5]){
 const b=init(clears),s=b.state;s.bases=[];b.random=()=>.2;tick(b);b.chooseGate(true);
 for(let wave=1;wave<=10;wave++){
   s.next=0;tick(b);
   assert.equal(s.dark,wave);assert.equal(s.status,'playing');
   const f=s.enemies.find(u=>u.boss);
   assert(f);assert(s.enemies.length>10);
   if(wave>=7){
     assert.equal(f.boss,['flux','eclipse','umbra','omega'][wave-7]);
     b.damage(s.hero,f,1e7,true,'impact');tick(b);assert.equal(f.stage,2);
     f.cool=0;f.wind=null;hostile(b,f,s.hero,.03);assert(f.wind);
   }
   for(const e of s.enemies)e.hp=0;
   tick(b);
 }
 assert(s.trueEnd);assert.equal(s.status,'won');
}
for(const id of Object.keys(curses)){
 const b=init(),s=b.state;s.hero.curse=id;
 b.decideCurse(id,false);assert(!s.items[id]);
 s.hero.curse=id;b.decideCurse(id,true);b.decideCurse(id,true);assert.equal(s.items[id],1);
 s.hero.aim=0;for(let j=0;j<6;j++)volley(b);
 assert(b.shots.length&&b.shots.every(v=>Number.isFinite(v.power)));
}
for(const [kind,expected] of [['','runner'],['wall','siegebot'],['turret','sniperBot'],['army','gyro']]){
 const b=init(),s=b.state;s.rules.superHard=true;if(kind==='army')b.spawn(s.hero,'friends','guard');else if(kind)s.buildings.push({type:kind,x:300,y:490,level:1});
 s.next=0;b.rush();assert.equal(s.counter.type,expected);assert(s.pending.some(o=>o.type===expected));
}
for(const roll of [.00499,.005]){
 const b=init(),s=b.state;b.random=()=>roll;s.time=1;
 s.bolts.push({x:s.hero.x,y:s.hero.y,dx:1,dy:0,speed:10,left:100,power:10});enemyFire(b,1/30);assert.equal(!!s.hero.scare,roll<.005);
}
const room={players:[0,1,2,3].map(index=>({index,role:'hero',name:'test'+index,keys:new Set()}))};
launch(room);const b=room.game,s=b.state;
s.wave=40;s.march=true;s.portal=true;assert(!ballot(room));b.chooseGate(true);
ballot(room,room.players[0],{wave:101});assert(!s.vote.locked);ballot(room,room.players[1],{wave:101});assert(s.vote.locked);
s.next=0;tick(b);assert.equal(s.dark,1);
s.buildings[0].hp=0;tick(b);assert(s.darkLost&&!s.trueEnd&&s.status==='won');
console.log('Boss phases, rift, all 10 waves, curses, AI, hit threshold, party ballot & fallback pass');
