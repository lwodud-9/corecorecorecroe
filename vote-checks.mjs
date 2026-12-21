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
