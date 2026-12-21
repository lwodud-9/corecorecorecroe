import assert from 'node:assert/strict';
import {launch} from './rooms.mjs';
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
 s.hero.hp=0;
 for(let i=0;i<370;i++)b.tick(1/30,new Set());
 assert(s.hero.hp>0);assert(s.time>12);
 s.bases=[];b.tick(1/30,new Set());assert.equal(s.status,'won');
 console.log(n,'ok');
}
