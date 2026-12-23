import {randomInt} from 'node:crypto';
// cost, hp, damage, speed, reach
const kits=[[2,60,12,23,12],[4,164,14,14,12],[3,38,14,18,65],[5,190,19,0,84]];
export function simulate(r){
 r.tick++;
 if(r.tick%15===0)for(const p of r.players)p.energy=Math.min(12,p.energy+1);
 const hits=[];
 for(const u of r.units){
   const [,hp,dmg,speed,range]=kits[u.kind],dir=u.side?-1:1;
   let gap=u.side?u.x-26:454-u.x,target=null;
   for(const v of r.units)if(v.side!==u.side&&v.lane===u.lane&&Math.abs(v.x-u.x)<gap){
     gap=Math.abs(v.x-u.x);target=v;
   }
   if(gap>range)u.x+=dir*speed/10;
   else if(u.next<=r.tick){
     u.next=r.tick+9;hits.push([target,1-u.side,dmg]);u.flash=target?.x??(u.side?26:454);
   }
   if(u.next-r.tick<8)delete u.flash;
 }
 for(const [v,side,amount] of hits)if(v)v.hp-=amount;else r.hp[side]=Math.max(0,r.hp[side]-amount);
 r.units=r.units.filter(v=>v.hp>0);
 if(r.hp.includes(0)||r.tick>=2400)r.end=r.hp[0]===r.hp[1]?'무승부':(r.hp[0]>r.hp[1]?'청팀':'홍팀')+' 승리';
}
export function arena(send,lookup){
 const rooms=new Map();
 function frame(r){
   for(const [i,p] of r.players.entries())if(p.ws.bufferedAmount<50000||r.end)send(p,{code:r.code,side:i%2,names:r.players.map(a=>a.name),energy:p.energy,hp:r.hp,units:r.units,tick:r.tick,end:r.end});
   if(r.end){rooms.delete(r.code);for(const p of r.players){p.duel=null;p.ws.close();}}
 }
 const timer=setInterval(()=>{for(const r of rooms.values())if(r.players.length===4){simulate(r);frame(r);}},100);timer.unref();
 function leave(p){
   const r=p.duel;if(!r)return;
   if(r.players.length===4)r.end='참가자 이탈 · 경기 종료';
   r.players=r.players.filter(a=>a!==p);p.duel=null;
   if(!r.players.length)rooms.delete(r.code);else frame(r);
 }
 function play(p,m){
   if(!p.duel){
     if(m.action!=='duel'||typeof m.code!=='string')return;
     const user=typeof m.token==='string'&&lookup(m.token);
     if(m.token&&!user)return send(p,{end:'다시 로그인하세요.'});
     let code=m.code;
     if(!code&&rooms.size<40){
       do code=String(randomInt(100000,1000000));while(rooms.has(code));
       rooms.set(code,{serial:0,players:[],units:[],hp:[600,600],tick:0,code});
     }
     const r=rooms.get(code);
     if(!r||r.players.length>=4||user&&r.players.some(v=>v.name===user.name))return send(p,{end:'코드와 인원, 중복 접속을 확인하세요.'});
     p.duel=r;p.logged=!!user;p.name=user?.name||'손님 '+(++r.serial);p.energy=7;r.players.push(p);frame(r);return;
   }
   const r=p.duel,{kind,lane}=m,side=r.players.indexOf(p)%2;
   if(r.players.length!==4||m.action!=='deploy'||![0,1,2].includes(lane)||![0,1,2,3].includes(kind)||p.energy<kits[kind][0])return;
   if(kind===3&&r.units.some(v=>v.kind===3&&v.side===side&&v.lane===lane))return;
   p.energy-=kits[kind][0];
   const x=kind===3?91:32;
   r.units.push({kind,lane,side,x:side?480-x:x,hp:kits[kind][1],max:kits[kind][1],next:0});
 }
 return {leave,play};
}
