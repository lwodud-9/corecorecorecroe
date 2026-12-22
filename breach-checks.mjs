import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {awardBreach,breachGear,abyssGear,modules} from './data.js';
import {volley} from './combat.js';
import {launch} from './rooms.mjs';
const profile={owned:['hero','plain']},victory={status:'won',rules:{clears:0},dark:10,trueEnd:true};
for(const override of [{status:'playing'},{dark:9},{trueEnd:false},{rules:{trial:true}}])assert(!awardBreach(profile,{...victory,...override}));
assert(awardBreach(profile,victory));assert(!awardBreach(profile,victory));assert.deepEqual(profile.owned,['hero','plain','pioneer']);
const base=new Battle(),unlocked=new Battle(null,{abyss:true,role:'pioneer'});
assert.equal(base.pool().length,165);assert.equal(unlocked.pool().length,171);assert.equal(abyssGear.length,6);
assert.equal(unlocked.state.items.riftLance,1);
assert(!new Battle(null,{trial:true,abyss:true}).pool().some(k=>modules[k].abyss));
for(const [key,,,,icon] of breachGear){
 assert.equal(icon.length,14);assert.equal(base.pool().includes(key),!modules[key].abyss);
 const b=new Battle(),s=b.state;s.hero.aim=0;s.items[key]=1;
 for(let j=0;j<8;j++){s.hero.moving=key==='firewalk';volley(b);}
 assert(b.shots.length>8||b.effects.some(v=>v.kind==='beam'),key);
}
for(const abyss of [true,false]){
 const r={players:[true,abyss].map((flag,index)=>({index,abyss:flag,role:flag?'pioneer':'hero',keys:new Set(),name:'t'+index}))};launch(r);
 assert.equal(r.game.pool(true).length,abyss?171:165);assert.equal(r.game.state.others[0].abyss,abyss);
}
console.log('breach rewards OK');
