import assert from 'node:assert/strict';
import {Battle} from './sim.js';
import {modules,arsenal,index} from './data.js';
import {route} from './routes.js';
import {variant} from './study.js';
import {hostile,enemyFire,volley,advance} from './combat.js';
const opts={trial:true},b=new Battle(null,opts);
assert.equal(new Set(Array.from({length:4},()=>variant().group)).size,4);
assert.deepEqual(b.map,new Battle(null,opts).map);
for(let i=0;i<150;i++){
 const a=(i*157)%b.map.length,z=(i*213+47)%b.map.length;
 if(!b.ground(a%72,Math.floor(a/72))||!b.ground(z%72,Math.floor(z/72)))continue;
 assert.equal(route(b,a,z,false,false).length,route(b,a,z,false,true).length);
}
console.log('routes',b.state.metrics);
for(const type of ['runner','sniperBot','caster','heavy','raider']){
 for(const evade of [true,false]){
 const game=new Battle(null,opts),s=game.state,h=s.hero;
 game.map.fill(0);
 const u={x:h.x-100,y:h.y,power:20,cool:0,type};
 hostile(game,u,h,0);
 assert.equal(h.hp,100);
 if(evade)h.y+=type==='heavy'?36:120;
 for(let i=0;i<100;i++){
   hostile(game,u,null,1/30);enemyFire(game,1/30);
 }
 assert.equal(h.hp===100,evade,type+' '+evade+' '+h.hp);
 }
}
for(const id of [...Object.keys(arsenal),'all']){
 const game=new Battle(null,opts),s=game.state;
 game.map.fill(0);s.hero.aim=0;s.hero.moving=true;
 for(const k of id==='all'?Object.keys(modules):[id])game.takeItem({id:k});
 game.spawn(s.hero,'enemies','heavy',3);
 const target=s.enemies[0];target.hp=target.maxHp=100000;
 for(let i=0;i<180;i++){
   if(i%8===0)volley(game);
   advance(game,1/30);
   assert(game.shots.every(p=>Number.isFinite(p.x+p.y+p.left+p.power)));
 }
 assert(target.hp<100000&&Number.isFinite(target.hp),id);
}
for(const astar of [false,true])for(const adaptive of [false,true]){
 const game=new Battle(null,{trial:true,astar,adaptive}),s=game.state;
 game.build('core',10,16);s.ore=s.metal=10000;
 for(const x of [8,12])for(const y of [13,15,17,19])game.build('turret',x,y);
 for(const tower of s.buildings.filter(v=>v.type==='turret'))game.upgrade(tower);
 const keys=new Set(['arrowright']);
 for(let i=0;i<9100&&s.status==='playing';i++)game.tick(1/30,keys);
 console.log(astar,adaptive,s.status,s.time,s.wave,s.kills,s.metrics);
 assert.equal(Object.values(s.items).reduce((a,b)=>a+b,0),Math.floor(s.wave/3));
 assert(s.metrics.queries>0);
 assert.equal(s.status,'won');
 assert.equal(s.metrics.changes>0,adaptive);
}
