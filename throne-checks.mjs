import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {siege,invasion,throneStep,bossStages} from './frontier.js';
import {hostile} from './combat.js';
import {launch,stepRoom} from './rooms.mjs';
const keys=new Set(),tick=b=>b.tick(1/30,keys);
for(const count of [1,4]){
 const r={players:Array.from({length:count},(_,i)=>({name:'p'+i,keys:new Set(),role:'hero',clears:i?4:3}))};
 if(count===4)launch(r);else r.game=new Battle(null,{clears:3,expedition:true});
 let b=r.game,s=b.state;b.map.fill(0);
 if(count===1)assert(!b.build('core',9,15));
 const fort=s.bases.find(v=>v.id===-2);
 s.hero.x=fort.x-96;s.hero.y=fort.y;siege(b);assert(!fort.boss);
 if(count===4){s.wave=40;invasion(b);assert(s.march&&!fort.boss&&s.bases.includes(fort));}
 b.damage(s.hero,fort,1e7,true,'impact');tick(b);
 assert.equal(s.status,'playing');assert(!s.portal);assert.equal(s.throne.step,'seal');
 assert(!s.enemies.some(v=>v.part));
 const a=s.throne;s.friends.push({x:a.x,y:a.y,hp:10});throneStep(b);assert.equal(a.step,'seal');s.friends.pop();
 const hero=count===1?s.hero:s.others[2];hero.x=a.x;hero.y=a.y;
 if(count===4)stepRoom(r);else tick(b);
 assert.equal(a.step,'rising');
 if(count===1){b=new Battle(JSON.parse(JSON.stringify(s)));s=b.state;}
 for(let i=0;i<77;i++)count===1?tick(b):stepRoom(r);
 const parts=s.enemies.filter(v=>v.part);assert.equal(parts.length,3);
 const [head,left,right]=parts;
 assert.equal(head.maxHp,Math.round(23500*1.81*1.15*(count===1?1:4.5))*(count===1?1:2));
 const cast=(v,n)=>{
   const moves=new Set();
   for(let i=0;i<n;i++){
     v.cool=0;hostile(b,v,s.hero,0);moves.add(v.wind.cast);
     hostile(b,v,s.hero,2);s.bolts.length=0;
     if(v.sweep>0){assert.equal(v.sweep,3);hostile(b,v,null,3);assert(v.sweep<=0);}
   }
   assert.equal(moves.size,n);
 };
 cast(head,7);cast(left,4);cast(right,4);
 b.damage(s.hero,head,1e6,true,'impact');bossStages(b);
 assert.equal(head.hp,head.maxHp/2);assert.equal(head.stage,1);
 b.damage(s.hero,left,1e6,true,'impact');bossStages(b);assert.equal(head.stage,1);assert(right.hp>0);
 b.damage(s.hero,right,1e6,true,'impact');bossStages(b);assert.equal(head.stage,2);
 cast(head,10);
 s.wave=12;b.damage(s.hero,head,1e6,true,'impact');b.random=()=>.25;tick(b);
 assert(s.portal);b.chooseGate(true);assert.equal(s.dark,0);assert.equal(s.throne,null);
}
console.log('Throne: solo, resume, 4-player trigger, wave 40, hand locks, attack rotations, Darkroom passed');
