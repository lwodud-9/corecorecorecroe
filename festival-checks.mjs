import assert from 'node:assert/strict';
import {winterAction,outfit} from './wing.js';
import {Battle} from './sim.js';
import {modules} from './data.js';
const time=Date.parse('2026-12-31T14:59:59Z'),counts=Array(7).fill(0);
for(let i=0;i<100;i++){
 const p={cores:0},op={action:'festival'},a=winterAction(p,op,time,()=>(i+.5)/100);
 counts[a.index]++;
 assert(winterAction(p,op,time).error);
 assert(winterAction({cores:0},op,time+1000).error);
 if(a.index===1){for(const kind of ['pet','gear'])assert(winterAction(p,{action:'voucher',kind},time).label);assert.equal(p.snowTickets,8);}
 if(a.index===6){
   winterAction(p,{action:'station',group:'weapon',id:'noel'},time);
   const b=new Battle(null,outfit(p));assert.equal(b.stats().damage,23*1.3);
   assert.equal(modules[b.state.rewards[0].id].tier,'C');
 }
}
assert.deepEqual(counts,[50,3,30,2,2,12,1]);
const b=new Battle(),s=b.state;
const rate=b.stats().rate;s.items={steelEdge:1,crown:10};assert.equal(b.stats().rate,rate*.5);
const t={type:'heavy',hp:2000,maxHp:2000,id:12};b.damage(s.hero,t,1600,true,'impact');assert.equal(t.hp,1300);
assert.equal(b.stats().range,.6*(54+210*.16));
