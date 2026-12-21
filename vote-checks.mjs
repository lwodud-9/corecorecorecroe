import {ballot} from './rooms.mjs';
import assert from 'node:assert/strict';
for(const count of [2,3,4]){
 const players=Array.from({length:count},(_,id)=>({hero:{id}}));
 const state={wave:5,time:10,next:10,unresolved:[5],status:'playing'};
 const r={game:{state},players},yes={wave:6};
 ballot(r,players[0],yes);assert(!state.vote);
 state.unresolved=[];
 assert.equal(ballot(r),false);
 ballot(r,players[1],{wave:5});assert.equal(state.vote.yes.length,0);
 ballot(r,players[1],yes);
 ballot(r,players[1],yes);
 assert.equal(state.vote.yes.length,1);
 if(count>2){
   assert(!state.vote.locked);
   ballot(r,players[1],{...yes,accept:false});assert.equal(state.vote.yes.length,0);
   ballot(r,players[0],yes);
   if(count===3){players.pop();ballot(r);}else ballot(r,players[2],yes);
 }
 assert(state.vote.locked);assert.equal(state.next,13);
 state.wave=6;ballot(r,players[1],yes);assert.equal(state.vote.yes.length,0);
}

// A missed vote deadline used to freeze the entire simulation while clients
// kept predicting movement, then snapped back on the next snapshot.
import {launch,stepRoom} from './rooms.mjs';
for(const dark of [null,0]){
 const r={players:Array.from({length:4},(_,i)=>({name:'p'+i,role:'hero',keys:new Set()}))};
 launch(r);
 const b=r.game,s=b.state;
 b.map.fill(0);s.dark=dark;s.next=.2;s.drops=[];
 const start=s.hero.y;
 r.players[0].keys.add('s');
 for(let i=0;i<20;i++)stepRoom(r);
 const ore=s.ore;
 for(let i=0;i<10;i++)stepRoom(r);
 assert(s.time>.95&&s.hero.y>start+90);
 assert.equal(s.ore,ore);assert.equal(s.wave,0);assert.equal(s.dark,dark);
 const wave=s.vote.wave;
 ballot(r,r.players[0],{wave});stepRoom(r);assert(!s.vote.locked);
 ballot(r,r.players[1],{wave});assert(s.vote.locked);
 const before=s.time;
 r.paused=true;stepRoom(r);assert.equal(s.time,before);r.paused=false;
 for(let i=0;i<92;i++)stepRoom(r);
 assert.equal(dark===null?s.wave:s.dark,1);
}
