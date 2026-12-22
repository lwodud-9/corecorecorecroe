import assert from 'node:assert/strict';
import {launch,revive} from './rooms.mjs';
for(let n=2;n<=4;n++){
 const r={players:Array.from({length:n},(_,index)=>({index,name:'test'+index,role:['hero','chemist','warden','builder'][index],keys:new Set(['arrowright'])}))};
 launch(r);
 const b=r.game,s=b.state;
 assert(s.built);assert.equal(s.others.length,n-1);
 s.next=0;b.tick(1/30,new Set());
 assert.equal(s.rewards.length,0);assert.equal(r.players[1].rewards.length,0);
 s.next=0;b.tick(1/30,new Set());
 assert.equal(s.rewards.length,0);assert.equal(r.players[1].rewards.length,0);s.next=0;b.tick(1/30,new Set());
 assert.equal(s.rewards.length,1);assert(r.players[1].shots.length);assert(r.players[1].rewards.length);
 s.items.reviveKit=1;s.hero.hp=0;b.tick(1/30,new Set());
 assert(s.hero.hp>0);assert(!s.items.reviveKit);
 s.hero.hp=0;
 // Isolate the respawn timer from three overlapped waves on a random map.
 s.pending=[];s.enemies=[];s.bolts=[];s.next=1e6;
 r.players[1].hero.safe=s.time+13;
 for(let i=0;i<370;i++)b.tick(1/30,new Set());
 assert.equal(s.hero.hp,0);assert(s.time>12);assert.equal(s.status,'playing');
 for(const [wave,cost] of [[50,1000],[51,5000]]){
   const p=wave===50?r.players[0]:r.players[1];
   s.wave=wave;p.hero.hp=0;s.ore=cost-1;
   assert(revive(r,p,cost));assert.equal(p.hero.hp,0);
   s.ore=cost;
   assert(revive(r,p,cost===1000?5000:1000));assert.equal(s.ore,cost);
   assert.equal(revive(r,p,cost),'');assert.equal(s.ore,0);
   assert.equal(p.hero.hp,p.hero.maxHp);assert.equal(p.hero.safe,s.time+4);
   assert(b.passable(p.hero.x>>5,p.hero.y>>5,true));
   s.ore=cost;assert(revive(r,p,cost));assert.equal(s.ore,cost);
 }
 if(n>2){
   const w=r.players[2];w.hero.hp=0;s.ore=2500;
   b.tick(1/30,new Set());assert(w.hero.hp>0);assert(!w.hero.revive);assert(s.ore>=2500);
   w.items.reviveKit=1;w.hero.hp=0;b.tick(1/30,new Set());
   assert(w.hero.hp>0);assert(!w.items.reviveKit);assert(s.ore>=2500);
 }
 s.bases=[];s.enemies=s.enemies.filter(e=>!e.march);b.tick(1/30,new Set());if(s.portal)b.chooseGate(false);assert.equal(s.status,'won');
 console.log(n,'ok');
}
