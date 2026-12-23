import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {awardBreach,breachGear,abyssGear,modules} from './data.js';
import {volley} from './combat.js';
import {launch} from './rooms.mjs';
const profile={owned:['hero','plain']},victory={status:'won',rules:{clears:0},dark:10,trueEnd:true};
for(const override of [{status:'playing'},{dark:9},{trueEnd:false},{rules:{trial:true}}])assert(!awardBreach(profile,{...victory,...override}));
assert(awardBreach(profile,victory));assert(!awardBreach(profile,victory));assert.deepEqual(profile.owned,['hero','plain','pioneer']);
const base=new Battle(),unlocked=new Battle(null,{abyss:true,role:'pioneer'});
assert.equal(base.pool().length,177);assert.equal(unlocked.pool().length,183);assert.equal(abyssGear.length,6);
assert.deepEqual(unlocked.state.items,{riftMaker:1});
assert(!unlocked.pool().includes('riftMaker')&&unlocked.pool().includes('riftLance'));
const h=unlocked.state.hero;h.aim=0;
for(let j=0;j<6;j++)volley(unlocked);
assert.equal(unlocked.shots.length,7);assert.equal(h.lastRift.x,h.x);
const first=h.x;h.x+=64;unlocked.shots=[];
for(let j=0;j<6;j++)volley(unlocked);
assert.deepEqual(unlocked.shots.filter(p=>p.color==='#9affe9').map(p=>p.x),[first,h.x]);
const saved=JSON.parse(JSON.stringify(unlocked.state));
assert.deepEqual(new Battle(saved).state.items,{riftMaker:1});
saved.items={riftLance:2};assert.deepEqual(new Battle(saved).state.items,{riftLance:2,riftMaker:1});
assert(!new Battle(null,{trial:true,abyss:true}).pool().some(k=>modules[k].abyss));
for(const [key,,,,icon] of breachGear){
 assert.equal(icon.length,14);assert.equal(base.pool().includes(key),!modules[key].abyss);
 const b=new Battle(),s=b.state;s.hero.aim=0;s.items[key]=1;
 for(let j=0;j<8;j++){s.hero.moving=key==='firewalk';volley(b);}
 assert(b.shots.length>8||b.effects.some(v=>v.kind==='beam'),key);
}
for(const abyss of [true,false]){
 const r={players:[true,abyss].map((flag,index)=>({index,abyss:flag,role:flag?'pioneer':'hero',keys:new Set(),name:'t'+index}))};launch(r);
 assert.deepEqual(r.game.state.items,{riftMaker:1});
 assert.deepEqual(r.players[1].items,abyss?{riftMaker:1}:{});
 assert.equal(r.game.pool(true).length,abyss?183:177);assert.equal(r.game.state.others[0].abyss,abyss);
}
console.log('breach rewards OK');
