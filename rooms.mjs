import {WebSocketServer} from 'ws';
import {upgrades} from './outpost.js';

import {randomBytes,randomInt} from 'node:crypto';
import {Battle,field54,signal54} from './sim.js';
import {encodeMotion} from './stream.js';
import {winterKit,flock,assistWing} from './wing.js';
import {advance} from './combat.js';
import {marchWave,modules,classes,buildings,troops,inMap,wallPath} from './data.js';
const send=(p,v)=>{if(p.ws.readyState===1)p.ws.send(JSON.stringify(v));};
const tell=(p,msg)=>send(p,{msg});
const broadcast=(r,v)=>r.players.forEach(p=>send(p,v));
const roster=r=>broadcast(r,{room:r.code,endless:!!r.players[0]?.endless,ultra:!!r.players[0]?.ultra,beginner:!!r.players[0]?.beginner,superHard:!!r.players[0]?.superHard,names:r.players.map(p=>p.name+' · '+classes[p.role][0]+' · 변이 '+(p.clears+1))});
const privateKeys=['hero','items','pocket','effectsUntil','rewards'];
function asPlayer(b,p,fn){
 if(!p.index)return fn();
 const s=b.state,old={others:s.others},shots=b.shots;
 for(const k of privateKeys){old[k]=s[k];s[k]=p[k];}
 s.others=[old.hero,...old.others.filter(h=>h!==p.hero)];
 b.shots=p.shots;
 try{return fn();}finally{p.shots=b.shots;b.shots=shots;Object.assign(s,old);}
}
const revivePrice=s=>s.dark==null&&s.wave<=50?1000:5000;
function respawn(b,h,core){
 h.hp=h.maxHp;h.safe=b.state.time+4;
 h.x=core.x;h.y=core.y;h.moving=h.firing=false;
 for(let radius=1;radius<=4;radius++)for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
   if(Math.max(Math.abs(i),Math.abs(j))!==radius)continue;
   const x=(core.x>>5)+i,y=(core.y>>5)+j;
   if(b.passable(x,y,true)){h.x=x*32+16;h.y=y*32+16;return;}
 }
}
export function revive(r,p,cost){
 const b=r.game,s=b.state,h=p.hero,price=revivePrice(s);
 if(h.hp>0||s.status!=='playing'||p.left)return '지금은 부활할 수 없습니다';
 const core=s.buildings.find(u=>u.type==='core'&&u.hp>0);
 if(!core||!r.players.some(a=>!a.left&&a.hero.hp>0))return '생존한 동료와 본진이 필요합니다';
 if(cost!==price)return '공세가 바뀌었습니다. 부활 비용을 다시 확인하세요';
 if(s.ore<price)return '공동 광물이 부족합니다';
 s.ore-=price;s.metrics.spent+=price;
 p.keys.clear();respawn(b,h,core);
 return '';
}
export function launch(r){
 // A guest may have left a lobby before another player filled its slot.
 r.players.forEach((p,i)=>p.index=i);
 const [host,...guests]=r.players;
 const clears=Math.min(...r.players.map(p=>p.clears||0));
 const b=r.game=new Battle(null,{coop:true,endless:!!host.endless,iceOpen:!!host.iceOpen,beginner:!!host.beginner,relaxed:!!host.beginner,expedition:true,abyss:!!host.abyss,ultra:!!host.ultra&&!host.beginner,superHard:!!host.superHard&&!host.beginner&&!host.ultra,wide:true,players:r.players.length,clears,role:host.role,winter:host.winter}),s=b.state;
 Object.assign(s.hero,host.spec);s.hero.winter2=host.winter2;s.hero.gearBoost2=host.gearBoost2;s.hero.gearBoost=host.gearBoost;s.hero.petBoost=host.petBoost;s.hero.tag=host.name;s.hero.pet=host.pet;host.hero=s.hero;s.others=[];
 s.freeMill=r.players.some(p=>p.role==='hero');
 const spot=b.planSpot('core');
 b.build('core',spot.x,spot.y);
 s.ore+=80*guests.length;
 for(const p of guests){
   const role=p.role,hp=role==='warden'?150:100;
   const h=p.hero={...host.hero,weapon:null,job:null,badge:null,evolved:false,trait:null,...p.spec,winter2:p.winter2,gearBoost2:p.gearBoost2,gearBoost:p.gearBoost,petBoost:p.petBoost,iceOpen:!!p.iceOpen,abyss:!!p.abyss,pet:p.pet,winter:p.winter,role,hp,maxHp:hp,id:1000000+p.index,tag:p.name,revive:role==='warden'?1:0};
   for(const [dx,dy] of [[-1,0],[1,0],[0,1],[0,-1],[2,0]]){
     if(b.passable(9+dx,16+dy)&&!s.others.some(v=>v.x===304+32*dx&&v.y===528+32*dy)){h.x+=32*dx;h.y+=32*dy;break;}
   }
   s.others.push(h);
   Object.assign(p,{items:{},effectsUntil:{},rewards:[],pocket:role==='chemist'?['알약']:[],shots:[]});
   b.specialist(h,p.items);
   if(role==='captain'){b.spawn(s.buildings[0],'friends','guard');b.spawn(s.buildings[0],'friends','soldier',1);}
 }
 for(const p of r.players)asPlayer(b,p,()=>b.weaponGift());
 b.clearTeamShots=()=>{for(const p of guests)p.shots=[];};
 b.teamGear=h=>r.players.find(a=>a.hero===h)?.items;
 b.teamItems=()=>guests.filter(p=>!p.left).map(p=>p.items);
 b.teamWave=()=>{for(const p of guests)if(!p.left)asPlayer(b,p,()=>{
   b.waveItem();if(p.role==='chemist')s.pocket.push('알약');
   if(p.hero.hp>0)b.healHero(p.hero,30*(s.items.spring||0));
 });};
 b.teamTick=(dt,core)=>{for(const p of guests)if(!p.left)asPlayer(b,p,()=>{
   const h=p.hero,k=p.keys;
   h.cool-=dt;
   if(h.hp>0){
     const x=+k.has('d')-k.has('a'),y=+k.has('s')-k.has('w'),v=b.stats().speed*dt/(Math.hypot(x,y)||1);
     b.moveHero(dt,k);
     if(core&&Math.hypot(h.x-core.x,h.y-core.y)<105)b.healHero(h,2*(1+(s.items.heartwood||0))*dt);
     assistWing(b);b.fireHero(k,dt);
   }
   advance(b,dt,true);
 });};
 b.teamRevive=core=>{
   if(!core||core.hp<=0)return;
   for(const p of r.players){
     const h=p.hero;
     if(h.hp>0)continue;
     if(h.revive||p.items?.reviveKit){
       if(s.dark!=null){if(s.ore<5000)continue;s.ore-=5000;s.metrics.spent+=5000;}
       if(h.revive)h.revive=0;else if(!--p.items.reviveKit)delete p.items.reviveKit;
       respawn(b,h,core);
     }
   }
 };
 b.reveal();
}
// Encode only the fields used by the renderer. Bosses retain full metadata.
const round=Math.round;
function bossView(u){
 const {faceOrder,deckIndex,track,lastHealth,lastWound,pattern,...visible}=u;
 if(u.boss==="static34"){
   if(u.zone34){const {x,y,end}=u.zone34;visible.zone34={x:round(x),y:round(y),end};}
   if(u.wind)visible.wind={...u.wind,left:round(u.wind.left*100)/100,x:round(u.wind.x),y:round(u.wind.y)};
 }
 return visible;
}
function actorRow(u){
 if(u.orb33)return {...u};
 if(u.boss)return bossView(u);
 const row=[u.id,u.type,round(u.x),round(u.y),Math.ceil(u.hp),u.maxHp,round((u.heading||0)*100),round((u.aim||0)*100),round(u.step||0),round(u.cool*100)];
 if(u.wind||u.variant||u.chill||u.burn||u.acid||u.freeze||u.charm||u.root||u.stun||u.fear||u.dash||u.fracture)
   row.push(u.wind,u.variant,u.chill,u.burn,u.acid,u.freeze,u.charm,u.root,u.stun,u.fear,u.dash,u.fracture);
 return row;
}
const projectileIds=new WeakMap();
let projectileSeq=0;
function eventId(v){
 if(!projectileIds.has(v))projectileIds.set(v,++projectileSeq);
 return projectileIds.get(v);
}
function shotRow(v){
 return [eventId(v),round(v.x),round(v.y),round(v.dx*100),round(v.dy*100),v.color,v.r,v.quill?4:v.knife?1:v.blade?2:v.ring?3:0,v.impactTime];
}
function commonFrame(s,shots,effects){
 const moving={enemies:s.enemies.map(actorRow),bolts:s.bolts.filter(v=>!(v.delay>0)).map(shotRow),
   shots:shots.filter(v=>!(v.delay>0)).map(shotRow),effects:effects.map(e=>[e.kind,round(e.x),round(e.y),e.color,round(e.life*100),round(e.tx),round(e.ty),e.r,e.label]),
   friends:s.friends.map(v=>[actorRow(v),v.range,v.power,v.charges]),buildings:s.buildings.map(v=>[v.id,v.type,v.x,v.y,Math.ceil(v.hp),v.maxHp,v.level,round(v.cool*100),round((v.aim||0)*100),round(v.damage),v.paid,v.queue.length?v.queue:null,v.rally,v.grantWave])};
 return JSON.stringify(moving);
}
// Stream 2: one shared world calculation per room. Ordered WebSockets let slow
// peers skip deltas and receive a fresh baseline without stalling other players.
function visualRow(u){
 const row=actorRow(u);
 if(u.boss||u.orb33)return row;
 // Renderers only need attack pose and facing, not a changing timer.
 row[9]=u.cool>0?1:0;
 if(!u.wind&&!u.dash&&!row[9])row[7]=0;
 if(row[9])row[6]=0;
 // A wind-up object mutates in place between frames. Snapshot its time here.
 if(u.wind)row[10]={...u.wind,left:round(u.wind.left*100)/100};
 return row;
}
function worldFrame(r){
 const b=r.game,s=b.state,old=r.previous;
 const structures=new Map(),buildings=[],changed=[],removed=[];
 for(const u of s.buildings){
   const row=[u.id,u.type,u.x,u.y,Math.ceil(u.hp),u.maxHp,u.level,Math.max(0,round(u.cool*100)),round((u.aim||0)*100),round(u.damage),u.paid,u.queue.length?u.queue:null,u.rally,u.grantWave];
   buildings.push(row);
   const prior=old?.structures.get(u.id);
   // Compare immutable snapshots, including progress on the active job.
   const snapshot=row.slice();
   if(u.queue.length)snapshot[11]=JSON.stringify(u.queue,(k,v)=>k==='left'?Math.ceil(v):v);
   if(u.rally)snapshot[12]=JSON.stringify(u.rally);
   const same=prior&&snapshot.every((value,i)=>value===prior[i]);
   structures.set(u.id,snapshot);
   if(!same)changed.push(row);
 }
 if(old)for(const id of old.structures.keys())if(!structures.has(id))removed.push(id);
 const drops=s.drops.slice(),bases=s.bases.map(u=>u.boss?bossView(u):{...u,cool:u.cool>0?1:0});
 const baseKey=JSON.stringify(bases);
 const packed={enemies:[],friends:[],shots:[],bolts:[],effects:[]};
 for(const u of s.enemies){
   // Always deliver boss bars, attack telegraphs and dashes, even across fog.
   if(u.boss||u.wind||u.dash>0||b.visible[(u.x>>5)+(u.y>>5)*s.cols])packed.enemies.push(visualRow(u));
 }
 for(const u of s.friends){
   const row=visualRow(u);row.push(u.range,u.power,u.charges);
   packed.friends.push(row);
 }
 for(const v of s.bolts)if(!(v.delay>0))packed.bolts.push(shotRow(v));
 for(const p of r.players)for(const v of p.index?p.shots:b.shots)if(!(v.delay>0))packed.shots.push(shotRow(v));
 for(const e of b.effects)packed.effects.push([eventId(e),e.kind,round(e.x),round(e.y),e.color,round(e.life*100),round(e.tx),round(e.ty),e.r,e.label]);
 const frame=r.frame=(r.frame||0)+1;
 const delta={...packed,frame,buildings:changed,removed};
 if(baseKey!==old?.baseKey)delta.bases=bases;
 if(!old||drops.length!==old.drops.length||drops.some((d,i)=>d!==old.drops[i]))delta.drops=drops;
 const motion=encodeMotion(packed,delta,old?.motion);
 r.previous={structures,drops,baseKey,motion};
 let keyframe,patch,compact;
 // Use previous row position and relative integer changes on negotiated streams.
 function compressRows(){
   const out={...delta,relative:true};
   for(const key of ['enemies','friends','shots','bolts','effects']){
     const prev=old?.motion[key],ids=new Map();
     let n=0;
     for(const id of prev?.keys()||[])ids.set(id,n++);
     out[key]=delta[key].map((row,i)=>{
       if(!Array.isArray(row)||row[0]>=0)return row;
       const id=-row[0],base=prev.get(id);
       const copy=[0,ids.get(id)-i,row[1]||0];
       let k=2;
       for(let j=1;j<base.length;j++)if(row[1]&(1<<j)){
         const v=row[k++];
         copy.push(Number.isSafeInteger(v)&&Number.isSafeInteger(base[j])&&j<=9?v-base[j]:[v]);
       }
       return copy;
     });
   }
   return JSON.stringify(out);
 }
 return p=>{
   const reset=!p.ready||p.frame!==frame-1||frame%(p.relative?300:50)===0;
   p.frame=frame;
   if(reset)return keyframe??=JSON.stringify({...packed,frame,reset:true,buildings,drops,bases});
   if(p.relative)return compact??=compressRows();
   return patch??=JSON.stringify(delta);
 };
}
function snapshot(r,p){
 const b=r.game,s=b.state;
 if(p.ws.readyState!==1)return;
 // bufferedAmount only covers the hop to the proxy. Bound unacknowledged
 // frames on the browser hop too. A stalled peer gets occasional keyframes.
 const behind=p.inflight?.length>=7&&Date.now()-p.writeTime<750&&!r.dirty;
 if(s.status==='playing'&&(p.ws.bufferedAmount>24576||behind)){
   p.frame=-1;return;
 }
 const world=p.stream?(r.world??=worldFrame(r))(p):null;
 asPlayer(b,p,()=>{
   const {land,seen,pending,rewards,reserve,...state}=s;
   if(!p.ready)Object.assign(state,{land,seen});
   if((s.landRev||0)!==(p.landRev||0)){state.land=land;p.landRev=s.landRev;}
   const reward=rewards[0];
   if(reward){reward.until??=s.time+2.6;if(reward.until<=s.time)rewards.shift();}
   delete state.ruins;
   const view={...state,queuedCount:pending.length,pending:pending.length?[1]:[],rewards:rewards.slice(0,1),suspended:!!(r.paused||r.waiting),reconnectWait:r.waiting||null};
   if(p.stream){
     for(const k of ['enemies','buildings','friends','bolts','bases','drops'])delete view[k];
     if(p.ready)for(const k of ['rules','metrics','seed','cols','deadline'])delete view[k];
     if(p.inflight){
       p.inflight.push(p.frame);
       if(p.inflight.length>10)p.inflight.shift();
       p.writeTime=Date.now();
     }
     view.enemyCount=s.enemies.length;
     view.reviveCost=revivePrice(s);
     let thin=0;
     if(p.thin32){
       const full=!p.ready||!p.last32||p.frame%60===0||s.status!=='playing'||world.includes('"reset":true');
       thin=full?2:1;
       if(full)p.last32={};
       for(const key of ['items','pocket','effectsUntil','caches','market','counter','vote','rewards','strikes','sky','throne']){
         const val=JSON.stringify(view[key]??null);
         if(!full&&val===p.last32[key])delete view[key];
         else {p.last32[key]=val;view[key]??=null;}
       }
     }
     p.ws.send('{"thin32":'+thin+',"state":'+JSON.stringify(view)+',"input":['+(p.seq||0)+','+(p.held||0)+'],"packed":'+world+'}');
   }else{
     const shots=b.shots.concat(...r.players.slice(1).map(a=>a.shots));
     if(p.compact){
       r.common??=commonFrame(s,shots,b.effects);
       for(const k of ['enemies','buildings','friends','bolts'])delete view[k];
       p.ws.send('{"state":'+JSON.stringify(view)+',"packed":'+r.common+'}');
     }else send(p,{state:view,shots,effects:b.effects});
   }
   p.ready=true;
 });
}
const tile=v=>v&&Number.isInteger(v.x)&&Number.isInteger(v.y)&&inMap(v.x,v.y);
const point=v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&inMap(Math.floor(v.x/32),Math.floor(v.y/32));
// Lock one ballot per wave. The preparation timer caps idle resource farming.
export function ballot(r,p,m){
 const s=r.game.state;
 if(s.portal)return false;
 if((s.dark==null&&s.wave>=15&&s.wave<=17)||s.throne||s.march||(s.dark==null&&s.wave>=marchWave(s.rules))||s.unresolved.length||s.status!=='playing'){
   s.vote=null;return true;
 }
 const wave=s.dark!=null?101+s.dark:s.wave+1;
 const v=s.vote?.wave===wave?s.vote:(s.vote={wave,yes:[],locked:false});
 if(v.locked)return true;
 v.yes=v.yes.filter(id=>r.players.some(a=>a.hero.id===id));
 v.need=Math.ceil(r.players.length/2);
 if(p&&m.wave===wave&&r.players.includes(p)&&!r.paused){
   if(m.accept===false)v.yes=v.yes.filter(id=>id!==p.hero.id);
   else if(!v.yes.includes(p.hero.id))v.yes.push(p.hero.id);
 }
 if(v.yes.length>=v.need){
   v.locked=true;s.next=s.time+3;s.restUntil=0;r.dirty=true;return true;
 }
 return s.next-s.time>1/30;
}
export function stepRoom(r){
  if(!r.paused&&r.game.state.status==='playing'&&!r.game.state.portal){
    // An outstanding vote gates wave starts, never the world clock or inputs.
    ballot(r);
    const s=r.game.state;
    if(s.unresolved.length&&!s.march&&!(s.dark==null&&s.wave>=15&&s.wave<=17))s.next=Math.max(s.next,s.time+1);
    r.game.tick(1/30,r.players[0].keys);
    for(const p of r.players)p.held=(p.held||0)+1;
  }
}
function act(r,p,m){
 const b=r.game,s=b.state,a=m.action,h=p.hero;
 if(s.portal){
   if(a==='gate'&&!p.index&&typeof m.enter==='boolean'){b.chooseGate(m.enter);r.paused=false;}
   return;
 }
 if(a==='curse')return b.decideCurse(m.id,m.yes===true);
 if(a==='summon')return ballot(r,p,m);
 if(['pause','defer'].includes(a)){
   if(p.index)return tell(p,'방장만 조절할 수 있습니다');
   if(a==='pause')r.paused=!r.paused;
   if(a==='defer'&&s.vote?.locked)return;
   if(a==='defer')b.postpone();
   return;
 }
 if(a==='ping'){
   if(p.lastPing&&Date.now()-p.lastPing<600)return;
   p.lastPing=Date.now();
   const label=['공격','방어','집결'].includes(m.label)?m.label:'내 위치 확인';
   const {x,y}=point(m)?m:h;
   s.ping={x,y,label,until:s.time+5};broadcast(r,{msg:p.name+' · '+label+'!'});return;
 }
 if(a==='rescue'&&h.hp>0){
   const reach=p.role==='tracker'?129:65;
   const ally=r.players.find(v=>v.hero.hp<=0&&Math.hypot(v.hero.x-h.x,v.hero.y-h.y)<=reach);
   if(!ally)return tell(p,'쓰러진 동료 '+(reach>>5)+'칸 이내로 이동하세요');
   if(h.rescueUntil>s.time)return tell(p,'구조 대기 '+Math.ceil(h.rescueUntil-s.time)+'초');
   if(s.dark!=null){if(s.ore<5000)return tell(p,'구조에 광물 5,000개가 필요합니다');s.ore-=5000;s.metrics.spent+=5000;}
   const v=ally.hero;
   v.hp=Math.ceil(v.maxHp/(p.role==='chemist'?15:30))*10;v.safe=s.time+(p.role==='warden'?5:2);v.recovery=0;v.x=h.x;v.y=h.y;
   if(p.role==='builder'){
     const repair=b.nearest(h,s.buildings.filter(t=>t.hp<t.maxHp),Infinity);
     if(repair)repair.hp=Math.min(repair.maxHp,repair.hp+100);
   }
   h.rescueUntil=s.time+(p.role==='captain'?35:60);h.rescues=(h.rescues||0)+1;
   return broadcast(r,{msg:p.name+' → '+ally.name+' 구조 완료'});
 }
 if(a==='revive'){
   const err=revive(r,p,m.cost);
   if(err)return tell(p,err);
   return broadcast(r,{msg:p.name+' 본진 부활 · 광물 −'+m.cost.toLocaleString('en-US')});
 }
 if(h.hp<=0)return tell(p,'광물을 사용해 본진에서 부활하세요');
 if(a==='wallBatch')return tell(p,b.improveWalls(m.rows));
 if(a==='module'){
   const before=s.rewards.length,msg=b.fabricate();
   return send(p,{msg,assembly:m.assembly,id:s.rewards.length>before?s.rewards.at(-1).id:null});
 }
 if(a==='buy'){
   const before=s.ore,trade=b.purchase(m.wave,m.slot);
   return send(p,{trade,purchased:s.ore<before});
 }
 if(a==='pick')return tell(p,b.collect()||'근처에 보급품이 없습니다');
 if(a==='use')return tell(p,b.use());
 if(a==='build'&&tile(m)&&typeof m.type==='string'&&Object.hasOwn(buildings,m.type)){
   const err=b.build(m.type,m.x,m.y);
   return send(p,{msg:err||(buildings[m.type].tool?'개간 완료 · 광물 −1,000':buildings[m.type].name+' 건설 완료'),select:!err&&m.type==='barracks'?s.buildings.at(-1).id:null});
 }
 if(a==='walls'&&tile(m.from)&&tile(m.to)){
   let n=0;for(const v of wallPath(m.from,m.to))if(!b.build('wall',v.x,v.y))n++;
   return tell(p,'방벽 '+n+'칸 건설');
 }
 if(a==='order'&&Array.isArray(m.ids)){
   const o=m.order,units=s.friends.filter(u=>m.ids.includes(u.id)),side=Math.ceil(Math.sqrt(units.length));
   units.forEach((u,i)=>{
     if(!o)u.order=null;
     else if(o.follow)u.order={follow:true,leader:h.id};
     else if(point(o)){
       let x=o.x,y=o.y;
       if(!o.target&&side>1){
         const v={x:x+(i%side-(side>>1))*22,y:y+(Math.floor(i/side)-(side>>1))*22};
         if(point(v)&&b.passable(v.x>>5,v.y>>5)){x=v.x;y=v.y;}
       }
       u.order={x,y,target:Number.isInteger(o.target)?o.target:undefined,move:!!o.move};
     }
   });return;
 }
 const t=s.buildings.find(u=>u.id===m.id);if(!t)return;
 if(a==='upgrade'||a==='repair'||a==='demolish')b[a](t);
 if(t.type!=='barracks')return;
 if(a==='train'&&typeof m.type==='string'&&Object.hasOwn(troops,m.type)&&!b.queue(t,m.type))tell(p,'자원과 대기열을 확인하세요');
 if(a==='rally'&&point(m))t.rally={x:m.x,y:m.y};
 if(a==='cancelJob'&&Number.isInteger(m.slot)&&m.slot>=0){
   const [job]=t.queue.splice(m.slot,1);if(job){s.wood+=job.wood;s.metal+=job.metal;s.ore+=troops[job.type].price;s.metrics.spent-=troops[job.type].price;}
 }
}
export function rooms(server,allowed,lookup,scoreRun,prefixFor=()=>'',guard=null,canDirect=async()=>false ){
 const solo=soloRelay(lookup,guard,canDirect);
 const wss=new WebSocketServer({server,path:'/coop',maxPayload:16384,perMessageDeflate:{zlibDeflateOptions:{level:5}},verifyClient:i=>allowed(i.origin)&&wss.clients.size<100&&(!guard||guard.permit(i.req,'ws'))});
 const rooms=new Map();
 const end=r=>{if(r.ops)solo.remove(r.ops);rooms.delete(r.code);for(const p of r.players){p.room=null;p.ws.close();}};
 function remove(p){
   const r=p.room;if(!r)return;
   p.room=null;p.left=true;p.ticket=null;r.players=r.players.filter(a=>a!==p);
   if(!p.index){broadcast(r,{bye:'방장이 방을 닫았습니다'});return end(r);}
   if(r.game){
     r.game.state.others=r.game.state.others.filter(h=>h!==p.hero);
     r.dirty=true;broadcast(r,{msg:p.name+' 퇴장'});
   }else roster(r);
 }

 wss.on('connection',(ws,req)=>{
   guard?.monitor(ws,req);
   const handshake=setTimeout(()=>{if(!ws.player.room&&!ws.player.solo)ws.terminate();},12000);
   ws.once('close',()=>clearTimeout(handshake));
   let p={ws,keys:new Set(),last:0,count:0,alive:true};
   ws.on('error',()=>ws.terminate());ws.on('pong',()=>p.alive=true);ws.player=p;
   ws.on('close',code=>{
     
     if(p.ws!==ws||!p.room)return;
     if(p.ticket&&p.room.game&&code!==4000&&code!==4001){
       p.keys.clear();p.away=Date.now()+60000;p.room.dirty=true;
       return;
     }
     remove(p);
   });
   ws.on('message',(buf,binary)=>{
    try{
     if(p.ws!==ws)return;
     if(++p.count>90)return ws.close();
     if(binary&&p.room)return !p.index&&p.room.ops?solo.frame(p.room.ops,buf):undefined;
     if(binary&&p.solo)return solo.frame(p,buf);
     if(buf.length>4096)return ws.close(1009);
     const m=JSON.parse(buf.toString()),r=p.room;
     if(!m||typeof m!=='object')return ws.close();
     if(p.solo)return solo.handle(p,m).catch(()=>ws.close());
     if(!r&&(m.action==='solo'||m.action==='director'))return solo.join(p,m).catch(()=>ws.close());
     if(!r){
       if(guard){
         if(guard.paused())return ws.close(1013);
         const identity=typeof m.token==='string'&&lookup(m.token);
         if(identity&&[...wss.clients].some(x=>x!==ws&&x.readyState===1&&x.player?.logged&&x.player.name===identity.name)){
           send(p,{bye:'이미 다른 방에 접속 중입니다.'});return ws.close(4001);
         }
       }
       if(m.action==='duel')return ws.close();
       if(m.action==='resume'){
         const room=rooms.get(m.code);
         const seat=typeof m.ticket==='string'&&room?.game&&room.players.find(v=>v.ticket===m.ticket);
         const user=typeof m.token==='string'&&lookup(m.token);
         if(!seat||seat.away&&Date.now()>=seat.away||seat.logged&&user?.name!==seat.name||!seat.logged&&m.token){
           send(p,{bye:'복구할 수 없는 방이거나 재접속 시간이 지났습니다.'});return ws.close(4001);
         }
         const old=seat.ws;
         p=ws.player=seat;
         Object.assign(p,{relative:m.relative===true,ws,away:0,alive:true,ready:false,frame:-1,landRev:-1,inflight:[],seq:0,held:0,last:0,count:0});
         p.keys.clear();room.dirty=true;
         if(old.readyState===1)old.close(4002);
         send(p,{self:p.name,host:!p.index,resumed:true});
         solo.resume(room.ops,p);broadcast(room,{msg:p.name+' 재접속'});return;
       }
       if(m.action!=='join'||rooms.size>=40||typeof m.code!=='string')return ws.close();
       const user=typeof m.token==='string'&&lookup(m.token);
       if(m.token&&!user)return send(p,{bye:'로그인이 만료됐습니다. 다시 로그인하세요.'});
       let code=m.code;
       if(!code){do{code=String(randomInt(100000,1000000));}while(rooms.has(code));rooms.set(code,{code,players:[]});}
       const room=rooms.get(code);
       if(!room||room.game||room.players.length>=4||user&&room.players.some(v=>v.name===user.name))return send(p,{bye:'코드, 정원, 중복 접속 또는 진행 여부를 확인하세요.'});
       const pts=m.training45;
       p.spec={training45:Array.isArray(pts)&&pts.length===5&&pts.every(n=>Number.isInteger(n)&&n>=0&&n<=5)&&pts.reduce((a,b)=>a+b,0)<=Math.min(25,Number(m.rank45)||0)?pts:null,evolved:m.evolved===true,start34:typeof m.start34==='string'&&Object.hasOwn(modules,m.start34)&&!modules[m.start34].abyss&&!modules[m.start34].ice?m.start34:null};
       for(const k of ['weapon','job','badge','trait'])if(typeof m[k]==='string'&&Object.hasOwn(upgrades[k],m[k]))p.spec[k]=m[k];
       p.relative=m.relative===true;p.canResume=m.canResume===true;p.compact=m.compact===1;p.stream=p.compact&&m.stream===2;p.logged=!!user;p.clears=Number.isSafeInteger(m.clears)?Math.max(0,Math.min(m.clears,999)):0;
       const leader=room.players[0]||m;
       if(!leader.beginner&&(leader.superHard||leader.ultra)&&p.clears<3){
         if(!room.players.length)rooms.delete(code);
         return send(p,{bye:'노말 변이 4단계 이상을 선택해야 참가할 수 있습니다.'});
       }
       for(const k of ['petBoost','gearBoost','gearBoost2'])if(Number.isInteger(m[k])&&m[k]>=110&&m[k]<=160&&m[k]%5===0)p[k]=m[k];
       if(Number.isInteger(m.winter)&&winterKit[m.winter])p.winter=m.winter;
       if(Number.isInteger(m.winter2)&&winterKit[m.winter2]&&m.winter2!==p.winter)p.winter2=m.winter2;
       if(Number.isInteger(m.pet)&&flock[m.pet])p.pet=m.pet;
       p.beginner=room.players.length?room.players[0].beginner:m.beginner===true;
       if(p.beginner)p.clears=Number.isSafeInteger(m.easyClears)?Math.max(0,Math.min(m.easyClears,999)):0;
       p.thin32=m.thin32===true;p.endless=m.endless===true;p.iceOpen=m.iceOpen===true;p.abyss=m.abyss===true;p.ultra=!p.beginner&&m.ultra===true;p.superHard=!p.beginner&&!p.ultra&&m.superHard===true;p.index=room.players.length;p.room=room;p.role=typeof m.role==='string'&&Object.hasOwn(classes,m.role)?m.role:'hero';
       if(p.role==='pioneer'&&!p.abyss||p.role==='drifter'&&m.hasDrifter!==true&&!p.iceOpen)p.role='hero';
       p.name=user?.name||'손님#'+randomInt(1000,10000);room.players.push(p);
       send(p,{host:!p.index,self:p.name});return roster(room);
     }
     if(m.action==='leave'){remove(p);return ws.close(4000);}
     if(m.action==='chat'&&typeof m.body==='string'&&m.body.trim()&&Date.now()-(p.sent||0)>700){
       p.sent=Date.now();
       const body=m.body.trim().replace(/[\x00-\x1f]/g,' ').slice(0,90);
       p.sending=(p.sending||Promise.resolve()).then(async()=>{
         const prefix=p.logged?await prefixFor(p.name):'';
         if(p.room===r&&!p.left)broadcast(r,{line:prefix+(p.spec?.badge?'['+upgrades.badge[p.spec.badge][0]+'] ':'')+p.name+'  '+body});
       }).catch(()=>tell(p,'채팅을 전송할 수 없습니다.'));
       return;
     }
     if(!r.game){
       if(!p.index&&m.action==='start'&&r.players.length>1){
         launch(r);
         for(const member of r.players)if(member.canResume){
           member.ticket=randomBytes(24).toString('hex');
           send(member,{ticket:member.ticket,code:r.code});
         }
       }
       return;
     }
     if(r.waiting&&!['keys','resync'].includes(m.action))return;
     if(m.action==='keys'&&Array.isArray(m.keys)){
       if(p.stream&&Number.isSafeInteger(m.frame)&&m.frame>0&&m.frame<=r.frame){
         p.inflight??=[];
         while(p.inflight.length&&p.inflight[0]<=m.frame)p.inflight.shift();
       }
       p.last=Date.now();p.held=0;
       p.seq=Number.isSafeInteger(m.seq)&&m.seq>0?m.seq:0;
       p.keys=new Set(m.keys.slice(0,12));return;
     }
     if(m.action==='resync'){p.frame=-1;p.landRev=-1;p.inflight=[];}
     r.dirty=true;
     const b=r.game,s=b.state;
     if(m.action==='give'&&!s.portal&&p.hero.hp>0){
       const to=r.players.find(v=>v!==p&&v.hero.id===m.to&&v.hero.hp>0),id=m.id;
       const items=p.index?p.items:s.items;
       if(!to||p.hero.focus||to.hero.focus||to.hero.pendingFocus||typeof id!=='string'||!Object.hasOwn(modules,id)||!items[id]||modules[id].abyss&&!to.abyss||['heart','reviveKit'].includes(id))return tell(p,'전달할 모듈 또는 동료를 확인하세요');
       if(--items[id]===0)delete items[id];
       asPlayer(b,to,()=>b.takeItem({id,reason:p.name+' 전달'}));
       return tell(p,to.name+'에게 '+modules[id].name+' 전달');
     }
     const before=[s.ore,s.wood,s.metal];
     asPlayer(b,p,()=>act(r,p,m));
     for(const [i,k] of ['ore','wood','metal'].entries()){
       const spent=before[i]-s[k];if(spent>0)p.hero[k+'Used']=(p.hero[k+'Used']||0)+spent;
     }
    }catch{ws.close();}
   });
 });
 let ticks=0;
 setInterval(()=>{
   ticks++;
   if(ticks%30===0)for(const ws of wss.clients){
     const p=ws.player;p.count=0;
     if(ticks%600===0){if(!p.alive||(p.solo?!solo.valid(p):!p.room))ws.terminate();else{p.alive=false;ws.ping();}}
   }
   for(const r of rooms.values()){
     if(!r.game)continue;
     try{
       for(const p of r.players)if(Date.now()-p.last>650)p.keys.clear();
       const now=Date.now();
       for(const p of [...r.players])if(p.away&&p.away<=now)remove(p);
       if(!rooms.has(r.code))continue;
       const lost=r.players.find(p=>p.away);
       const waiting=lost?lost.name+' 재접속 대기 · '+Math.ceil((lost.away-now)/1000)+'초':null;
       if(waiting!==r.waiting){r.waiting=waiting;r.dirty=true;}
       if(!waiting)stepRoom(r);
       solo.sync(r,ticks);
       const done=r.game.state.status!=='playing';
       if(done||ticks%(r.players.every(p=>p.relative)?4:3)===0){
         r.common=r.world=null;
         for(const p of r.players){
           if(p.stream&&(r.paused||r.waiting)&&!r.dirty&&p.ready&&ticks%120!==0)continue;
           snapshot(r,p);
         }
         r.dirty=false;
       }
       if(done){
         const s=r.game.state,score=(s.status==='won'?5000:0)+100*(s.wave-(s.dark==null?s.unresolved.length:0))+s.kills;
         for(const p of r.players)if(p.logged&&!s.rules.beginner&&!s.rules.endless)scoreRun(p.name,score,s.status==='won',Math.floor(s.time));
         end(r);
       }
     }catch(e){console.error(e.name,e.stack?.split('\n')[1]);broadcast(r,{bye:'전투 처리 오류'});end(r);}
   }
 },1000/30).unref();
 return {
   active(){
     const names=new Set();
     for(const ws of wss.clients)if(ws.player?.logged&&ws.player.room)names.add(ws.player.name);
     return names;
   },
   disconnect(name,reason){
     for(const r of rooms.values())for(const p of r.players)if(p.away&&p.logged&&p.name===name)remove(p);
     for(const ws of wss.clients){
       const p=ws.player;
       if((p?.logged||p?.solo)&&p.name===name){
         send(p,{bye:reason});p.ticket=null;remove(p);ws.close(4001);
       }
     }
   }
 };
}

// A solo socket never joins a co-op room. Only a watched player sends frames.
function soloRelay(lookup,guard,canDirect){
 const games=new Map(),admins=new Set();
 const valid=p=>!p.key||lookup(p.key)?.name===p.name;
 const live=p=>p.ws.readyState===1&&!guard?.paused()&&valid(p);
 const tell=(p,status)=>send(p,{status});
 function list(p){
   send(p,{games:Array.from(games,([id,g])=>[id,g.name,g.wave])});
 }
 function changed(){for(const a of admins)list(a)}
 function notifyWatch(g,on){
   if(g.coop)for(const p of g.coop.players)send(p,{ops54:{watch:on,source:!p.index}});
   else send(g,{watch:on});
 }
 function deliver(g,cmd,id){
   if(!g.coop){send(g,{cmd,id});return true}
   const r=g.coop;
   const ok=field54(r.game,cmd,(text,all)=>broadcast(r,{ops54:{text,all}}));
   if(ok&&cmd.op!=='drive')r.dirty=true;
   return ok;
 }
 function release(a){
   const g=a.target;
   if(g?.pilot===a){
     g.pilot=null;deliver(g,{op:'recall'});send(a,{pilot:false});
   }
 }
 function feedback(g,info){
   const a=g.pilot;
   if(!a)return;
   if(!info){
     if(Date.now()<g.grace)return;
     g.pilot=null;send(a,{pilot:false,status:'강림 종료'});return;
   }
   if(!Array.isArray(info)||info.length!==5||!info.every(Number.isFinite))return;
   g.grace=0;if(a.ws.bufferedAmount<16384)send(a,{pilot:true,info});
 }
 function sync(r,tick){
   if(!r.ops){
     const g=r.ops={gid:randomBytes(6).toString('hex'),coop:r,get ws(){return r.players[0]?.ws||{readyState:3}}};
     games.set(g.gid,g);
   }
   const g=r.ops,s=r.game.state,name='협동 · '+r.players.map(v=>v.name).join(' / ');
   if(g.wave!==s.wave||g.name!==name){g.name=name;g.wave=s.wave;changed()}
   if(g.pilot&&tick%6===0)feedback(g,signal54(r.game));
 }
 function control(a,m){
   const g=a.target;
   if(!g||g.gid!==m.target||g.pilot!==a||!live(g))return;
   if(m.op==='recall')return release(a);
   if(m.op==='drive'){
     if(![-1,0,1].includes(m.x)||![-1,0,1].includes(m.y))return;
     if((m.x||m.y)&&a.moveAt>Date.now())return;
     a.moveAt=Date.now()+65;deliver(g,{op:'drive',x:m.x,y:m.y});return;
   }
   if(a.castAt>Date.now()||typeof m.form!=='string'||typeof m.skill!=='string'||m.form.length>24||m.skill.length>24)return;
   a.castAt=Date.now()+220;
   if(!deliver(g,{op:'spell',form:m.form,skill:m.skill}))tell(a,'시전 중이거나 재사용 대기 중입니다.');
 }
 function watch(a,g){
   if(a.target!==g)release(a);
   const old=a.target;a.target=g;
   if(old&&old!==g&&!Array.from(admins).some(v=>v.target===old))notifyWatch(old,false);
   if(g)notifyWatch(g,true);
   send(a,{view:g?.gid||''});
 }
 function remove(p){
   clearInterval(p.refresh);
   if(admins.delete(p))watch(p,null);
   if(games.delete(p.gid)){
     for(const a of admins)if(a.target===p)watch(a,null);
     changed();
   }
 }
 async function verify(p){
   if(!live(p)||!p.key||!await canDirect(p.name)||!live(p))throw Error();
 }
 async function join(p,m){
   p.solo=true;p.key=typeof m.token==='string'?m.token:'';
   p.name=p.key?lookup(p.key)?.name:'손님';
   if(!p.name||!live(p))return p.ws.close(4001);
   p.ws.once('close',()=>remove(p));
   if(m.action==='director'){
     try{await verify(p)}catch{return p.ws.close(4003)}
     admins.add(p);list(p);
     p.refresh=setInterval(()=>verify(p).catch(()=>p.ws.close(4003)),60000);
   }else{
     p.gid=randomBytes(6).toString('hex');p.wave=0;
     games.set(p.gid,p);send(p,{ready:true});changed();
   }
 }
 function frame(p,buf){
   if(!p.gid||buf.length<30||Date.now()<p.nextFrame||buf.toString('latin1',0,4)!=='RIFF'||
      buf.toString('latin1',8,12)!=='WEBP')return;
   // Chromium may include an extended header and a color profile.
   let i=12;
   while(i+18<=buf.length&&['VP8X','ICCP'].includes(buf.toString('latin1',i,i+4))){
     const length=buf.readUInt32LE(i+4);
     i+=8+length+length%2;
   }
   if(i+18>buf.length||buf.toString('latin1',i,i+4)!=='VP8 '||
      buf.readUInt16LE(i+14)>384||buf.readUInt16LE(i+16)>384)return;
   if(i!==12){
     buf=Buffer.concat([buf.subarray(0,12),buf.subarray(i)]);
     buf.writeUInt32LE(buf.length-8,4);
   }
   p.nextFrame=Date.now()+(p.pilot?190:400);
   for(const a of admins)if(a.target===p&&live(a)&&a.ws.bufferedAmount<16384)
     a.ws.send(buf,{binary:true,compress:false});
 }
 async function handle(p,m){
   if(!live(p))return p.ws.close(4001);
   if(p.gid){
     if(m.failed&&p.pilot){send(p.pilot,{pilot:false,status:'본진 설치 후 강림할 수 있습니다.'});p.pilot=null;return}
     if(Object.hasOwn(m,'info')&&p.pilot&&!(p.nextInfo>Date.now())){p.nextInfo=Date.now()+135;feedback(p,m.info);return}
     if(m.rejected&&p.pilot)tell(p.pilot,'시전 중이거나 재사용 대기 중입니다.');
     if(Number.isSafeInteger(m.wave)&&m.wave>=0&&m.wave<100000&&p.wave!==m.wave&&!(p.nextWave>Date.now())){
       p.wave=m.wave;p.nextWave=Date.now()+1000;changed();
     }
     if(p.pending&&p.pending.id===m.receipt){
       const {admin}=p.pending;p.pending=null;
       if(admins.has(admin))tell(admin,p.name+' · '+(m.ok===true?'적용 완료':'적용 불가 · 전투 상태나 소환 공간을 확인하세요'));
     }
     return;
   }
   if(!admins.has(p))return;
   if(['drive','spell','recall'].includes(m.op))return control(p,m);
   if(m.op==='stop'){p.cancelled=true;return watch(p,null)}
   if(p.busy||Date.now()<p.nextAction&&!(m.op==='descend'&&p.target&&!p.target.pilot))return tell(p,'잠시 후 다시 눌러 주세요.');
   p.nextAction=Date.now()+300;
   p.cancelled=false;
   const all=m.op==='notice'&&m.target==='*';
   const g=games.get(m.target);
   if(!all&&!g)return tell(p,'진행 중인 판을 선택하세요.');
   let cmd;
   if(m.op==='notice'&&typeof m.text==='string'&&m.text.trim()&&m.text.length<=100)
     cmd={op:'notice',text:m.text.trim()};
   else if(m.op==='mob'&&typeof m.id==='string'&&m.id.length<=32&&[25,50,75,100].includes(m.strength)&&Number.isInteger(m.count)&&m.count>=1&&m.count<=10)
     cmd={op:'mob',id:m.id,count:m.count,strength:m.strength};
   else if(m.op==='module'&&Object.hasOwn(modules,m.id)&&!modules[m.id].retired41)cmd={op:'module',id:m.id};
   else if(m.op==='sky'&&typeof m.id==='string'&&m.id.length<=12&&[15,30,60].includes(m.duration))cmd={op:'sky',id:m.id,duration:m.duration};
   else if(m.op!=='watch'&&m.op!=='descend')return tell(p,'명령 값을 확인하세요.');
   p.busy=true;
   try{await verify(p)}catch{return p.ws.close(4003)}finally{p.busy=false}
   if(!admins.has(p))return;
   if(all){
     let count=0;
     for(const u of games.values())if(live(u)){deliver(u,{...cmd,all:true});count++}
     return tell(p,count+'개 전장에 공지를 보냈습니다.');
   }
   if(!live(g)||!games.has(g.gid))return tell(p,'종료된 전장입니다.');
   if(m.op==='watch')return watch(p,p.cancelled?null:g);
   if(m.op==='descend'){
     if(p.cancelled)return;
     if(g.pilot)return tell(p,'이미 강림 중인 전장입니다.');
     watch(p,g);g.pilot=p;g.grace=Date.now()+2300;
     if(!deliver(g,{op:'descend'})){g.pilot=null;return tell(p,'지금은 강림할 수 없습니다.')}
     send(p,{pilot:true,status:'강림 연결 중'});return;
   }
   if(g.coop)return tell(p,deliver(g,cmd)?'협동 전장 · 적용 완료':'전투 상태 또는 소환 공간을 확인하세요.');
   if(g.pending?.until>Date.now())return tell(p,'이전 명령의 응답을 기다려 주세요.');
   const id=randomBytes(6).toString('hex');
   g.pending={admin:p,id,until:Date.now()+5000};send(g,{cmd,id});
   setTimeout(()=>{if(g.pending?.id===id){g.pending=null;tell(p,'응답 지연 · 적용 여부를 확인하세요.')}},5000).unref();
 }
 return {join,handle,frame,valid,sync,remove,resume(g,p){
   if(g&&Array.from(admins).some(a=>a.target===g))send(p,{ops54:{watch:true,source:!p.index}});
 }};
}
