import assert from 'node:assert/strict';
import {weekLog,trackWeek,weekGoals,winterAction} from './wing.js';
const monday=Date.parse('2026-12-21T00:00:00+09:00'),next=monday+604800000;
const p={cores:100},q=weekLog(p,monday);
const run=()=>({built:true,rules:{},kills:0,wave:0,time:0});
const sample=(s,t=monday)=>trackWeek(p,s,t);
const claim=(id,now=monday)=>winterAction(p,{action:'claimWeek',week:q.week,id},now);
assert(claim(0).error);
for(const flag of ['trial','lab']){
 const x=run();x.rules[flag]=true;sample(x);x.kills=400;sample(x);assert(!q.kills);
}
for(let i=0;i<2;i++){
 const s=run();s.rules.coop=!!i;sample(s);Object.assign(s,{kills:150,wave:15,time:450});sample(s);
 sample(JSON.parse(JSON.stringify(s)));assert.equal(q.kills,(i+1)*150);
}
for(const [id,goal] of weekGoals.entries()){
 assert.equal(claim(id).reward,goal[4]);assert(claim(id).error);
}
assert.equal(p.cores,1600);assert.equal(weekLog(p,next-1),q);
const saved=run();sample(saved);saved.kills=777;sample(saved,next);assert(!p.weekTasks.kills);
saved.kills++;sample(saved,next+10);assert.equal(p.weekTasks.kills,1);assert(claim(1,next).error);
console.log('Week progress, save resume, co-op, payouts, Monday reset OK');
