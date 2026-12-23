import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {launch,stepRoom} from './rooms.mjs';
const keys=new Set();
for(const players of [1,2,4]){
 for(const wave of [19,20,21]){
   const b=new Battle(null,{coop:players>1,players}),s=b.state;
   s.others=Array.from({length:players-1},()=>({...s.hero}));
   s.bases=s.bases.filter(v=>v.id===-2);
   s.wave=wave-1;s.next=0;b.rush();
   const count=players>1?Math.round(24*(1+.55*(players-1))*(wave===19?.97:1)):wave===20?30:wave===19?Math.round(40*.98):40;
   assert.equal(s.lastCount,count);
   const second=s.pending.find(p=>p.i===1);
   assert(Math.abs(second.at-(wave===20&&players===1?.54:.45))<.001);
 }
}
for(const n of [1,4]){
 const r={players:Array.from({length:n},(_,i)=>({name:'p'+i,keys:new Set(),role:'hero',clears:3}))};
 if(n>1)launch(r);else r.game=new Battle(null,{clears:3,expedition:true});
 let b=r.game,s=b.state;b.map.fill(0);s.drops=[];b.grid();
 if(n===1)assert.equal(b.build('core',9,15),'');
 s.ore=s.wood=s.metal=2000;
 let spot=b.planSpot('barracks');assert(!b.build('barracks',spot.x,spot.y));
 let hall=s.buildings.find(v=>v.type==='barracks');assert(b.queue(hall));
 const tick=()=>n===1?b.tick(1/30,keys):stepRoom(r);
 s.bases.find(v=>v.id===-2).hp=0;tick();
 for(let i=0;i<300;i++)assert(b.spawn(hall,'friends',i%2?'soldier':'ranger',i));
 s.friends[0].order={x:220,y:221,move:true};s.friends[0].hp=5;
 const army=JSON.stringify(s.friends),base=JSON.stringify(s.buildings),a=s.throne;
 const h=n===1?s.hero:s.others[2];h.x=a.x;h.y=a.y;tick();
 assert.equal(s.throne.troops,300);assert.equal(s.buildings.length,1);
 assert.equal(new Set(s.friends.map(v=>v.x+','+v.y)).size,300);
 assert(s.friends.every(v=>b.fits(v.x,v.y,false)));
 assert([s.hero,...(s.others||[])].every(v=>Math.hypot(v.x-a.x,v.y-a.y)<60));
 if(n===1){b=new Battle(JSON.parse(JSON.stringify(s)));s=b.state;}
 s.friends[0].hp=0;tick();assert.equal(s.friends.length,299);
 for(let i=0;i<115;i++)tick();
 assert(s.enemies.filter(v=>v.side).length<2||s.enemies.some(v=>v.side&&v.hp<v.maxHp));
 assert.equal(JSON.stringify(s.reserve.friends),army);
 s.portal=true;b.chooseGate(true);
 assert.equal(JSON.stringify(s.friends),army);
 assert.equal(JSON.stringify(s.buildings),base);
 assert.equal(s.reserve,undefined);assert.equal(s.dark,0);
 tick();assert(s.buildings.some(v=>v.type==='barracks'&&v.queue.length===1));
}
console.log('Solo wave 20, adjacent waves, co-op, 300-unit muster, save and Dark Room restoration OK');
