import {crownBoss} from './frontier.js';
import {width,height,size,healthFloor,mutationPressure,bossTempo,index,loadouts,equipped} from './data.js';
const tau=2*Math.PI;
const disables=['freeze','root','stun','fear','charm'];
export function slowFactor(t){
 if(!(t.chill>0))return 1;
 if(!t.boss)return .6;
 return t.wave===30||t.wave===50||t.zone||t.march||t.id===-2?.9:.8;
}
// Return a multiplier so a resisted freeze stays part of the original hit.
export function inflict(t,kind,duration,source){
 if(disables.includes(kind)){
   if(t.boss)return kind==='freeze'?1.5:1;
   if(t.id<0)return 1;
   if(kind==='fear'){
     t.flee=Math.atan2(t.y-source.y,t.x-source.x);
   }
   if(kind==='fear'||kind==='charm'){t.wind=null;t.dash=0;}
 }
 t[kind]=Math.max(t[kind]||0,duration);
 return 1;
}
export function ageEffects(t,dt){
 for(const key of disables)if(t[key]>0)t[key]=t.boss?0:Math.max(0,t[key]-dt);
 if(t.chill>0)t.chill=Math.max(0,t.chill-dt);
 if(t.fracture>0)t.fracture=Math.max(0,t.fracture-dt);
}

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function turn(p,a,step){
 const t=Math.atan2(p.dy,p.dx);
 const angle=t+Math.max(-step,Math.min(step,Math.atan2(Math.sin(a-t),Math.cos(a-t))));
 p.dx=Math.cos(angle);p.dy=Math.sin(angle);
}
// Target the opposing roster in an arena, preserving the campaign target list.
function enemyTargets(s,u){
 return s.arena&&u.arenaTeam!=null?s.enemies.filter(v=>v.arenaTeam!==u.arenaTeam&&v.hp>0):[...s.buildings,...s.friends,s.hero,...(s.others||[])];
}
function lance42(b,dt,held,st){
 const s=b.state,h=s.hero,m=s.items,p=h.cursor;
 const ring=!!m.pilot,stream=ring||m.fizz42||m.milkFog;
 const lanes=1+(m.doubleShot?1:0)+(m.tripleShot?2:0)+(m.quadShot?3:0);
 if(stream){
   h.charge=0;h.burstLeft=0;
   if(ring?!p:!held){delete h.line42;h.lanceAt=0;return}
   if(s.time+1e-6<h.lanceAt)return;
   h.lanceAt=s.time+.1;
 }else{
   delete h.line42;
   if(!h.burstLeft){
     h.charge=held?Math.min(1,(h.charge||0)+dt/.9):0;
     if(h.charge>=.99999){h.burstLeft=6;h.charge=0;h.lanceAt=s.time;h.lanceAim=h.aim;}
   }
   if(!h.burstLeft||s.time+1e-6<h.lanceAt)return;
   h.burstLeft--;h.lanceAt=s.time+.09;
 }
 const a=stream?h.aim:h.lanceAim,r=m.giant?15:8;
 const power=st.damage*m.novaLance*(stream?(m.fizz42||m.milkFog?3.6:.85):1.35)*(ring?1+.25*(lanes-1):1);
 let first=null,nearest=Infinity;
 const hit=(v,d)=>{
   if(d<nearest){first=v;nearest=d}
   const bonus=(m.finish&&v.hp<=.35*v.maxHp?1+.8*m.finish:1)*(m.sniper&&d>120?1+.8*m.sniper:1)*(m.pin&&d<85?1+.45*m.pin:1);
   b.damage(h,v,power*bonus,true,'impact');
   if(m.ember||m.toxin)v.dotOwner=h.id;
   if(m.ember)v.burn=3;
   if(m.toxin)v.acid=5;
   if(m.gravity)inflict(v,'root',.35*m.gravity,h);
 };
 if(ring){
   delete h.line42;
   for(const group of [s.enemies,s.bases])for(const v of group)if(v.hp>0&&Math.abs(dist(v,p)-p.radius)<=r+(v.boss?16:10))hit(v,dist(v,h));
 }else{
   const lens=[];
   for(let j=0;j<lanes;j++){
     const dir=a+(j-(lanes-1)/2)*.16;
     lens.push(ray(b,h,dir,st.range*1.45,r,'#ff2457',power,false,h,false,hit,!!stream));
   }
   if(stream)h.line42={lens,r};
 }
 // One trigger per contact window regardless of intersecting beams or targets.
 if(first&&!(s.time+1e-6<h.proc42)){
   h.proc42=s.time+Math.max(.13,1/Math.max(.1,st.rate));
   if(m.nest)shards(b,first,st.damage*.36*m.nest,4,first.id);
   if(m.blast)for(const v of s.enemies)if(v!==first&&v.hp>0&&dist(first,v)<55)b.damage(h,v,power*.45*m.blast,true,'rift');
   volley(b,first);
 }
}
function ray(b,u,a,len,r,color,power,hostile=false,origin=u,through=false,onContact=null,quiet=false){
 const s=b.state,dx=Math.cos(a),dy=Math.sin(a);
 if(hostile&&u.boss&&r<19)r=Math.max(10,r*1.35);
 const candidates=hostile?enemyTargets(s,u):[...s.enemies,...s.bases];
 for(let d=0;!through&&d<len;d+=4){
   const x=Math.floor((origin.x+dx*d)/32),y=Math.floor((origin.y+dy*d)/32);
   if(!b.ground(x,y)){len=d;break;}
   if(hostile&&!(s.arena&&u.arenaTeam!=null)&&b.byCell.get(index(x,y))?.id>0){len=Math.min(len,d+21);break;}
 }
 for(const v of candidates){
   const x=v.x-origin.x,y=v.y-origin.y,t=x*dx+y*dy;
   if(v.hp>0&&t>=0&&t<=len&&Math.abs(x*dy-y*dx)<=r+(v.part?(v.side?21:35):9)){if(onContact)onContact(v,t);else b.damage(u,v,power,!hostile,'impact');}
 }
 if(quiet)return Math.round(len);
 if(color==='#dadada'&&u.boss==='static34')return;
 b.effects.push({kind:'beam',x:origin.x,y:origin.y,tx:origin.x+dx*len,ty:origin.y+dy*len,color,r,life:.18});
}
export function manualWeapons(b,dt,held){
 const s=b.state,h=s.hero,m=s.items;
 if(!m.novaLance&&!m.siegeDial&&!m.ionKite)return;
 const st=b.stats(),p=h.cursor;
 if(m.siegeDial&&p&&h.firing&&!held&&!(h.dialAt>s.time)&&b.shots.length<320){
   h.dialAt=s.time+.75;
   b.shots.push({x:p.x,y:p.y,dx:0,dy:0,impactTime:.45,warhead:true,r:8,color:'#ff9938',power:st.damage*3*m.siegeDial});
 }
 if(m.novaLance)lance42(b,dt,held,st);
 if(m.ionKite&&p&&!(h.wireAt>s.time)){
   h.wireAt=s.time+.21;
   ray(b,h,Math.atan2(p.y-h.y,p.x-h.x),dist(p,h)+6,6,'#57eaff',st.damage*.75*m.ionKite);
 }
}
export function volley(b,contact=null,charge=0){
 const s=b.state,h=s.hero,m=s.items,st=b.stats(),a=(contact?Math.atan2(contact.y-h.y,contact.x-h.x):h.aim)+(m.fizz42?(b.random()-.5)*.28:0)+(m.tilt?Math.sin(s.time*13)*.42:0)+(m.milkFog?(b.random()-.5)*1.22:0);
 const n=h.volley=(h.volley||0)+1;
 const color=m.amberSlug?'#ff9c26':m.toxin?'#bafd4c':m.ember?'#ff702e':m.frost?'#79efff':m.chain?'#ab89ff':m.guide?'#ff8ffc':m.seeker?'#6affbb':m.giant?'#ff9e45':m.laser?'#5ef5ff':'#ffc469';
 if(charge)st.damage*=1+7*charge*charge;
 const radius=Math.min(25,4+Math.round(charge*14)+(m.shortSun?5:0)+4*(m.giant||0)+(m.hammer?2:0));
 function shoot(angle,mul=1,opt={}){
   if(b.shots.length>=320)return;
   const crit=m.lucky&&b.random()<.2;
   b.shots.push({x:h.x,y:h.y,dx:Math.cos(angle),dy:Math.sin(angle),r:radius,color:crit?'#ffeb47':color,
     pierce:charge>.78?5:0,power:st.damage*mul*(m.amberSlug?1.5:1)*(crit?1+m.lucky:1),left:st.range,bounce:m.bounce||0,hits:[],travel:0,...opt});
   if(contact){
     const v=b.shots.at(-1);
     if(v.impactTime==null){v.x+=contact.x-h.x;v.y+=contact.y-h.y;v.hits.push(contact.id);}
   }
 }
 if(m.zip42&&n%3===0)for(const d of [-1,1])shoot(a+d*.25,1.3*m.zip42,{wave:-d,pierce:3,color:'#5dfff0'});
 if(m.comet42&&n%4===0){
   shoot(a,.8*m.comet42,{pierce:2,color:'#ffffcc'});
   shoot(a,1.9*m.comet42,{warhead:true,delay:.14,r:9,color:'#ff8a44'});
 }
 if(m.spore42&&n%5===0)for(let j=-1;j<=1;j++)shoot(a+j*.42,.95*m.spore42,{hunt:true,crystal:true,color:'#beff6a'});
 if(m.sting42&&n%6===0)for(let i=-4;i<=4;i++)shoot(a+i*.115,1.25*m.sting42,{delay:Math.abs(i)*.055,pierce:3,color:'#de9aff',r:5});
 if(m.pike41&&n%3===0)shoot(a,1.7*m.pike41,{electric:true,pierce:3,color:'#8cefff'});
 if(m.scout41&&n%3===0)for(const d of [-1,1])shoot(a+d*.26,.85*m.scout41,{hunt:true,delay:d<0?0:.16,color:'#b8ff74'});
 if(m.cleave41&&n%4===0)for(const d of [-1,1])shoot(a+d*.19,1.25*m.cleave41,{blade:true,bend:-d*.48,pierce:3,color:'#b695ff'});
 if(m.shatter41&&n%4===0)shoot(a,1.4*m.shatter41,{crystal:true,r:7,color:'#ff937b'});
 if(m.rail41&&n%5===0)ray(b,h,a,st.range*1.4,6,'#f2f6ff',st.damage*2.4*m.rail41);
 if(m.spear39&&n%3===0)ray(b,h,a,st.range*1.5,8,'#ffd569',st.damage*3.8*m.spear39);
 if(m.hunter39&&n%4===0)for(let i=0;i<4;i++)shoot(a+(i%2?1:-1)*.13,1.45*m.hunter39,{hunt:true,delay:i*.095,color:'#ffbe49'});
 if(m.drill39&&n%2===0)shoot(a,1.8*m.drill39,{r:7,pierce:5,drill39:true,color:'#ff834d'});
 if(m.twin39)for(const d of [-9,9])shoot(a,.7*m.twin39,{x:h.x-d*Math.sin(a),y:h.y+d*Math.cos(a),pierce:1,color:'#ffdd84'});
 if(m.needle39&&n%2===0)shoot(a,1.3*m.needle39,{hunt:true,color:'#87ffcf'});
 if(m.frost39&&n%4===0)for(const d of [-1,1])shoot(a+d*.31,1.1*m.frost39,{hunt:true,slowHit:true,color:'#75eaff'});
 if(m.hound39&&n%5===0)for(let i=-1;i<=1;i++)shoot(a+i*.4,.9*m.hound39,{hunt:true,pierce:2,color:'#d99aff'});
 const pair32=[-1,1],cold32={color:'#9bf6ff',slowHit:true};
 if(m.badTube&&n%3===0)shoot(a+(n%2?.27:-.27),.47);
 if(m.caseSnow&&n%5===0)shoot(a,.38,{crystal:true});
 if(m.backFlow&&n%4===0)shoot(a,.8,{recall32:true,pierce:4,color:'#a9f4ff'});
 if(m.mag32&&n%3===0)shoot(a,.75,{hunt:true});
 if(m.saw32&&n%3===0)for(const k of pair32)shoot(a+.35*k,.86,{blade:true,bend:-k*1.4,pierce:4});
 if(m.ghost32&&n%2===0)shoot(h.prevAim32??a,1.18,{delay:.21,pierce:1,color:'#ba9aff'});
 h.prevAim32=a;
 if(n%5===0&&(m.gravity32||m.void32))shoot(a,1.12,{pull32:true,void32:m.void32,r:9,color:'#bd74ff'});
 if(m.sky32&&n%4===0)for(let k=-1;k<=1;k++)shoot(a+k*.45,1.1,{bend:-k*2.4,pierce:2,color:'#ffcf66'});
 if(m.horn32&&n%6===0)ray(b,h,a,st.range*1.8,15,'#ff8665',st.damage*4);
 if(m.loop32&&n%4===0)for(const k of [-2,-1,1,2])shoot(a+k*.23,1.12,{x:h.x+k*21*Math.sin(a),y:h.y-k*21*Math.cos(a),pierce:3,color:'#84ffee'});
 if(m.hook32&&n%2===0)shoot(a-.6,.38,{bend:2.8});
 if(m.pin32&&n%4===0)shoot(a,.68,{r:2,pierce:4});
 if(m.toast32&&n%5===0)shoot(a+Math.PI,.9,{ignite:true});
 if(m.spark32&&n%4===0)shoot(a,.87,{electric:true});
 if(m.steps32&&h.moving&&n%3===0)for(const k of pair32)shoot(a+k*1.57,.81);
 if(m.rail32&&n%4===0)for(const k of pair32)ray(b,h,a,st.range,4,'#fea074',st.damage*1.35,false,{x:h.x+k*14*Math.sin(a),y:h.y-k*14*Math.cos(a)});
 if(m.sat32&&n%5===0)for(let j=1;j<=3;j++)shoot(a,.65,{delay:.11*j});
 if(m.brush32&&n%5===0)for(let j=-2;j<=2;j++)shoot(a+j*.28,.81,{venom:true,color:'#84ea95'});
 if(m.skip32&&n%3===0)shoot(a,.84,{bounce:3});
 if(m.cross32&&n%7===0)for(let j=0;j<7;j++)shoot(a+n*.15+j*tau/7,.82,{hunt:true,color:'#ffc781'});
 if(m.ink32&&n%4===0)shoot(a,.67,cold32);
 if(m.clock32&&n%6===0)for(let j=0;j<4;j++)shoot(a+j*tau/4,1.15,{blade:true,pierce:4});
 if(m.perma32&&n%5===0)shoot(a,1.2,{...cold32,icePool:true});
 if(m.fang32&&n%4===0)for(let j=1;j<=3;j++)shoot(a,.76,{...cold32,delay:.09*j,x:h.x+35*j*Math.cos(a),y:h.y+35*j*Math.sin(a),pierce:2});
 if(m.white32&&n%6===0)for(let j=-2;j<=2;j++)ray(b,h,a+j*.22,st.range,6,'#c0fcff',st.damage*1.33);
 if(m.pole32&&n%4===0)for(const k of pair32)shoot(a+k*.52,1.26,{...cold32,bend:-k*2.8,pierce:3});
 if(m.zero32&&n%8===0){
   ray(b,h,a,st.range*1.55,20,'#7effff',st.damage*5);
   for(const u of s.enemies)if(dist(h,u)<st.range*1.55&&Math.cos(Math.atan2(u.y-h.y,u.x-h.x)-a)>.97)inflict(u,'chill',2,h);
 }
 if(m.rustSeed&&n%3===0)shoot(a+.11,.56*m.rustSeed,{bounce:2,r:3,color:'#eb946b'});
 if(m.tailFin&&h.moving&&n%2===0)shoot(a+Math.PI,.66*m.tailFin,{slowHit:true,color:'#59fff1'});
 if(m.bitCrush&&n%5===0)ray(b,h,a,st.range,3,'#feca77',st.damage*m.bitCrush);
 if(m.mintFuse&&n%4===0)for(const k of [-1,1])shoot(a-k*.23,.8*m.mintFuse,{x:h.x-k*28*Math.sin(a),y:h.y+k*28*Math.cos(a),ignite:true,color:'#5fffdc'});
 if(m.sunLoop&&n%6===0)for(let i=0;i<6;i++)shoot(a+i*tau/6,.7*m.sunLoop,{bounce:1,color:'#ffbd50'});
 if(m.amberJaw&&!h.moving&&n%3===0)shoot(a,1.6*m.amberJaw,{pierce:3,r:10,color:'#ff9252'});
 if(m.ghostRail&&n%4===0)for(const k of [-1,1])ray(b,h,a,st.range*1.3,7,'#c38eff',st.damage*m.ghostRail*1.35,false,{x:h.x-19*k*Math.sin(a),y:h.y+19*k*Math.cos(a)});
 if(m.polarFan&&n%5===0)for(let k=-3;k<=3;k++)shoot(a+k*.19,.94*m.polarFan,{slowHit:true,pierce:2,color:'#63deff'});
 if(m.meteorVeil&&n%7===0)for(let k=-4;k<=4;k++)shoot(a,1.3*m.meteorVeil,{x:h.x-15*k*Math.sin(a),y:h.y+15*k*Math.cos(a),ignite:true,color:'#ff5081'});
 if(m.coronaArc&&n%4===0)for(let i=0;i<8;i++)ray(b,h,a+n*.067+i*tau/8,st.range*1.3,8,'#ffda6a',st.damage*m.coronaArc*1.6);
 if(m.jadeBloom&&n%5===0)for(let i=0;i<16;i++)shoot(a+i*tau/16,m.jadeBloom,{slowHit:true,bounce:2,color:'#83ffe0'});
 if(m.novaJaw&&n%3===0)for(const k of [-1,0,1])shoot(a+k*.17,1.7*m.novaJaw,{r:12,pierce:4,ignite:true,color:'#ff535e'});

 if(m.iceFork&&n%(m.frost?3:4)===0)
   for(const k of [-1,1])shoot(a+.24*k,.65*m.iceFork,{slowHit:true,pierce:2,color:'#95faff'});
 if(m.dawnBell&&n%6===0)for(let i=0;i<8;i+=m.iceFork?1:2)ray(b,h,a+n*.09+i*tau/8,st.range,5,'#ffbb86',st.damage*m.dawnBell);
 if(m.auroraRing&&n%7===0)for(let i=0;i<10;i++)shoot(a+i*tau/10,1.35*m.auroraRing,{slowHit:true,bounce:m.dawnBell?2:0,color:'#66ffbc'});
 if(m.wickPin&&n%3===0)shoot(a,.85*m.wickPin,{ignite:true,slow:1.7,left:115,color:'#ffa053'});
 if(m.shuttle&&n%2===0)shoot(a+(n%4?.15:-.15),.5*m.shuttle,{pierce:2,color:'#ede0ac'});
 if(m.brakeLamp&&!h.moving&&n%4===0)for(const d of [-.46,0,.46])shoot(a+Math.PI+d,.5*m.brakeLamp,{slowHit:true,color:'#fc7378'});
 if(m.reedPipe&&n%5===0)for(const slow of [.52,1.6])shoot(a,.8*m.reedPipe,{slow,color:'#d9f67a'});
 if(m.seam&&n%4===0)for(const k of [-2,-1,1,2])shoot(a-.19*k,.7*m.seam,{x:h.x-16*k*Math.sin(a),y:h.y+16*k*Math.cos(a),pierce:2,r:3,color:'#c0ffff'});
 if(m.firewalk&&h.moving&&n%3===0)for(const k of [-1,1])shoot(a+Math.PI+k*.33,.95*m.firewalk,{ignite:true,color:'#ff6a29'});
 if(m.hourglassGun&&n%6===0)for(let j=0;j<7;j++)shoot(a+(j-3)*.21,.55*m.hourglassGun,{delay:j*.06,slowHit:true,color:'#f5cf88'});
 if(m.pinWheel&&n%5===0)for(let j=0;j<4;j++)shoot(a+n*.08+j*tau/4,m.pinWheel,{pierce:3,color:'#69ffe1'});
 if(m.hailFront&&n%5===0){
   for(const k of [-1,1])shoot(a+k*.13,.7*m.hailFront,{freeze:true,color:'#88eeff'});
   shoot(a,1.3*m.hailFront,{warhead:true,delay:.22,color:'#a68fff'});
 }
 if(m.sunDialGun&&n%3===0)for(const k of [0,1])ray(b,h,n*tau/36+k*Math.PI,st.range,4,'#ffbc4a',st.damage*1.3*m.sunDialGun);
 if(m.beaconRain&&n%7===0)for(let j=1;j<=3;j++)shoot(a,1.3*m.beaconRain,{warhead:true,impactTime:.16*j+.15,x:h.x+j*65*Math.cos(a),y:h.y+j*65*Math.sin(a),color:'#ff9752'});
 if(m.petalStorm&&n%6===0)for(let j=0;j<6;j++)shoot(a+j*tau/6,m.petalStorm,{crystal:true,bend:.55,r:7,color:'#ff95e7'});
 if(m.coalMoon&&n%3===0)shoot(a,m.coalMoon,{bounce:3,freeze:!!m.frost,r:8,color:'#9576d8'});
 if(m.veilGun&&n%4===0)for(const k of [-2,-1,1,2])shoot(a+.3*k,m.veilGun,{bend:-.46*k,ignite:true,color:'#fe667c'});
 if(m.sinkBell&&n%6===0)for(let j=0;j<8;j++)shoot(a+j*tau/8,.65*m.sinkBell*(m.ember?1.5:1),{slowHit:true,ignite:!!m.ember,color:m.ember?'#ff895a':'#6cbeff'});
 if(m.riftLance&&n%4===0){
   ray(b,h,a,st.range*1.25,5,'#72ffda',st.damage*1.4*m.riftLance);
   for(const k of [-1,1])shoot(a+k*.23,m.riftLance,{knife:true,pierce:4,color:'#bfa0ff'});
 }
 if(m.eclipseGun&&n%5===0)for(let j=0;j<10;j++){
   const d=j*tau/10;
   shoot(d+Math.PI,.9*m.eclipseGun,{x:h.x+110*Math.cos(a)+84*Math.cos(d),y:h.y+110*Math.sin(a)+84*Math.sin(d),pierce:3,left:170,color:'#c77bff'});
 }
 if(m.gateAsh&&n%8===0)for(let j=0;j<10;j++)shoot(a+j*tau/10,1.35*m.gateAsh,j%2?{freeze:true,color:'#a7faff'}:{warhead:true,delay:.14,color:'#ff526c'});
 if(m.riftEye&&n%4===0)for(let i=-2;i<=2;i++)shoot(a+i*.22,.72,{pierce:3,color:'#c578ff'});
 if(m.orbitSaw)for(const side of [-1,1])shoot(a+.64*side,.7,{bend:-side*2,blade:true,pierce:2,color:'#ff8298'});
 if(m.lastLight&&n%3===0)for(let i=0;i<8;i++)ray(b,h,a+tau*i/8,st.range,5,'#ffce61',st.damage*1.4);
 if(m.husk&&n%4===0)for(const d of [-.32,.32])shoot(a+Math.PI+d,.4*m.husk,{bounce:2,color:'#eca578'});
 if(m.silt&&n%6===0)for(const d of [-.4,0,.4])shoot(a+d,.55*m.silt,{slowHit:true,color:'#79cfff'});
 if(m.dusk&&n%5===0)for(const k of [-1,1])shoot(a+k*1.57,.65*m.dusk,{blade:true,slow:.6,bend:k,color:'#b08aff'});
 if(m.tern&&n%4===0)for(const k of [-1,1])shoot(a-k*.24,m.tern,{x:h.x-22*k*Math.sin(a),y:h.y+22*k*Math.cos(a),pierce:2,color:'#c3ffea'});
 if(m.cometTail&&n%3===0)for(let j=0;j<3;j++)shoot(a,.55*m.cometTail,{delay:j*.11,ignite:true,color:'#ff734b'});
 if(m.plum&&n%8===0)for(let j=0;j<5;j++)shoot(a+j*tau/5,m.plum,{bend:1.5,r:7,color:'#ff97bb'});
 if(m.mirrorIce&&n%6===0)for(let j=0;j<4;j++)shoot(a+j*tau/4,m.mirrorIce,{freeze:true,r:8,color:'#80ffff'});
 if(m.flareGun&&n%5===0)shoot(a,2*m.flareGun,{warhead:true,impactTime:.48,x:h.x+130*Math.cos(a),y:h.y+130*Math.sin(a),color:'#ffa232'});
 if(m.bladeHalo&&n%4===0)for(let j=0;j<8;j++)shoot(a+j*tau/8,1.3*m.bladeHalo,{knife:true,pierce:6,color:'#ffe283'});
 if(m.polaris&&n%6===0)for(let j=0;j<6;j++)ray(b,h,a+j*tau/6,st.range,4,'#84faff',st.damage*1.5*m.polaris);
 if(m.compassGun&&n%6===0)for(let j=0;j<4;j++)shoot(j*tau/4,.7*m.compassGun,{pierce:2,color:'#fff099'});
 if(m.twinArc&&n%4===0)for(const k of [-1,1])shoot(a+.45*k,.85*m.twinArc,{bend:-k,color:'#80fff3'});
 if(m.kilnShot&&n%5===0)shoot(a,1.2*m.kilnShot,{ignite:true,r:10,color:'#ff6b22'});
 if(m.fogHorn&&n%7===0)for(let j=-1;j<=1;j++)shoot(a+j*.3,.45*m.fogHorn,{slowHit:true,color:'#88bcff'});
 if(m.glassBolt&&n%3===0)shoot(a,.6*m.glassBolt,{pierce:2,slow:1.7,r:3,color:'#deffff'});
 if(m.rearLamp)shoot(a+Math.PI,.35*m.rearLamp,{color:'#ff8899'});
 if(m.emberWheel&&n%10===0)for(let j=0;j<8;j++)shoot(a+j*tau/8,.8*m.emberWheel,{bend:1,ignite:true,color:'#ff8234'});
 if(m.linePulse&&n%5===0)for(const k of [-1,1])ray(b,h,a+k*Math.PI/2,st.range,3,'#68edf2',st.damage*m.linePulse);
 if(m.coldBell&&n%8===0)shoot(a,m.coldBell,{freeze:true,r:8,color:'#88ddff'});
 if(m.stoneSkip&&n%4===0)shoot(a,.7*m.stoneSkip,{bounce:2,r:6,color:'#deb684'});
 if(m.breachRay&&n%7===0)ray(b,h,a,st.range*1.6,5,'#ffae54',st.damage*1.8*m.breachRay);
 if(m.starSeed&&n%6===0)shoot(a,.75*m.starSeed,{crystal:true,color:'#dd98fa'});
 // Only a player's primary trigger advances counters. Fragments never recurse.
 const lanes=1+(m.doubleShot?1:0)+(m.tripleShot?2:0)+(m.quadShot?3:0);
 const hit=1+.2*['doubleShot','tripleShot','quadShot'].reduce((acc,k)=>acc+Math.max(0,(m[k]||0)-1),0);
 const focus=h.cursor||{x:h.x+Math.cos(a)*70,y:h.y+Math.sin(a)*70};
 const strike=(x,y,delay)=>shoot(0,1.45*m.bombshell,{x,y,delay,impactTime:.44,warhead:true,r:6,color:'#ff995c'});
 for(let i=0;i<lanes;i++){
   const offset=i-(lanes-1)/2,ang=a+offset*(lanes===2?.07:.15);
   if(m.ruby)ray(b,h,ang,st.range*1.34,m.giant?10:5,'#ff2753',st.damage*hit*1.28*m.ruby);
   if(m.razor){
     for(let j=0;j<(m.ruby?3:1);j++)shoot(ang,hit*m.razor*(j?.72:1),{knife:true,pierce:30,delay:j*.085,r:7,color:m.ruby?'#ff537c':'#b4f9ff'});
   }
   if(m.bombshell){
     if(m.mark)strike(focus.x-17*offset*Math.sin(a),focus.y+17*offset*Math.cos(a),i*.055);
     else shoot(ang,hit*m.bombshell,{warhead:true,slow:.78,r:7,color:'#ffad46'});
   }
   if(!contact&&!m.razor&&!m.bombshell&&!m.ruby)shoot(ang,hit,charge?{color:'#ffac53'}:{});
 }
 if(m.cadence&&n%5===0)shoot(a,3*m.cadence,{r:radius*3,color:'#f9a5ff'});
 const counts=h.setShots??={};
 for(const [key,,ids] of loadouts){
   if(!equipped(m,ids))continue;
   const round=counts[key]=(counts[key]||0)+1;
   if(key==='polaris31'&&round%8===0)for(let j=-1;j<=1;j++)shoot(a+j*.4,1.3,{seekFast:true,slowHit:true,color:'#9dfbff',left:st.range*1.45});
   if(key==='nine'&&round%9===0){
     for(let j=0;j<9;j++)shoot(a+j*tau/9,1.8,{nine:true,r:8,pierce:5,color:'#ffd95e'});
     b.floatText(h,'구성진','#ffd95e');
   }
   if(key==='lotus'&&round%4===0)for(let j=0;j<8;j++)shoot(j*tau/8,1.4,{x:focus.x,y:focus.y,blade:true,bend:1,r:9,pierce:7,color:'#ff5080'});
   if(key==='salvo'&&round%3===0)for(let j=0;j<4;j++)strike(focus.x+52*Math.cos(j*tau/4),focus.y+52*Math.sin(j*tau/4),.13*j);
   if(key==='swarm'&&round%2===0)for(let j=-1;j<=1;j++)shoot(a+j*.85,1.3,{seekFast:true,color:'#befe79',left:st.range*1.6});
   if(key==='winter'&&round%5===0){
     b.effects.push({kind:'burst',color:'#91fbff',r:145,x:h.x,y:h.y,life:.23});
     for(const u of [...s.enemies,...s.bases])if(u.hp>0&&dist(u,h)<145)b.damage(h,u,st.damage*inflict(u,'freeze',1.2,h),true,'arc');
   }
   if(key==='sun'&&round%6===0)for(let j=0;j<8;j++)ray(b,h,a+j*tau/8,st.range*1.2,6,'#ffb546',st.damage*1.35);
 }
 const front=m.lure||m.needleRain||h.role==='tracker'?b.nearest(h,[...s.enemies,...s.bases],st.range):null;
 if(front){
   const angle=Math.atan2(front.y-h.y,front.x-h.x);
   if(m.lure||h.role==='tracker')shoot(angle,.65*((m.lure||0)+(h.role==='tracker'?1:0)),{color:m.lure&&m.orbit&&n%5===0?'#ff8cdb':'#85ff98',charm:!!(m.lure&&m.orbit&&n%5===0)});
   if(m.needleRain&&n%6===0)for(let i=0;i<5;i++)shoot(angle,.66*m.needleRain,{delay:i*.07,color:'#74d5ff',r:3});
 }
 if(m.sunwheel&&n%5===0)for(let i=0;i<16;i++)shoot(n+i*tau/16,.45*m.sunwheel,{delay:(i%2)*.13,bend:i%2?1:-1,color:i%2?'#ff855c':'#ffd855'});
 if(m.phalanx&&n%3===0)for(let i=-2;i<=2;i++)shoot(a,.7*m.phalanx,{x:h.x-i*11*Math.sin(a),y:h.y+i*11*Math.cos(a),pierce:3,color:'#ffb774'});
 if(m.petals&&n%4===0)for(let i=-3;i<=3;i++)shoot(a+i*.44,.6*m.petals,{delay:.22,color:'#fc8bd1',bend:i*.25});
 if(m.iris&&n%8===0)for(let i=0;i<(m.laser?8:4);i++)ray(b,h,a+i*tau/(m.laser?8:4),st.range,4,'#fc8aff',st.damage*m.iris);
 if(m.drum&&n%7===0){
   b.effects.push({kind:'burst',r:100,life:.24,x:h.x,y:h.y,color:'#ffd16b'});
   for(const t of s.enemies)if(t.hp>0&&dist(t,h)<100){
     if(m.nova)inflict(t,'fear',1.6,h);
     b.damage(h,t,55*m.drum,true,'impact');
   }
 }
 if(m.reverse&&n%3===0)ray(b,h,a+Math.PI,st.range*1.7,4,'#ffda76',st.damage*1.5*m.reverse);
 if(m.embershot)shoot(a,.55*m.embershot,{ignite:true,slow:.55,color:'#ff6c34',r:6});
 if(m.scissor)for(const k of [-1,1])shoot(a-k*.23,.8*m.scissor,{x:h.x-k*19*Math.sin(a),y:h.y+k*19*Math.cos(a),pierce:2,color:'#84ffe1'});

 const pair=[-1,1];
 const aimList=m.relay||m.eclipseRay||m.tide||m.graveMoth||m.whiteGrave||m.stormDebt?[...s.enemies,...s.bases]:[];
 const lock=b.nearest(h,aimList,st.range+60);
 // Contract attacks only trigger on a direct shot, never from fragments.
 if(m.rustNail&&n%3===0)shoot(a,1.1,{pierce:4,r:3,slow:1.75,color:'#d79162'});
 if(m.widowThread&&n%2===0)for(const k of pair)shoot(a,.5,{wave:k*1.3,color:'#c09dff'});
 if(m.blindSpot)shoot(a+Math.PI,.65,{freeze:true,color:'#7cdaff'});
 if(m.ashPipe&&n%4===0)for(let j=-2;j<=2;j++)shoot(a+.3*j,.65,{left:105,ignite:true,color:'#ff9248'});
 if(m.bentCoin&&n%3===0)for(const k of pair)shoot(a+.43*k,.8,{bounce:4,color:'#ffe08c'});
 if(m.forkTongue)for(const k of pair)shoot(a+.53*k,.63,{bend:-k*.87,venom:true,color:'#c4ff44'});
 if(m.chainedHand&&n%2===0)for(const k of pair)shoot(a+k*tau/4,.88,{knife:true,pierce:3,color:'#e382ad'});
 if(m.graveMoth&&lock&&n%4===0)for(let j=-1;j<=1;j++)shoot(Math.atan2(lock.y-h.y,lock.x-h.x)+j*.29,.85,{charm:true,r:7,color:'#ff8bdd'});
 if(m.coldWake&&h.moving){
   h.wakeCount=(h.wakeCount||0)+1;
   if(h.wakeCount%2===0)shoot(a,1.65,{impactTime:.66,warhead:true,r:8,color:'#7ffaff'});
 }
 if(m.tollGate&&n%5===0)for(const k of [-2,-1,1,2])ray(b,h,a,st.range,5,'#ffdc96',st.damage*1.2,false,{x:h.x-22*k*Math.sin(a),y:h.y+22*k*Math.cos(a)});
 if(m.spoolGun&&n%4===0)for(let j=0;j<6;j++)shoot(a+j*tau/6,.75,{delay:.055*j,electric:true,color:'#a8a7ff'});
 if(m.stillLung&&!h.moving)ray(b,h,a,st.range,5,'#d5fff9',st.damage*1.15);
 if(m.wolfHour&&h.moving)for(const k of pair)shoot(a+k*.56,.85,{hunt:true,knife:true,r:6,color:'#c983ef'});
 if(m.lostEcho){
   if(h.echoOrigin)shoot(h.echoOrigin.a,.78,{x:h.echoOrigin.x,y:h.echoOrigin.y,warhead:true,color:'#fa9170'});
   h.echoOrigin={a,x:h.x,y:h.y};
 }
 if(m.blackSnow&&n%5===0)for(let j=0;j<12;j++)shoot(a+j*tau/12,.75,{freeze:true,bend:1,delay:.03*j,color:'#86dfff'});
 if(m.stingClock&&n%13===0)for(let j=0;j<39;j++){
   const layer=Math.floor(j/13);
   shoot(a+j*tau/13+layer*.16,.8,{delay:layer*.15,pierce:1,color:['#ffce73','#ff744d','#ff4479'][layer]});
 }
 if(m.splinterSun&&n%3===0)shoot(a,1.8,{r:15,ignite:true,crystal:true,color:'#ff8442'});
 if(m.redTide&&n%3===0)for(let j=-3;j<=3;j++)ray(b,h,a+j*.245,st.range*1.2,6,'#ff395a',st.damage*1.45);
 if(m.whiteGrave&&n%6===0||m.stormDebt&&n%4===0){
   const close=aimList.filter(t=>t.hp>0&&dist(h,t)<=st.range).sort((u,v)=>dist(h,u)-dist(h,v)).slice(0,5);
   close.forEach((t,i)=>{
     if(m.whiteGrave&&n%6===0)shoot(a,2.2,{x:t.x,y:t.y,impactTime:.21+i*.11,warhead:true,r:9,color:'#ffeedd'});
     if(m.stormDebt&&n%4===0)ray(b,h,Math.atan2(t.y-h.y,t.x-h.x),st.range,5,'#bc92ff',st.damage*2.5);
   });
 }
 if(m.mirrorCourt&&n%2===0)for(let j=-3;j<=3;j++){
   const d=a+j*.18;
   shoot(d+Math.PI,.7,{x:h.x+st.range*.82*Math.cos(d),y:h.y+st.range*.82*Math.sin(d),pierce:3,color:'#b9ffff'});
 }
 if(m.thornSaint&&n%4===0)for(let j=0;j<6;j++)shoot(a+j*tau/6,.82,{knife:true,crystal:true,r:6,color:'#caef71'});
 if(m.openJaw)for(const j of [-1,0,1])shoot(a+j*.43,.55,{warhead:true,left:Math.min(95,st.range),r:7,color:'#ff7145'});
 if(m.loom)for(const i of m.wavegun?[-2,-1,1,2]:pair)shoot(a+.08*i,.52*m.loom,{wave:i,color:i>0?'#ff75c4':'#65fff7'});
 if(m.sickle&&(n%2===0||m.returner||h.role==='reaper'&&h.hp<h.maxHp/2))shoot(a,1.45*m.sickle,{r:12,pierce:10,bend:n%2?.4:-.4,blade:true,color:'#d3baff'});
 if(m.relay&&lock&&n%(h.role==='oracle'&&!h.moving?2:3)===0){
   for(const t of [lock,m.chain&&b.nearest(h,aimList.filter(v=>v!==lock),st.range+60)])if(t)ray(b,h,Math.atan2(t.y-h.y,t.x-h.x),st.range+60,3,'#83feff',st.damage*m.relay);
 }
 if(m.fuse&&n%(h.role==='pyro'?2:4)===0)for(let i=-2;i<=2;i++)if(m.blast||Math.abs(i)<2)shoot(a+i*.28,.86*m.fuse,{ignite:true,color:'#ff9440'});
 for(const k of pair){
   if(m.orbit&&(m.satellite||h.role==='nomad'&&h.moving||k===(n%2?1:-1)))shoot(a,.6*m.orbit,{x:h.x+k*29*Math.cos(s.time*4),y:h.y+k*29*Math.sin(s.time*4),color:'#fe94ff'});
   if(m.duet&&(m.echo||n%2===0))shoot(a,.62*m.duet,{x:h.x-16*k*Math.sin(a),y:h.y+16*k*Math.cos(a),color:'#fef690'});
   if(h.role==='wardenX'&&n%5===0)ray(b,h,a+k*.45,st.range,3,'#ffd981',st.damage);
   if(m.tide&&n%3===0)shoot(a+Math.PI+k*.35,m.tide,{seekFast:true,color:'#66cfff'});
   if(m.wick&&(m.ember||n%4===0))shoot(a+k*.76,.46*m.wick,{ignite:true,color:'#ff6741'});
 }
 if(m.quasar&&n%6===0)for(let i=-2;i<=2;i++)if(m.laser||Math.abs(i)<2)ray(b,h,a+i*.35,st.range*1.4,7,'#ff366e',st.damage*1.7*m.quasar);
 if(m.prismBomb&&n%3===0)shoot(a,m.prismBomb,{crystal:true,r:10,color:'#7ffffa'});
 if(m.rivet&&n%5===0)for(let i=-3;i<=3;i++)shoot(a+i*.16,.72*m.rivet,{left:st.range*(m.lens?1:.5),r:3});
 if(m.skip)shoot(a+.19*(n%2?1:-1),.5*m.skip,{bounce:3,r:m.bounce?10:4,color:'#69dbfa'});
 if(m.quakeShot&&n%5===0){
   const rad=m.gravity?195:115;
   b.effects.push({kind:'burst',r:rad,life:.24,x:h.x,y:h.y,color:'#ebacff'});
   for(const t of s.enemies)if(t.hp>0&&dist(t,h)<rad){
     if(m.hammer)inflict(t,'stun',1,h);
     b.damage(h,t,st.damage*3*m.quakeShot,true,'impact');
   }
 }
 if(m.spindle&&n%(m.pulse?4:7)===0)for(let i=0;i<12;i++)shoot(a+i*tau/12,.64*m.spindle,{bend:1,delay:i*.04,color:'#fd78ef'});
 if(m.ricochetX&&n%2===0)shoot(a,m.ricochetX,{electric:true,pierce:2,color:'#a9ffff'});
 for(const [mod,count,gap] of [['snowbell',m.frost?12:8,6],['compass',m.cross?8:4,3]])if(m[mod]&&n%gap===0)for(let j=0;j<count;j++)shoot(a+tau*j/count,.65*m[mod],{freeze:mod==='snowbell',color:mod==='snowbell'?'#8dffff':'#ffde65'});
 if(m.eclipseRay&&lock&&n%7===0)for(let i=0;i<4;i++)ray(b,lock,i*tau/4,130,m.giant?10:4,'#e066ff',st.damage*.65*m.eclipseRay);
 if(m.tooth&&n%3===0)shoot(a,m.tooth,{slow:1.7,pierce:m.needle?5:0,r:3});
 if(m.raincoat&&n%5===0)for(let i=0;i<(m.guide?9:5);i++)shoot(Math.PI/2,.7*m.raincoat,{x:h.x+110*Math.cos(a)+(i%5-2)*18,y:h.y+110*Math.sin(a)-60,delay:i*.055,left:135,color:'#79b8ff'});
 if(m.haloShot)for(let i=0;i<6;i++)shoot(a+n*.25+i*tau/6,.36*m.haloShot,{color:'#ffe291',r:3});
 for(const k of pair){
   if(m.fork)shoot(a+k*.45,.68*m.fork,{bend:-k,color:'#feeab4'});
   if(m.helix)shoot(a,.58*m.helix*(m.fork?2:1),{wave:k,pierce:4,color:k>0?'#69ffc3':'#bf8bff'});
   if(m.mirrorShot)shoot(a+Math.PI+k*.42,.72*m.mirrorShot,{color:'#6b9eff'});
   if(m.duel)shoot(a,.55*m.duel,{x:h.x+Math.sin(a)*k*10,y:h.y-Math.cos(a)*k*10});
 }
 if(m.cannonball&&n%3===0)shoot(a,2.3*m.cannonball,{r:14,slow:.62,pierce:8,color:'#ff8453'});
 if(m.lace)shoot(a+(n%2?.32:-.32),m.lace,{color:'#ffaaff'});
 if(m.kiln&&n%(m.ember?3:5)===0)for(let i=-2;i<=2;i++)shoot(a+i*.33,.7*m.kiln,{ignite:true,color:'#ff582f'});
 if(m.spear&&n%2===0)shoot(a,1.3*m.spear,{left:st.range*2,pierce:6,slow:1.45,color:'#ffff56'});
 if(m.metronome&&n%3===0)shoot(a,2*m.metronome,{delay:.25,r:7,color:'#bbdaff'});
 if(m.trap&&n%4===0)for(let i=-1;i<=1;i++)shoot(a+i*.45,.7*m.trap,{slowHit:true,color:'#b8fcff'});
 if(m.comet&&n%(m.laser?4:6)===0)for(let i=-1;i<=1;i++)ray(b,h,a+i*.36,st.range*1.6,3,'#82baff',st.damage*m.comet);

 if(m.laser){
   const r=Math.min(16,(3+m.laser)*(m.giant?2:1));
   ray(b,h,a,st.range,r,'#32f6ff',st.damage*.65*m.laser);
   if(m.bounce)ray(b,h,a+Math.PI,st.range,r,'#32f6ff',st.damage*.65*m.laser);
 }
 for(const k of [-1,1]){
   if(m.echo)shoot(a+k*.22,m.lens?1.3:1);
   if(m.wavegun)shoot(a,.62*m.wavegun,{wave:k});
   if(m.cross)shoot(a+k*Math.PI/2,.65*m.cross);
   if(m.fan)for(const j of [1,2])shoot(a+k*.29*j,.4*m.fan,{left:st.range*(m.guide?1:.5)});
 }
 if(m.burst)for(let j=1;j<=Math.min(2,m.burst);j++)shoot(a,.85,{delay:.09*j});
 if(m.back)shoot(a+Math.PI,.8*m.back);
 if(m.sprint&&h.moving)shoot(a,.55*m.sprint,{x:h.x-13*Math.sin(a),y:h.y+13*Math.cos(a)});
 if(m.nova&&n%(m.burst?3:4)===0)for(let i=0;i<12;i++)shoot(i*tau/12,.65*m.nova);
 if(m.vortex)for(let i=0;i<(m.satellite?4:2);i++)shoot(n*.63+i*tau/(m.satellite?4:2),.6*m.vortex);
 if(m.satellite){
   const moon={x:h.x+23*Math.cos(s.time*3),y:h.y+23*Math.sin(s.time*3)};
   shoot(a,m.satellite,moon);
   if(m.laser)ray(b,moon,a,st.range,3,'#49ffbc',st.damage*.55*m.satellite);
 }
 if(m.flare&&n%6===0)shoot(a,3*m.flare,{r:radius*3,color:'#ff4b28'});
}
// One broad phase per group of queries. Keep target order for ties and piercing.
// Index only targets that stay still throughout this group of queries.
export function localTargets(list,radius,queries){
 if(list.length<24||queries<10)return ()=>list;
 const bins=[],empty=[];
 for(const u of list){
   const l=Math.max(0,(u.x-radius)>>7),r=(u.x+radius)>>7;
   const top=Math.max(0,(u.y-radius)>>7),bottom=(u.y+radius)>>7;
   for(let y=top;y<=bottom;y++)for(let x=l;x<=r;x++)(bins[y*64+x]??=[]).push(u);
 }
 return (p,reach)=>reach>radius||p.x<0||p.y<0?list:bins[(p.y>>7)*64+(p.x>>7)]||empty;
}
export function advance(b,dt,extra=false){
 const owner=b.state.hero,r=owner.lastRift,ice=owner.spire47;
 if(ice&&ice.at<=b.state.time){
   delete owner.spire47;
   if(owner.hp>0&&b.state.items.spire47)for(const u of b.state.enemies.concat(b.state.bases)){
     if(u.hp>0&&dist(ice,u)<=60)b.damage(owner,u,36*inflict(u,'freeze',.6,owner),true,'iceHit47');
   }
 }
 if(r){
   if(!b.state.items.riftMaker||!Number.isFinite(r.ticks)||b.state.time-r.born>=2)delete owner.lastRift;
   else if(owner.hp>0&&r.ticks<4&&b.state.time>=r.born+.35*r.ticks){
     r.ticks++;let hits=0;
     for(const t of b.state.enemies)if(t.hp>0&&dist(t,r)<=44){
       if(r.ticks===1&&!t.boss&&!t.part&&!t.royal&&t.id>0&&!(t.voidAt45>b.state.time)){
         const loss=Math.min(t.hp*.1,Math.max(0,t.hp-healthFloor(t,b.state.time)));
         t.voidAt45=b.state.time+5;t.hp-=loss;b.credit(owner,loss);
         if(loss>0)b.floatText(t,+loss.toFixed(1),'#bf87ff');
       }
       b.damage(owner,t,7,true,'rift');if(++hits===6)break;
     }
   }
 }
 if(owner.pool32){
   const z=owner.pool32;
   if(z.until<b.state.time)delete owner.pool32;
   else if(z.next<=b.state.time){
     z.next=b.state.time+.35;b.effects.push({kind:'burst',x:z.x,y:z.y,life:.38,r:65,color:'#82faff'});
     for(const u of b.state.enemies)if(dist(u,z)<65)inflict(u,'chill',.6,owner);
   }
 }
 if(owner.hp>0){
   const kit=b.state.items,now=b.state.time;
   if(kit.dew33&&owner.moving&&!(owner.due33>now)){owner.due33=now+1.4;owner.pool32={x:owner.x,y:owner.y,until:now+1.4,next:0};}
   if((kit.mask33||kit.wisp33||kit.kite33)&&!(owner.wing33>now)){
     owner.wing33=now+.81;
     const t=b.nearest(owner,b.state.enemies.concat(b.state.bases),245);
     if(t)for(const [id,off] of [['wisp33',-24],['mask33',24],['kite33',Math.floor(now/.81)%2?34:-34]]){
       if(!kit[id]||b.shots.length>=310)continue;
       const x=owner.x+off,y=owner.y-21,a=Math.atan2(t.y-y,t.x-x),mode=id==='mask33'?Math.floor(now/4)%3:-1;
       b.shots.push({x,y,dx:Math.cos(a),dy:Math.sin(a),left:290,hits:[],travel:0,r:5,power:b.stats().damage*(id==='wisp33'?.52:.82),color:['#a9ffcc','#ff974a','#f09fff'][mode]||'#99dfff',hunt:mode===0,ignite:mode===1,crystal:mode===2,pierce:id==='kite33'?4:1});
     }
   }
 }
 if(extra&&!b.shots.length)return;
 const s=b.state,m=s.items,h=s.hero,targets=s.enemies.concat(s.bases),stats=b.stats(),speed=stats.velocity,stBoost=stats.boost;
 const candidates=localTargets(targets,64,b.shots.length);
 if(!extra)for(const t of targets){
   if(t.burn>0||t.acid>0||t.shock45>0){
     const mult=(t.burn>0&&t.acid>0?2:1)*(t.id===-2?1-b.shield():1);
     const tick=(key,dps,color,offset,who)=>{
       if(!(t[key]>0))return;
       const life=t[key],end=Math.max(0,life-dt),floor=healthFloor(t,s.time);
       const loss=Math.max(0,Math.min(t.hp-floor,dps*(life-end)));
       t.hp-=loss;t[key]=end;b.credit({owner:who},loss);
       const id=key+'Sum45';t[id]=(t[id]||0)+loss;
       if(end<1e-6||t.hp<=0||t[id]>=dps*.5-1e-6&&dps>0){
         if(t[id]>=.05&&b.effects.length<(s.rules.coop?45:100))b.floatText({x:t.x+offset,y:t.y-10},+t[id].toFixed(1),color);
         t[id]=0;
       }
     };
     tick('burn',6*(m.ember||1)*mult,'#ff7840',-15,t.dotOwner);
     tick('acid',4*(m.toxin||1)*mult,'#a6fa46',15,t.dotOwner);
     tick('shock45',4,'#ffe24c',0,t.sparkOwner45);
   }
   ageEffects(t,dt);
 }
 function detonate(p){
   const r=m.blast?68:42;
   b.effects.push({kind:'burst',x:p.x,y:p.y,r,life:.24,color:'#ff9245'});
   for(const t of targets)if(t.hp>0&&dist(t,p)<r+9)b.damage(h,t,p.power*1.65,true,'impact');
   if(m.ruby)for(let j=0;j<4;j++)ray(b,p,j*tau/4,95,3,'#ff364f',p.power*.52);
   if(m.nest)shards(b,p,p.power*.45,6,-999);
   p.dead=true;
 }
 for(const p of b.shots){
   if(p.delay>0){p.delay-=dt;continue;}
   if(p.impactTime!=null){p.impactTime-=dt;if(p.impactTime<=0)detonate(p);continue;}
   if(p.recall32&&p.travel>stats.range*.47)p.returning=true;
   if(p.returning)turn(p,Math.atan2(h.y-p.y,h.x-p.x),10);
   else{
     if(m.guide&&h.firing)turn(p,h.aim,dt*7*m.guide);
     if(m.seeker||p.hunt){
       const t=b.nearest(p,targets.filter(v=>!p.hits.includes(v.id)),m.sprint?300:150);
       if(t)turn(p,Math.atan2(t.y-p.y,t.x-p.x),dt*(p.seekFast||p.hunt?18:6)*(m.seeker||1));
     }
     if(p.bend)turn(p,Math.atan2(p.dy,p.dx)+p.bend*dt*2,1);
     if(p.wave)turn(p,Math.atan2(p.dy,p.dx)+dt*10*p.wave*Math.cos(p.travel/24),1);
   }
   const travel=Math.min(speed*dt*(p.slow||1),p.left),steps=Math.ceil(travel/6);
   // A shot can only reach targets inside this swept square, even after bouncing.
   const limit=travel+p.r+(s.throne?36:12),pool=candidates(p,limit);
   let nearby=pool;
   if(steps>1&&pool.length>40){
     nearby=[];
     for(const t of pool)if(Math.abs(t.x-p.x)<=limit&&Math.abs(t.y-p.y)<=limit)nearby.push(t);
   }
   for(let j=0;j<steps;j++){
     const x=p.x+p.dx*travel/steps,y=p.y+p.dy*travel/steps;
     if(!b.ground(Math.floor(x/32),Math.floor(y/32))){
       if(p.bounce-- > 0){
         if(!b.ground(Math.floor(x/32),Math.floor(p.y/32)))p.dx*=-1;else p.dy*=-1;
         p.left+=95;continue;
       }
       p.dead=true;break;
     }
     p.x=x;p.y=y;p.travel+=travel/steps;
     if(p.returning&&dist(h,p)<9){p.dead=true;break;}
     for(const t of nearby){
       const radius=p.r+(t.part?(t.side?21:35):10);
       if(t.hp<=0||Math.abs(t.x-x)>radius||dist(t,p)>radius||p.hits.includes(t.id))continue;
       if(p.warhead){p.dead=true;break;}
       const power=p.power*(p.drill39&&t.boss?2:1)*(1+(p.travel<85?.45*(m.pin||0):0))*(1+(t.chill>0?.6*(m.icepick||0)*(m.frost?2:1):0))*(1+(p.travel>=(m.needle?60:120)?.8*(m.sniper||0):0))*
         (1+.3*(m.drillbit||0)*p.hits.length)*(1+(t.hp/t.maxHp<=.35?.8*(m.finish||0):0));
       const bonus=p.freeze?inflict(t,'freeze',.85,h):1;
       if(p.charm)inflict(t,'charm',2.4,h);
       if(p.slowHit||p.freeze)inflict(t,'chill',3,h);
       if(m.gravity)inflict(t,'root',.35*m.gravity,h);
       b.damage(h,t,power*bonus,true,'impact');
       if(p.pull32){
         p.pull32=false;
         for(const v of s.enemies)if(!v.boss&&v.hp>0&&dist(v,t)<92)b.move(v,(t.x-v.x)*.28,(t.y-v.y)*.28);
         if(p.void32&&b.shots.length<320)b.shots.push({x:t.x,y:t.y,impactTime:.25,warhead:true,r:10,power:stats.damage*1.52});
       }
       if(p.icePool){p.icePool=false;h.pool32={x:t.x,y:t.y,until:s.time+2,next:0};}
       if(t.hp<=0&&!t.boss&&!p.fragment&&(m.powder32||m.snow32)&&!(h.pop32>s.time)){
         h.pop32=s.time+.22;
         if(m.snow32)shards(b,t,stats.damage*.45,6,t.id);
         if(m.powder32){
           b.effects.push({kind:'burst',x:t.x,y:t.y,r:54,life:.23,color:'#ff9955'});
           for(const v of s.enemies)if(v.hp>0&&dist(v,t)<54)b.damage(h,v,stats.damage*.65,true,'rift');
         }
       }
       if(p.freeze&&m.split&&!p.iceChip){
         const angle=Math.atan2(p.dy,p.dx);
         for(const k of [-1,1])if(b.shots.length<320)b.shots.push({
           x:t.x,y:t.y,dx:Math.cos(angle+k*.7),dy:Math.sin(angle+k*.7),power:power*.48,left:110,r:4,
           color:'#99edff',bounce:0,hits:[t.id],travel:0,fragment:true,freeze:true,iceChip:true
         });
       }
       if(p.crystal)shards(b,t,p.power*.52,m.nest?12:7,t.id);
       if(p.electric)ray(b,t,Math.atan2(p.dy,p.dx),120,3,'#8cefff',p.power*(m.chain?1:.5));
       if(m.ember||p.ignite||m.toxin||p.venom)t.dotOwner=h.id;
       if(m.ember||p.ignite)t.burn=3;

       if(m.coinShot&&b.random()<(m.drill?.5:.25))s.ore+=b.share(4*m.coinShot);
       if(m.nest&&!p.fragment)shards(b,t,p.power*.36*m.nest,4,t.id);
       if(m.toxin||p.venom)t.acid=5;
       if(m.toxin&&m.auger)inflict(t,'fracture',4,h);
       if(m.blast){
         const radius=m.gravity?80:50;
         for(const other of targets)if(other!==t&&other.hp>0&&dist(t,other)<radius){
           const previousHP=other.hp,floor=healthFloor(other,s.time);other.hp-=(other.id===-2?1-b.shield():1)*power*.45*m.blast*stBoost*(other.fracture>0?1.2:1);
           if(floor)other.hp=Math.max(other.hp,floor);
           b.credit(h,Math.min(previousHP,previousHP-other.hp));
           if(m.toxin)inflict(other,'acid',5,h);
         }
         b.effects.push({kind:'burst',x:t.x,y:t.y,r:radius,life:.24});
       }
       p.hits.push(t.id);
       if(p.hits.length> (m.prism||0)+(m.drillbit||0)+(p.pierce||0)){p.dead=true;break;}
     }
     if(p.dead)break;
   }
   p.left-=travel;
   if(p.warhead&&(p.dead||p.left<=0)){detonate(p);continue;}
   if((p.left<=0||p.dead&&p.knife)&&(m.returner||p.knife)&&!p.returning&&(!p.dead||p.knife)){
     p.dead=false;p.returning=true;p.left=dist(h,p)+40;p.hits=[];
     if(m.returner&&m.ember){p.power*=1.5;p.color='#ff5629';p.ignite=true;}
     p.power*=p.knife?1+(m.returner||0):m.returner;
   }
 }
 b.shots=b.shots.filter(p=>!p.dead&&p.left>0);
}

// A shuffled rotation lives on the simulation side. Only the current tell
// and the active disguise need to reach a remote renderer.
export const fluxMoves='blink spiral echo ring beam fan fork cross cage tide swarm dash trample seekers pillars doubles collapse ramMask eyeMask waspMask scythe hourglass minefield pinwheel'.split(' ');
function nextFace(b,u){
 if(u.repeatMove)return u.repeatMove;
 if(u.cycle===1)return 'blink';
 if(!u.deckIndex||!u.faceOrder){
   const pool=u.cycle===2?fluxMoves.slice(1):fluxMoves.slice();
   for(let i=pool.length-1;i>0;i--){
     const k=Math.floor(b.random()*(i+1));[pool[i],pool[k]]=[pool[k],pool[i]];
   }
   if(pool[0]===u.lastMove)pool.reverse();
   u.faceOrder=pool;
   u.deckIndex=0;
 }
 const name=u.faceOrder[u.deckIndex++];
 if(u.deckIndex===u.faceOrder.length)u.deckIndex=0;
 return name;
}
function fluxTell(b,u,t,type,phase){
 const a=u.aim,s=b.state;
 u.lastMove=type;
 u.mask=({ramMask:'ram',eyeMask:'eye',waspMask:'wasp'})[type]||null;
 const repeat=!!u.repeatMove;
 u.repeatMove=null;
 const wind=(kind,time,opts={})=>u.wind={type:kind,left:time,time,len:410,...opts};
 if(type==='blink'){
   for(let i=0;i<16;i++){
     const d=tau*(i/16+b.random()),x=Math.floor((t.x+165*Math.cos(d))/32)*32+16,y=Math.floor((t.y+165*Math.sin(d))/32)*32+16;
     if(b.passable(x>>5,y>>5)&&(!u.home||u.march||dist({x,y},u.home)<530))return wind(type,.82,{x,y});
   }
   return wind('fan',.83);
 }
 if(type==='trample'||type==='dash'||type==='ramMask'){
   if(!repeat)u.chainLeft=type==='ramMask'?1:2;
   if(u.chainLeft>0){u.chainLeft--;u.repeatMove=type;}
   if(type==='trample')return wind('stomp',repeat?.85:1.12,{points:[[t.x,t.y]],r:54});
   return wind('dash',repeat?.55:.88,{len:type==='ramMask'?255:180});
 }
 if(type==='pillars'||type==='minefield'){
   const points=[[t.x,t.y]];
   for(let j=0;j<6;j++){
     const d=a+j*tau/6+(phase?.32:0);
     points.push([Math.round(t.x+96*Math.cos(d)),Math.round(t.y+96*Math.sin(d))]);
   }
   return wind(type,1.32,{points,r:type==='pillars'?34:28});
 }
 if(type==='eyeMask')return wind('beam',1.12,{rays:[-.74,-.37,0,.37,.74]});
 if(type==='doubles'||type==='collapse'){
   const points=[],count=type==='doubles'?3:12;
   for(let j=0;j<count;j++){
     const d=a+tau*j/count,r=type==='doubles'?150:202;
     points.push([Math.round(t.x+r*Math.cos(d)),Math.round(t.y+r*Math.sin(d))]);
   }
   return wind(type,1.14,{points,x:t.x,y:t.y});
 }
 if(['seekers','waspMask','hourglass','scythe','pinwheel'].includes(type))return wind(type,.92);
 return null;
}
function resolveFace(b,u,w){
 const s=b.state,angle=u.aim;
 function bolt(x,y,d,speed,color,extra={}){
   if(s.bolts.length<400)s.bolts.push({x,y,dx:Math.cos(d),dy:Math.sin(d),speed,left:450,power:u.power*.55,color,...extra});
 }
 if(w.type==='vanish'){
   for(let i=0;i<3;i++)for(let j=0;j<16;j++)bolt(u.x,u.y,angle+j*tau/16+i*.13,110+i*15,'#ff85de',{delay:i*.26});
 }else if(['stomp','pillars','minefield'].includes(w.type)){
   const targets=enemyTargets(s,u);
   for(const [x,y] of w.points){
     const kind=w.type==='stomp'?'heel':w.type==='pillars'?'pillar':'burst';
     b.effects.push({kind,x,y,r:w.r,life:kind==='burst'?.25:.34,color:'#ff9963'});
     for(const v of targets)if(v.hp>0&&(v.x-x)**2+(v.y-y)**2<=w.r*w.r)b.damage(u,v,u.power*1.4,false,'impact');
     if(w.type==='minefield')for(let j=0;j<3;j++)bolt(x,y,angle+j*tau/3,100,'#ff9565',{left:155});
   }
 }else if(w.type==='doubles'||w.type==='collapse'){
   for(const [x,y] of w.points){
     const d=Math.atan2(w.y-y,w.x-x);
     if(w.type==='doubles')for(let i=-2;i<=2;i++)bolt(x,y,d+i*.3,130,'#dd8aff');
     else bolt(x,y,d,106,'#a6f6ff',{left:360});
   }
 }else if(w.type==='seekers'){
   for(let i=0;i<12;i++)bolt(u.x,u.y,angle+i*tau/12,89,'#b8ff8f',{homeTime:1.65,power:u.power*.28,left:315});
 }else if(w.type==='waspMask'){
   for(let i=-3;i<=3;i++)for(let j=0;j<2;j++)bolt(u.x,u.y,angle+i*.21+j*.1,164,'#fff179',{delay:j*.32});
 }else if(w.type==='hourglass'){
   for(const k of [-1,1])for(let j=-5;j<=5;j++)bolt(u.x,u.y,angle+(k<0?Math.PI:0)+j*.13,122,'#ffcb71',{turnRate:-j*.18});
 }else if(w.type==='scythe'){
   for(const k of [-1,1])for(let j=0;j<9;j++)bolt(u.x,u.y,angle+k*(1.1+j*.09),153,'#f892dc',{turnRate:-k*1.46,delay:j*.065});
 }else if(w.type==='pinwheel'){
   for(let i=0;i<4;i++)for(let j=0;j<6;j++)bolt(u.x,u.y,angle+i*tau/4+j*.16,125,'#88caff',{delay:j*.13});
 }else return false;
 return true;
}

// No queued hits. Each volley travels from its own visible origin.
export function imperialCast(u,t,choice){
 const late=u.stage===2;
 const script=u.side<0?'fan fork spiral ring':u.side>0?'beam ring fan fork':
   u.boss==='umbra'?(late?'mill lattice harvest rose mill harvest lattice braid':'harvest mill lattice rose braid'):
   late?'maw zigzag petals braid prism vortex weave lattice rose scissors':
   'maw petals court braid prism vortex scissors';
 const cards=script.split(' '),cast=choice||cards[u.cycle++%cards.length];
 const time=cast==='maw'?1.42:cast==='mill'?1.16:cast==='harvest'?1.08:cast==='lattice'?1:late?.74:.98;
 const w=u.wind={type:cast,time,left:time,cast,len:540};
 if(cast==='maw'){
   const dx=Math.cos(u.aim),dy=Math.sin(u.aim);
   w.len=Math.min(dx>0?(width*size-u.x)/dx:dx<0?-u.x/dx:Infinity,dy>0?(height*size-u.y)/dy:dy<0?-u.y/dy:Infinity);
 }
 if(cast==='maw'||cast==='mill'){
   w.type='beam';w.rays=cast==='maw'?[0]:[0,tau/4,tau/2,tau*.75];w.width=cast==='maw'?39:12;
 }else if(cast==='lattice'){
   w.x=Math.round(t.x);w.y=Math.round(t.y);w.gap=late?60:72;
 }else if(cast==='harvest')w.distance=Math.min(265,Math.max(68,Math.hypot(t.x-u.x,t.y-u.y)*.78));
 return w;
}
function royalVolley(b,u,w){
 const s=b.state,late=u.stage===2,a=u.aim,v=late?176:143;
 const fire=(d,speed,more={})=>{
   if(s.bolts.length<400)s.bolts.push({x:u.x,y:u.y,dx:Math.cos(d),dy:Math.sin(d),speed,left:545,power:u.power*.64,color:u.tint,...more});
 };
 switch(w.cast){
 case 'maw':
   u.sweep=3;u.cool=3.65;u.mawLen=w.len;u.pulseAt=s.time+.1;
   ray(b,u,a,w.len,w.width,'#ff103a',u.power*2.4,true,u,true,v=>b.damage(u,v,u.power*2.4,false,v.type==='hero'?'maw53':'impact'));
   b.effects.push({kind:'burst',x:u.x,y:u.y,r:90,life:.25,color:'#ff2453'});
   break;
 case 'mill':
   u.sweep=late?2.6:2.12;u.spin=u.cycle%2?-1:1;u.cool=u.sweep+.38;
   for(const d of w.rays)ray(b,u,a+d,w.len,w.width,'#ff1249',u.power*.52,true);
   u.pulseAt=s.time+.075;break;
 case 'lattice':
   for(let i=-5;i<=5;i++){
     const offset=i*w.gap,sign=i%2?1:-1;
     fire(sign===1?0:Math.PI,u.boss==='umbra'?360:v,{x:w.x-sign*310,y:w.y+offset,left:625,color:'#ff4d77'});
     fire(sign*tau/4,u.boss==='umbra'?360:v,{x:w.x+offset,y:w.y-sign*310,left:625,color:'#ffbc59'});
   }break;
 case 'harvest':
   fire(a,215,{r:20,split:w.distance,children:late?32:22,color:'#ff1644',power:u.power*1.5});break;
 case 'prism':
   for(let i=-3;i<=3;i++)fire(a+i*.37,v,{r:10,split:132,children:6,color:'#ffa362'});break;
 case 'court':
   if(u.part==='head'){
     u.retreat=s.time+6;
     b.floatText(u,'옥좌 수호대','#ffc47b');
   }
   for(let i=0;i<4&&s.enemies.length<210;i++)if(b.spawn({x:u.x,y:u.y},'enemies',['heavy','caster','gyro','runner'][i],i)){
     const guard=s.enemies.at(-1);guard.wave=u.wave;guard.hp=guard.maxHp=Math.round(u.maxHp*.016);guard.retainer=u.id;
   }
   break;
 case 'petals':case 'braid':case 'zigzag':case 'vortex':case 'weave':case 'rose':case 'scissors':{
   const [arms,n,step,bend]={
     petals:[7,9,.055,.42],braid:[4,16,.103,.63],zigzag:[6,14,.094,0],
     vortex:[5,16,.135,.87],weave:[8,10,.07,.7],rose:[10,7,.052,.24],scissors:[2,28,.094,.52]
   }[w.cast];
   for(let i=0;i<arms;i++)for(let j=0;j<n;j++){
     const side=(i%2&&w.cast!=='vortex')?-1:1;
     const theta=a+i*tau/arms+side*step*(j-n/2);
     fire(theta,v*(.64+.68*j/n),{turnRate:bend*side*(w.cast==='weave'&&j%2?-1:1),
       zig:w.cast==='zigzag'?side:0,color:side<0?'#ff9e52':'#ff315f'});
   }break;
 }
 default:return false;
 }
 return true;
}
export function hostile(b,u,target,dt){
 const s=b.state,from=s.bolts.length,units=s.enemies.length;
 if(u.scar37?.end<=s.time)delete u.scar37;
 if(u.storm37<=s.time)delete u.storm37;
 const action=castHostile(b,u,target,dt);
 for(let i=from;i<s.bolts.length;i++){
   const p=s.bolts[i];
   if(s.arena&&u.arenaTeam!=null)p.arenaTeam=u.arenaTeam;
   if(u.finalForm||u.part){
     p.royal=true;
     if(u.boss!=='flux'&&!p.timed33)p.delay=0;
   }
 }
 if(s.arena&&u.arenaTeam!=null)for(let i=units;i<s.enemies.length;i++)s.enemies[i].arenaTeam=u.arenaTeam;
 return action;
}
const staticRows37=[[-3,3],[-6,4],[-7,6],[-5,7],[-8,5],[-7,7],[-5,8],[-6,6],[-4,7],[-6,4],[-3,5],[-2,2]];
function staticGround37(x,y){
 const row=staticRows37[Math.floor(y/10)+6],col=Math.floor(x/10);
 return row&&col>=row[0]&&col<=row[1];
}
function cracks37(w){
 const paths=[],ice=w.special==='rift',count=ice?3:6;
 for(let i=0;i<count;i++){
   const a=w.a+(ice?0:i*tau/count),dx=Math.cos(a),dy=Math.sin(a);
   let x=w.x,y=w.y;
   if(ice){x-=dx*210+dy*(i-1)*105;y-=dy*210-dx*(i-1)*105;}
   const path=[[x,y]];
   for(let j=0;j<(ice?14:6);j++){
     const offset=((j*31+i*11+w.seed*7)%19-9)*1.9;
     x+=dx*30-dy*offset;y+=dy*30+dx*offset;path.push([x,y]);
     if(j%4===2){const sign=j%8===2?1:-1;paths.push([[x,y],[x+dx*14-dy*26*sign,y+dy*14+dx*26*sign],[x+dx*41-dy*38*sign,y+dy*41+dx*38*sign]]);}
   }
   paths.push(path);
 }
 return paths;
}
const sets37={anvil42:['anvil42',null,'slag42',null],moth42:['wing42',null,'shard42',null],reef42:['reef42',null,'ink42',null],winterStar:[null,'rift',null,'whiteout','hail',null],omega:['trident38',null,'corona38','heel','scatter38',null,'loom38',null],abyss:['cinder38',null,'slag38',null,null],heart:['pulse37','valves',null,'echo37'],dawn:['choir',null,'halo38','dawnfall',null,'wings38',null],gauntlet:['claw',null,'quake37'],eclipse:[null,'quake37',null,null,'bite'],umbra:[null,'crescent','redMoon38',null,'eclipse37',null,'horns38',null,null],static34:[null,null,null,'scan',null,'cut',null,null,'dropout',null]};
function plan37(u,t,n,late){
 const seq=sets37[u.boss],pick=seq?.[(n-1)%seq.length],k=pick==='claw'&&!(u.side<0)?'quake37':pick;
 if(!k)return false;
 const time=(late?.86:1.07)+(['rift','quake37','dawnfall'].includes(k)?.18:0);
 u.wind={special:k,type:k,x:Math.round(t.x),y:Math.round(t.y),a:u.aim+(k==='rift'?Math.PI/2:0),seed:n,late,len:520,time,left:time};
 return true;
}
function strike37(b,u,w){
 const s=b.state,k=w.special,a=w.a,x=w.x,y=w.y,late=w.late;
 const shoot=(ox,oy,d,v,delay,color,extra={})=>{
   if(s.bolts.length>=370)return;
   s.bolts.push({x:ox,y:oy,dx:Math.cos(d),dy:Math.sin(d),speed:v,left:560,power:u.power*.61,delay,color,timed33:true,...extra});
 };
 const ring=(ox,oy,n,offset,v,t,c,extra)=>{for(let i=0;i<n;i++)shoot(ox,oy,offset+i*tau/n,v,t,c,extra)};
 const hit=(test,p)=>{for(const v of enemyTargets(s,u))if(v.hp>0&&test(v))b.damage(u,v,u.power*p,false,'impact')};
 u.cool=late?.59:.85;
 if(['rift','quake37','claw','heel','bite','dawnfall'].includes(k))u.scar37={...w,end:s.time+(k==='rift'?1.65:.58)};
 if(k==='anvil42'){
   for(const side of [-1,1])for(let j=-3;j<=3;j++)if(j!==side){
     const ox=x+side*174,oy=y+j*40;
     shoot(ox,oy,side>0?Math.PI:0,late?224:188,side>0?.34:0,'#ff9a5c',{left:350});
   }
 }else if(k==='slag42'){
   for(let j=0;j<3;j++)ring(u.x,u.y,8,a+j*.26,123+j*31,j*.27,j===1?'#ffdb74':'#fa7044',{r:8});
 }else if(k==='wing42'){
   for(const side of [-1,1])for(let i=0;i<(late?9:7);i++)
     shoot(u.x+side*36,u.y-8,a+side*(.3+i*.13),185,i*.086,'#a5f9ff',{turnRate:-side*1.08});
 }else if(k==='shard42'){
   for(let j=-2;j<=2;j++)shoot(u.x,u.y,a+j*.52,136,Math.abs(j)*.09,'#7acaff',{children:4,split:122,r:7});
 }else if(k==='reef42'){
   for(let j=0;j<14;j++){
     if(j%7===0||j%7===1)continue;
     const d=j*tau/14+w.seed;
     shoot(x+191*Math.cos(d),y+191*Math.sin(d),d+Math.PI+.44,146,j%2*.28,'#e59aff',{left:355,turnRate:.37});
   }
 }else if(k==='ink42'){
   for(let j=0;j<8;j++)for(let d=-1;d<=1;d++)shoot(u.x,u.y,a+d*2.094+j*.195,132+j*9,j*.11,'#ff7ebf',{zig:d||1});
 }else if(k==='rift'||k==='quake37'){
   const paths=cracks37(w);
   hit(v=>paths.some(path=>path.slice(1).some(([ex,ey],i)=>{
     const [sx,sy]=path[i],dx=ex-sx,dy=ey-sy,f=Math.max(0,Math.min(1,((v.x-sx)*dx+(v.y-sy)*dy)/(dx*dx+dy*dy)));
     return Math.hypot(v.x-sx-dx*f,v.y-sy-dy*f)<15;
   })),1.38);
   if(late)for(const path of paths)if(path.length>3)ring(...path.at(-1),5,a,136,.16,u.tint);
 }else if(k==='whiteout'){
   u.storm37=s.time+3.4;
   for(let i=0;i<6;i++)for(let j=-6;j<=6;j++)if(Math.abs(j-((i*2+w.seed)%7-3))>1)shoot(x-290,y+j*36,.11,late?246:204,i*.45,'#ccfbff');
 }else if(k==='hail'){
   for(let i=0;i<4;i++)ring(x+Math.cos(i*tau/4)*165,y+Math.sin(i*tau/4)*165,9,a+i*.2,144,i*.22,'#85eaff',{turnRate:.51});
 }else if(k==='claw'||k==='heel'||k==='bite'){
   hit(v=>Math.hypot(v.x-x,v.y-y)<55,1.65);
   if(k==='heel')for(let i=0;i<3;i++)ring(x,y,13,a+i*.23,138+i*21,i*.32,'#ff7539');
   if(k==='bite')for(let i=0;i<26;i++){const d=i*tau/26;shoot(x+230*Math.cos(d),y+230*Math.sin(d),d+Math.PI+.29,182,0,'#ffc177',{left:245})}
   if(k==='claw')for(let i=-2;i<=2;i++)for(let j=0;j<4;j++)shoot(x+i*31,y-70,Math.PI/2+i*.18,174,j*.13,'#ff9675');
 }else if(k==='trident38'){
   // Three staggered streams with a moving opening between the outer arms.
   for(let i=0;i<(late?15:11);i++)for(let j=-1;j<=1;j++){
     const angle=a+j*.59+.4*Math.sin(i*.48);
     shoot(u.x,u.y,angle,160+25*(j+1),i*.105,['#ff3026','#110c19','#ff9524'][j+1],{r:j?5:7});
   }
 }else if(k==='corona38'){
   for(let j=0;j<3;j++)ring(u.x,u.y,late?20:16,a+j*.2,146+j*17,j*.37,['#ff9125','#110c19','#ff2535'][j],{turnRate:j===1?-.53:.33});
 }else if(k==='scatter38'){
   for(let i=-3;i<=3;i++)shoot(u.x,u.y,a+i*.42,148,Math.abs(i)*.09,i%2?'#ff3c26':'#110c19',{r:8,children:late?7:5,split:126+38*(i&1)});
 }else if(k==='loom38'){
   for(let j=0;j<(late?5:4);j++)for(let i=-6;i<=6;i++){
     if(Math.abs(i-((j*2+2)%7-3))<=1)continue;
     shoot(u.x,u.y,a+i*.19,176,j*.29,['#ff8b19','#ff2038','#110c19'][j%3],{turnRate:j%2?.19:-.19});
   }
 }else if(k==='cinder38'){
   for(let i=0;i<(late?10:7);i++)for(let j=-2;j<=2;j++)
     shoot(u.x,u.y,a+j*.52+(i%2?.22:0),126+12*i,i*.15,i%2?'#ffcf67':'#e94721');
 }else if(k==='slag38'){
   for(let i=0;i<(late?11:8);i++)shoot(u.x,u.y,a+i*tau/(late?11:8),128,i%2*.36,'#ff6522',{children:4,split:110+20*(i%3),r:7});
 }else if(k==='halo38'){
   for(let j=0;j<3;j++)for(let i=0;i<18;i++)if((i+j)%6!==0)
     shoot(u.x,u.y,a+i*tau/18,148+j*18,j*.39,j===1?'#fffef0':'#ffdf65',{turnRate:(j-1)*.4});
 }else if(k==='wings38'){
   for(const d of [-1,1])for(let j=0;j<(late?5:4);j++)for(let i=0;i<5;i++)
     shoot(u.x+48*d,u.y-18,a+d*(.13+i*.17+j*.08),168,j*.26,i%2?'#fff9cc':'#ffe257',{turnRate:-d*.65});
 }else if(k==='redMoon38'){
   for(let j=0;j<3;j++)ring(u.x,u.y,late?22:17,a+j*.16,134+20*j,j*.44,j===1?'#ffc4ce':'#ee113c',{turnRate:j===1?.62:-.42});
 }else if(k==='horns38'){
   for(let j=0;j<(late?10:7);j++)for(const d of [-1,1])for(let i=0;i<3;i++)
     shoot(u.x+d*32,u.y-23,a+d*(1.26-j*.18+i*.35),188,j*.145,i===1?'#ff899c':'#ff143d',{turnRate:-d*.33});
 }else if(k==='pulse37'||k==='echo37'){
   for(let i=0;i<10;i++)ring(u.x,u.y,k==='echo37'?3:5,a+i*(k==='echo37'?-.36:.23),110+(i%3)*48,i*.115,i%2?'#ff5599':'#ffbfac',{turnRate:i%2?.27:-.27});
 }else if(k==='valves'){
   for(const d of [-1,1])for(let i=0;i<12;i++)shoot(u.x+52*d,u.y,a+d*(i-6)*.124,184,i*.08,'#ff456a',{zig:d});
 }else if(k==='dawnfall'){
   for(let i=-2;i<=2;i++){const ox=x+i*91,oy=y+(i%2)*61;
    hit(v=>Math.hypot(v.x-ox,v.y-oy)<34,1.1);b.effects.push({kind:'pillar',x:ox,y:oy,r:31,life:.35});}
 }else if(k==='choir'){
   for(let j=-4;j<=4;j++)for(let i=0;i<3;i++)shoot(x+55*j,y-215,Math.PI/2-j*.115+i*.07,162,i*.31,'#ffed9f',{turnRate:.29});
 }else if(k==='scan'){
   for(let j=-7;j<=7;j++)if(Math.abs(j)>1)for(const d of [-1,1])shoot(x+j*32,y+245*d,-d*Math.PI/2,195,d===1?.54:0,'#fafafa',{quill:true,age34:j*.12});
 }else if(k==='cut'){
   for(let i=0;i<7;i++)ring(u.x,u.y,7,a+i*.17,190,i*.124,i%2?'#eeeef7':'#a1b7c2',{quill:true,age34:i*.15,turnRate:i%2?-.43:.43});
 }else if(k==='dropout'){
   for(let i=0;i<32;i++){const d=i*tau/32;shoot(x+225*Math.cos(d),y+225*Math.sin(d),d+Math.PI+.37,155,i%2*.32,'#ffffff',{quill:true,age34:i*.21,left:310})}
 }else if(k==='eclipse37'){
   for(let i=0;i<30;i++){
     const d=tau*i/30;if(i%10<2)continue;
     shoot(x+190*Math.cos(d),y+190*Math.sin(d),d+Math.PI+.72,165,i%3*.15,'#ff2045',{blade:true,turnRate:.53,left:420});
   }
 }else if(k==='crescent'){
   for(let i=-8;i<=8;i++)for(const d of [-1,1])shoot(u.x,u.y,a+i*.135+d*.48,162,d>0?.33:0,'#ff3156',{turnRate:d*1.3,blade:true});
 }
}

// Rebuild peripheral puddles from the compact center, angle and count on each client.
function pools41(x,y,seed,count,visit){
 visit(x,y);
 for(let i=0;i<count-1;i++){
   const d=seed*.73+tau*i/(count-1);
   visit(Math.round(x+194*Math.cos(d)),Math.round(y+162*Math.sin(d)));
 }
}
function mirrorSites48(x,y,seed,n,visit){
 visit(x,y);
 for(let i=1;i<n;i++){
   const a=seed*.73+(i-1)*Math.PI;
   visit(Math.round(x+129*Math.cos(a)),Math.round(y+113*Math.sin(a)));
 }
}
function onMirror48(v,sites){
 for(const [x,y] of sites)if(Math.abs(x-v.x)/48+Math.abs(y-v.y)/36<=1)return true;
 return false;
}
function spill41(u,x,y,time,count,seed){
 const z=u.spills41??=[];
 z.push([Math.round(x),Math.round(y),seed%9,count,Math.round(time*1000)+8200]);
 while(z.length>3)z.shift();
}
function archiveCast34(u,t,choice){
 const late=u.stage===2;
 const script=late?['rush','rush','rush','graves40','fan','fault','pool','tomb']:['fan','pool','fault','tomb','pool','fan','fault'];
 const k=choice||script[u.cycle++%script.length],time=k==='rush'?.56:late?.91:1.18;
 const w=u.wind={type:k,archive:true,time,left:time,len:k==='rush'?265:520,x:t.x,y:t.y};
 if(k==='fan'){w.mirrors48=late?3:2;w.seed48=u.cycle%9}
 if(k==='pool'){w.count41=late?8:6;w.seed41=u.cycle%9;}
 if(k==='tomb'){
   w.a=u.aim+Math.PI/2;
   w.x-=100*Math.cos(w.a);w.y-=100*Math.sin(w.a);
 }
}
// Each 880 ms cycle leaves 340 ms to cross the beam safely.
function faultOn38(u){return u.sweep>0&&(u.sweep-.001)%0.88<.54}
function archiveHit34(b,u,w){
 const s=b.state,late=u.stage===2;
 if(w.type==='rush'){
   u.dash=w.len/350;u.cool=.08;return;
 }
 if(w.type==='graves40'){
   u.graves40={start:Math.round(s.time*1000),next:0,tiles:[]};
   u.cool=5.25;return;
 }
 if(w.type==='fault'){
   u.sweep=late?3.18:2.30;u.pulseAt=s.time;u.cool=u.sweep+.49;return;
 }
 if(w.type==='tomb'){
   ray(b,u,w.a,200,21,'#efacff',u.power*1.5,true,w,true);
   u.fall34={x:w.x,y:w.y,a:w.a,end:s.time+.42};
 }
 if(w.type==='fan'&&w.mirrors48&&!s.arena){
   u.mirror48=[Math.round(w.x),Math.round(w.y),w.seed48,w.mirrors48,Math.round(s.time*1000)+9000];
 }
 if(w.type==='pool'||w.type==='tomb'){
   const x=w.type==='pool'?w.x:w.x+100*Math.cos(w.a),y=w.type==='pool'?w.y:w.y+100*Math.sin(w.a);
   spill41(u,x,y,s.time,w.count41||(late?5:3),w.seed41??u.cycle);
 }
 if(w.type==='rushEnd'&&late)spill41(u,u.x,u.y,s.time,3,u.cycle);
 if(w.type==='fan'||w.type==='rushEnd'){
  const n=w.type==='rushEnd'?16:late?38:26;
  for(let j=0;j<n&&s.bolts.length<360;j++){
   const a=u.aim+tau*(j+.5)/n;
   s.bolts.push({x:u.x,y:u.y,dx:Math.cos(a),dy:Math.sin(a),speed:160,left:520,power:u.power*.62,color:j%2?'#82ffed':'#ff81b8',quill:true,age34:j%2*.42,r:5});
  }
 }
}
function castHostile(b,u,target,dt){
 const pace=u.boss?(b.state.rules.ultra?1.3:1)*(1+mutationPressure(b.state.rules)/250):1;
 const tempo=(u.finalForm?bossTempo(b.state.rules.players):1)*pace;
 // Cooldown is decremented by tick. Scale telegraphs and recovery, not projectile counts.

 const s=b.state;
 if(u.type==='boneBlade')return false;

 if(u.sweep>0){
   u.sweep-=dt;
   if(u.boss==='static34'){
     const mark=s.arena?target:b.nearest(u,[s.hero,...(s.others||[])].filter(v=>v.hp>0),520)||target;
     if(mark){const delta=Math.atan2(mark.y-u.y,mark.x-u.x)-u.aim,limit=dt*Math.min(u.stage===2?.61:.47,91/Math.max(1,Math.hypot(mark.y-u.y,mark.x-u.x)));
       u.aim+=Math.max(-limit,Math.min(limit,Math.atan2(Math.sin(delta),Math.cos(delta))));}
     if(!faultOn38(u))u.pulseAt=s.time;
     else if(s.time>=u.pulseAt){
       ray(b,u,u.aim,520,23,'#dadada',u.power*.32,true,u,true);
       u.pulseAt=s.time+.18;
     }
     return true;
   }
   if(u.boss==='eclipse'&&u.mawLen){
     if(u.sweep>0&&s.time>=u.pulseAt){
       ray(b,u,u.aim,u.mawLen,39,'#ff103a',u.power*.10,true,u,true,v=>b.damage(u,v,u.power*.10,false,v.type==='hero'?'maw53':'impact'));
       b.effects.at(-1).life=Math.min(.18,u.sweep);u.pulseAt+=.1;
     }
     return true;
   }
   if(u.boss==='umbra'){
     u.aim+=dt*u.spin*(u.stage===2?.79:.61);
     if(u.pulseAt<=s.time){
       for(let i=0;i<4;i++)ray(b,u,u.aim+i*tau/4,540,12,'#ff1249',u.power*.52,true);
       u.pulseAt=s.time+.075;
     }
     return true;
   }
   u.aim+=dt*2.9;
   if((u.pulseAt||0)<=s.time){
     ray(b,u,u.aim,455,17,'#ff244b',u.power*.36,true);u.pulseAt=s.time+.09;
   }
   return true;
 }
 if(u.dash>0){
   const ox=u.x,oy=u.y;
   const step=dt*350*slowFactor(u);
   b.move(u,Math.cos(u.aim)*step,Math.sin(u.aim)*step);
   u.dash-=dt;
   const v=b.nearest(u,enemyTargets(s,u),23);
   if(v){b.damage(u,v,u.power*1.35,false,'red');u.dash=0;}
   if(Math.hypot(u.x-ox,u.y-oy)<(u.boss==='static34'?step*.1:2))u.dash=0;
   if(u.boss==='static34'&&u.dash<=0){u.dash=0;archiveHit34(b,u,{type:'rushEnd'});}
   return true;
 }
 if(u.wind){
   const w=u.wind;
   w.left=w.type==='vanish'&&u.gateUntil?u.gateUntil-s.time:w.left-dt*tempo;
   if(w.left>0)return true;
   u.wind=null;u.cool=u.boss?(u.stage===2||u.hp<u.maxHp*.45?.42:.82)/tempo:w.type==='beam'?2.2:1.45;
   if(w.mut42){
     const dart=w.mut42==='dart42',hook=w.mut42==='hook42';
     const n=dart?3:hook?2:7;
     for(let j=0;j<n&&s.bolts.length<360;j++){
       const d=u.aim+(dart?0:hook?(j?-.56:.56):j*tau/n);
       s.bolts.push({x:u.x,y:u.y,dx:Math.cos(d),dy:Math.sin(d),speed:dart?226:hook?158:124,left:255,
         delay:dart?j*.135:0,turnRate:hook?(j?1.05:-1.05):0,power:u.power*(dart?.49:.72),color:dart?'#ffb542':hook?'#60ffe7':'#e594ff'});
     }
     u.cool=dart?1.13:hook?1.22:1.54;return true;
   }
   if(w.escort54){
     for(const [i,id] of ['emberKnight','rimeKnight','galeKnight'].entries()){
       if(s.enemies.length<220&&!s.enemies.some(v=>v.master===u.id&&v.boss===id)&&b.spawn(u,'enemies','heavy',i)){
         const v=s.enemies.at(-1);crownBoss(s,v,false,id);v.master=u.id;v.speed=79;v.hp=v.maxHp=5500;
       }
     }
     return true;
   }
   if(w.special){strike37(b,u,w);return true;}
   if(w.archive){archiveHit34(b,u,w);return true;}
   if(w.kind33){
     const kind=w.kind33,late=u.stage===2||u.hp<u.maxHp*.45;
     const fire=(a,speed,opt={})=>{if(s.bolts.length<370)s.bolts.push({x:u.x,y:u.y,dx:Math.cos(a),dy:Math.sin(a),left:540,speed,power:u.power*.66,color:u.tint,timed33:true,...opt})};
     if(kind==='skate')s.rink33={x:w.x,y:w.y,r:late?168:126,until:s.time+6};
     else if(kind==='ice'||kind==='quake'){
       for(const [x,y] of w.points){
         for(const t of enemyTargets(s,u))if(t.hp>0&&dist(t,{x,y})<34)b.damage(u,t,u.power*1.4,false,'impact');
         b.effects.push({kind:'burst',x,y,r:34,life:.45,color:u.tint});
       }
       u.pillars33={points:w.points,end:s.time+1.35,kind};
     }else if(kind==='snow'){
       for(let row=0;row<(late?4:3);row++)for(let i=-6;i<=6;i++)if(Math.abs(i-((row*3+u.cycle)%7-3))>1)
         fire(Math.PI/2+.09*Math.sin(row),151,{x:w.x+i*33,y:w.y-215,delay:row*.58,color:'#ceffff',left:450});
     }else if(kind==='spin'){
       
       for(let j=0;j<32;j++)fire(u.aim+j*.43,165,{delay:j*.043,turnRate:.42});
       if(late)for(let j=-1;j<=1&&s.enemies.length<220;j+=2){
         s.enemies.push({id:s.id++,x:u.x+j*42,y:u.y,type:'runner',orb33:true,hp:180,maxHp:180,speed:80,power:14,range:20,cool:0,master:u.id,expire:s.time+12,arenaTeam:u.arenaTeam});
       }
     }else if(kind==='flame'){
       for(let j=0;j<9;j++)for(let k=-2;k<=2;k++)fire(u.aim+k*(.08+j*.029)+Math.sin(j*.72)*.3,170+j*7,{y:u.y+15,delay:j*.13,color:k%2?'#ff5824':'#ffc134'});
     }else if(kind==='ride'){
       for(let j=0;j<4;j++)for(let k=-3;k<=3;k++)if(k!==j-2)fire(j*tau/4,255,{x:w.x-240*Math.cos(j*tau/4)-k*43*Math.sin(j*tau/4),y:w.y-240*Math.sin(j*tau/4)+k*43*Math.cos(j*tau/4),delay:j*.44,left:480,color:['#fd8c54','#8adfff','#aeffbf','#d09aff'][j]});
     }else for(let j=0;j<18;j++)fire(u.aim+j*tau/18,late?185:148,{zig:u.boss==='heart'?1:0,turnRate:u.boss==='dawn'?.64:-.45,delay:j%2*.32});
     u.cool=late?.82:1.16;return true;
   }
   if(w.cast&&royalVolley(b,u,w))return true;
   if(w.rotate){u.sweep=2;u.cool=2.7;return true;}
   if(w.ritual)return resolveFace(b,u,w);
   if(u.part){
     if(u.side)u.cool=2.25/pace;
     if(resolveFace(b,u,w))return true;
   }
   if(u.repeatMove)u.cool=.08/pace;
   if(u.boss==='flux'&&resolveFace(b,u,w))return true;
   if(w.type==='dash'){u.dash=w.len/350;return true;}
   if(w.type==='blink'){
     b.effects.push({kind:'burst',x:u.x,y:u.y,r:42,life:.25,color:u.tint});
     if(b.passable(w.x>>5,w.y>>5)){u.x=w.x;u.y=w.y;}
     w.type='spiral';
   }
   if(w.type==='spiral'&&u.boss){
     for(let j=0;j<24&&s.bolts.length<400;j++){
       const a=u.aim+j*tau/12+(j>=12?.24:0);
       s.bolts.push({x:u.x,y:u.y,dx:Math.cos(a),dy:Math.sin(a),turnRate:j<12?.78:-.78,speed:104,left:320,power:u.power*.6,color:u.tint,delay:j<12?0:.32});
     }
     return true;
   }
   if(w.rays){
     for(const d of w.rays)ray(b,u,u.aim+d,w.len,u.stage===2?8:5,'#ff184b',u.power,true);
     return true;
   }
   if(w.type==='swarm'||w.type==='tide'){
     if(w.type==='swarm'&&u.boss==='omega'){
       const i=u.guard41||0;
       if(i<3&&s.enemies.length<220&&!s.enemies.some(v=>v.omega41===u.id&&v.hp>0)&&b.spawn(u,'enemies','heavy',i+1)){
         const v=s.enemies.at(-1);
         crownBoss(s,v,false,['ram','eye','wasp'][i]);
         v.omega41=u.id;v.wave=u.wave;v.march=u.march;v.cool=1.25;
         v.hp=v.maxHp=Math.max(1,Math.round(u.maxHp*.055));v.power=Math.round(u.power*.52);
         u.guard41=i+1;
       }
     }else if(w.type==='swarm')for(let i=0;i<(u.boss==='riders'?12:6)&&s.enemies.length<220;i++){
       if(b.spawn({x:u.x,y:u.y},'enemies',i%3?'runner':'caster',i)){
         const add=s.enemies.at(-1);add.wave=u.wave;add.hp=add.maxHp*=3;
       }
     }
     for(let j=0;j<3;j++)for(let i=0;i<32&&s.bolts.length<395;i++){
       if(i%8<2)continue;
       const a=u.aim+i*tau/32+j*.11;
       s.bolts.push({x:u.x,y:u.y,dx:Math.cos(a),dy:Math.sin(a),speed:96+j*14,left:440,power:u.power*.45,color:u.tint,delay:j*.27,turnRate:(j-1)*.33});
     }
     return true;
   }
   if(u.boss&&w.type==='beam')for(const k of [-1,1])ray(b,u,u.aim+k*.36,w.len,4,u.tint,u.power*.7,true);
   if(w.type==='beam'){ray(b,u,u.aim,w.len,6,'#ff3056',u.power,true);return true;}
   if(['fork','spiral','echo'].includes(w.type)){
     const spiral=w.type==='spiral',echo=w.type==='echo';
     const count=spiral?8:echo?3:2;
     for(let i=0;i<count&&s.bolts.length<400;i++){
       const side=i?1:-1,angle=u.aim+(spiral?i*tau/count:echo?0:side*.58);
       s.bolts.push({x:u.x,y:u.y,dx:Math.cos(angle),dy:Math.sin(angle),
         color:spiral?'#ff83e2':echo?'#ffaf48':'#ff6850',speed:spiral?95:142,
         left:spiral?245:310,power:u.power*(spiral?.48:echo?.42:.65),
         turnRate:spiral?.85:echo?0:-side*.87,delay:echo?i*.37:0});
     }
     if(!u.boss)u.cool=2.4;
     return true;
   }
   const ring=w.type==='ring',count=ring?(u.boss?18:10):w.type==='fan'?(u.boss?7:3):1;
   for(let j=0;j<count&&s.bolts.length<400;j++){
     const angle=u.aim+(ring?j*tau/count:(j-(count-1)/2)*.32);
     s.bolts.push({x:u.x,y:u.y,dx:Math.cos(angle),dy:Math.sin(angle),color:u.type==='boneThrow'?'#ffefc1':u.type==='rotSpit'?'#a1ff43':u.tint,speed:ring?92:count===1?145:115,
       left:u.boss?400:ring?260:310,power:u.power*(count===1?1:.7),ring});
   }
   return true;
 }
 if(!target)return false;
 if(u.cool>0)return false;
 u.aim=Math.atan2(target.y-u.y,target.x-u.x);
 if(u.boss){
   const late=u.stage===2||u.hp<u.maxHp*.45;
   const turn=u.turn33=(u.turn33||0)+1;
   if(plan37(u,target,turn,late))return true;
   if(u.boss==='static34'){archiveCast34(u,target);return true;}
   let kind=u.boss==='winterStar'?(late?['snow','ice','skate','snow']:['ice','skate','snow'])[(turn-1)%(late?4:3)]:
     u.boss==='umbra'&&turn%(late?3:4)===0?'spin':
     
     
     u.boss==='riders'&&turn%(late?2:4)===0?'ride':
     !u.finalForm&&!u.part&&late&&turn%2?'pulse':null;
   if(kind){
     const x=target.x,y=target.y,points=[[x,y]],time=late?.77:1.05;
     if(kind==='ice'||kind==='quake')for(let i=0;i<6;i++){
       const d=i*tau/6+turn*.5;
       points.push(kind==='ice'?[x+99*Math.cos(d),y+99*Math.sin(d)]:[x+(i<3?1:-1)*(i%3+1)*53,y+25*Math.sin(i)]);
     }
     u.wind={type:kind,cast:kind==='quake'?'quake'+turn:undefined,kind33:kind,x,y,points,time,left:time,len:280};return true;
   }
 }
 if(u.part||u.boss==="eclipse" ||u.boss==="umbra"){imperialCast(u,target);return true;}
 if(u.boss){
   const phase=u.stage===2||u.hp/u.maxHp<.45,seq=u.pattern;
   let type=seq[u.cycle++%seq.length];
   if(u.cycle%4===2&&!u.finalForm&&u.boss!=='flux'){
     const x=target.x,y=target.y;
     if(u.boss==='abyss'){u.wind={type:'beam',rotate:true,left:.88,time:.88,len:455};return true;}
     const light=['dawn','eye','sentinel','rimeKnight'].includes(u.boss);
     const time=u.boss==='dawn'?.34:light?.73:1.04;
     const points=[[x,y]];
     const n=u.finalForm||u.boss==='heart'?6:light?4:2;
     for(let i=0;i<n;i++){
       const a=i*tau/n+u.cycle*.6;
       points.push([x+101*Math.cos(a),y+101*Math.sin(a)]);
     }
     u.wind={ritual:true,type:light?'pillars':'minefield',points,r:light?31:46,left:time,time};return true;
   }
   if(u.boss==='flux'){
     type=nextFace(b,u);
     if(fluxTell(b,u,target,type,phase))return true;
   }else if(!u.finalForm&&u.cycle%3===0)type=['spiral','fork','echo'][Math.floor(u.cycle/3)%3];
   const deck={
     omega:phase?'cage tide blink swarm cross tide spiral':'beam ring swarm spiral cross',
     flux:type==='cross'||type==='cage'?type:null,
     riders:phase?'swarm tide spiral tide':null
   }[u.boss];
   if(deck){
     const moves=deck.split(' ');type=moves[(u.cycle-1)%moves.length];
     if(type==='cross'||type==='cage'){
       const count=type==='cross'?4:8;
       u.wind={type:'beam',left:1.15,time:1.15,len:465,rays:Array.from({length:count},(_,j)=>j*tau/count)};
       return true;
     }
     if(type==='blink'){u.wind={type,x:target.x-128,y:target.y,left:.9,time:.9};return true;}
   }
   if(u.id===-2&&type==='dash'&&u.boss!=='flux')type='fan';
   if(phase&&u.cycle%2===0)for(let i=0;i<12&&s.bolts.length<390;i++){
     const ang=i*tau/12+s.time;
     s.bolts.push({x:u.x,y:u.y,dx:Math.cos(ang),dy:Math.sin(ang),speed:88,left:340,power:u.power*.55,color:u.tint});
   }
   const time=(type==='swarm'||type==='tide'?1.55:type==='beam'?1.25:.87)*(phase?.8:1);
   u.wind={type,left:time,time,len:type==='dash'?185:365};return true;
 }
 if(['dart42','hook42','drum42'].includes(u.type)){
   const time=u.type==='drum42'?1.12:.78;
   u.wind={type:'fan',mut42:u.type,left:time,time,len:210};return true;
 }
 const patterns={rotSpit:'fan',rotRush:'dash',boneThrow:'single',forker:'fork',gyro:'spiral',echoBot:'echo',medusa:'ring',siegebot:'beam',stalker:'dash',runner:'dash',caster:'fan',heavy:'ring',sniperBot:'beam',outpost:'fan',raider:'single'};
 const type=u.type==='outpost'&&!s.rules.trial?['fan','beam','ring'][(u.cycle=(u.cycle||0)+1)%3]:patterns[u.type]||['ring','beam','fan'][(u.cycle=(u.cycle||0)+1)%3];
 const time=['fork','spiral','echo'].includes(type)?.9:type==='beam'?1.05:type==='dash'?.78:.55;
 u.wind={type,left:time,time,len:type==='dash'?152:type==='beam'?255:170};
 return true;
}
function graveWave40(b,u){
 const s=b.state,g=u.graves40,ms=Math.round(s.time*1000)-g.start;
 if(u.stage!==2||ms>5100){delete u.graves40;return}
 if(g.next<14&&ms>=g.next*290){
   const targets=s.arena?enemyTargets(s,u):[s.hero,...(s.others||[])];
   const h=b.nearest(u,targets.filter(v=>v.hp>0),Infinity);
   const i=g.next++;
   if(h){
     const dir=(i*3+Math.floor(i/4))%8;
     g.tiles.push([Math.round(h.x),Math.round(h.y),dir,ms]);
   }
 }
 // Store only active telegraphs and brief impact frames in the normal boss snapshot.
 for(const tile of g.tiles){
   const [x,y,d,at]=tile;
   if(ms-at<830||tile[4])continue;
   tile[4]=1;
   const a=d*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
   for(const v of enemyTargets(s,u)){
     const rx=v.x-x,ry=v.y-y;
     if(v.hp>0&&Math.abs(rx*dx+ry*dy)<=94&&Math.abs(ry*dx-rx*dy)<=18)
       b.damage(u,v,u.power*1.08,false,'impact');
   }
 }
 while(g.tiles.length&&ms-g.tiles[0][3]>=1140)g.tiles.shift();
}
export function enemyFire(b,dt){
 const s=b.state;
 let alive41=false,wet41=null,sites48=null;
 for(const group of [s.bases,s.enemies])for(const u of group){
   if(u.hp<=0||(!u.avatar54&&u.boss!=="static34"))continue;
   alive41=true;
   if(u.graves40)graveWave40(b,u);
   if(u.fall34?.end<=s.time)delete u.fall34;
   if(u.zone34){const z=u.zone34;u.spills41=[[z.x,z.y,0,1,z.end*1000]];delete u.zone34}
   if(u.mirror48){
     const [x,y,d,n,end]=u.mirror48;
     if(end<=s.time*1000||s.arena)delete u.mirror48;
     else mirrorSites48(x,y,d,n,(a,b)=>(sites48??=[]).push([a,b]));
   }
   const pools=u.spills41;if(!pools)continue;
   while(pools.length&&pools[0][4]<=s.time*1000)pools.shift();
   if(!pools.length){delete u.spills41;continue}
   const pulse=!(s.time<u.tick41);
   if(pulse)u.tick41=s.time+.5;
   const targets=pulse?enemyTargets(s,u):s.arena?[]:[s.hero,...s.others||[]];
   const hit=new Set();
   const check=(x,y)=>{
     for(const v of targets)if(v.hp>0&&Math.abs(v.x-x)<=117&&Math.abs(v.y-y)<=78&&!hit.has(v)&&staticGround37((v.x-x)/1.3,(v.y-y)/1.3)){
       hit.add(v);
       if(v.type==='hero'&&!s.arena)(wet41??=new Set()).add(v);
       if(pulse&&v.type!=='hero')b.damage(u,v,u.power*.28,false,'red');
     }
   };
   for(const [x,y,d,n] of pools)pools41(x,y,d,n,check);
 }
 for(const h of [s.hero,...s.others||[]]){
   if(!alive41||s.arena||h.hp<=0||h.reverse48<=s.time)delete h.reverse48;
   if(sites48&&h.hp>0&&!h.reverse48&&onMirror48(h,sites48)){
     h.since48??=s.time-dt;
     if(s.time-h.since48>=5-1e-6){h.reverse48=s.time+5;delete h.since48;b.floatText(h,'혼란 · 조작 반전 5초','#ff85ee')}
   }else delete h.since48;
   if(!alive41||s.arena||h.blackout41<=s.time){
     if(h.noise41||h.blackout41){delete h.noise41;delete h.blackout41}
   }else if(wet41?.has(h)&&!h.blackout41){
     h.noise41=Math.round(((h.noise41||0)+dt)*1e6)/1e6;
     if(h.noise41>=14.9995){h.noise41=15;h.blackout41=s.time+3}
   }
 }
 if(sites48||b.jam48!==false){
   for(const f of s.friends){
     if(sites48&&onMirror48(f,sites48))f.jam48=true;
     else if(f.jam48)delete f.jam48;
   }
   b.jam48=!!sites48;
 }
 if(!s.bolts.length)return;
 for(const h of [s.hero,...s.others||[]]){
   const gear=h===s.hero?s.items:b.teamGear?.(h);
   if(h.hp<=0||!gear?.fly33||h.flyAt>s.time||s.arena)continue;
   let pick=null,min=88;
   for(const p of s.bolts)if(p.left>0&&!(p.delay>0)&&dist(h,p)<min){pick=p;min=dist(h,p);}
   if(pick){
     pick.left=0;h.blocks33=((h.blocks33||0)+1)%3;h.flyAt=s.time+(h.blocks33?.13:1.6);
     b.effects.push({kind:'beam',x:h.x,y:h.y-14,tx:pick.x,ty:pick.y,r:3,color:'#b5f6ff',life:.15});
   }
 }
 s.bolts=s.bolts.filter(p=>p.left>0);
 const targets=localTargets(s.buildings.concat(s.friends,s.hero,s.others||[]),28,s.bolts.length);
 const teams=s.arena?.result===''?[0,1].map(side=>s.enemies.filter(u=>u.arenaTeam===side&&u.hp>0)):null;
 const teamTargets=teams?.map(list=>localTargets(list,64,s.bolts.length));
 for(const p of s.bolts){
   if(p.delay>0){p.delay-=dt;continue;}
   if(p.quill){p.age34+=dt;p.speed=166+119*Math.cos(p.age34*6.2);}
   if(p.homeTime>0){
     p.homeTime-=dt;
     const mark=b.nearest(p,teams&&p.arenaTeam!=null?teams[1-p.arenaTeam]:[s.hero,...(s.others||[])],400);
     if(mark)turn(p,Math.atan2(mark.y-p.y,mark.x-p.x),dt*1.18);
   }
   if(p.zig){
     const angle=p.zig*Math.sin(p.left*.037)*3.8*dt,c=Math.cos(angle),d=Math.sin(angle);
     [p.dx,p.dy]=[p.dx*c-p.dy*d,p.dy*c+p.dx*d];
   }
   if(p.turnRate){
     const a=p.turnRate*dt,c=Math.cos(a),d=Math.sin(a);
     [p.dx,p.dy]=[p.dx*c-p.dy*d,p.dy*c+p.dx*d];
   }
   p.x+=p.dx*dt*p.speed;p.y+=p.dy*dt*p.speed;p.left-=dt*p.speed;
   if(!b.ground(Math.floor(p.x/32),Math.floor(p.y/32))){p.left=0;continue;}
   const radius=Math.max(13,(p.r||0)+8);
   const v=teams&&p.arenaTeam!=null?
     b.nearest(p,teamTargets[1-p.arenaTeam](p,radius+16),radius+6):
     b.nearest(p,targets(p,radius),radius);
   if(p.children&&((p.split-=dt*p.speed)<=0||v)){
     for(let j=0;j<p.children&&s.bolts.length<400;j++){
       const a=j*tau/p.children+Math.atan2(p.dy,p.dx);
       s.bolts.push({x:p.x,y:p.y,dx:Math.cos(a),dy:Math.sin(a),left:355,speed:j%2?179:132,royal:true,arenaTeam:p.arenaTeam,power:p.power*.64,color:j%2?'#ff4769':'#ffab59'});
     }
     b.effects.push({kind:'burst',x:p.x,y:p.y,r:57,life:.25,color:p.color});p.left=0;
   }
   if(v){
     const before=v.hitAt;b.damage(p,v,p.power,false,'impact');

     p.left=0;
   }
 }
 s.bolts=s.bolts.filter(p=>p.left>0);
}

export function shards(b,t,power,n,id){
 for(let j=0;j<n&&b.shots.length<320;j++){
   const angle=j*tau/n;
   b.shots.push({x:t.x,y:t.y,dx:Math.cos(angle),dy:Math.sin(angle),r:4,color:'#ff89bd',power,left:115,bounce:0,hits:[id],travel:0,fragment:true});
 }
}

// Manual attacks use the same wind-ups and impact resolvers as the boss AI.
const royal54='maw petals court braid prism vortex scissors zigzag weave lattice rose mill harvest'.split(' ');
const arch54='fan pool fault tomb rush graves40'.split(' ');
const forms54={
 flux:[...fluxMoves,'vanish'],static34:arch54,
 eclipse:royal54.filter(k=>!['mill','harvest'].includes(k)),
 umbra:['mill','harvest','rose','braid','lattice','spin'],
 omega:['cage','tide','blink','swarm','cross','spiral','beam','ring'],
 winterStar:['snow','ice','skate'],riders:['ride','swarm','tide','escort'],
 abyss:['rotate','flame'],gauntlet:['fan','fork','spiral','ring','beam','claw'],
 heart:['quake']
};
function spells54(id,pattern){
 const common=['flux','static34','eclipse','umbra','omega','winterStar','gauntlet'].includes(id)?[]:
 [...pattern.split(' '),'spiral','fork','echo','pulse',...(['dawn','eye','sentinel','rimeKnight'].includes(id)?['pillars']:id==='abyss'?[]:['minefield'])];
 return [...new Set([...(sets37[id]||[]).filter(Boolean),...(forms54[id]||[]),...common])];
}
function cast54(b,u,t,id,k){
 const s=b.state;
 u.boss=id;u.aim=Math.atan2(t.y-u.y,t.x-u.x);u.cycle++;
 u.mask=null;u.mawLen=0;u.pulseAt=s.time;
 const start=(type,time,extra={})=>u.wind={type,time,left:time,len:365,...extra};
 const idx=sets37[id]?.indexOf(k)??-1;
 if(idx>=0){
   u.side=k==='claw'?-1:0;
   plan37(u,t,idx+1,true);return;
 }
 if(id==='static34'){archiveCast34(u,t,k);return}
 if(royal54.includes(k)){imperialCast(u,t,k);return}
 if(k==='escort'){start(k,1.2,{escort54:true});return}
 if(k==='rotate'){start('beam',.88,{rotate:true,len:455});return}
 if(id==='flux'){
   if(k==='vanish'){start(k,1.38);return}
   if(fluxTell(b,u,t,k,true))return;
 }
 if(['snow','ice','skate','spin','ride','pulse','flame','quake'].includes(k)){
   const {x,y}=t,points=[[x,y]];
   if(k==='ice'||k==='quake')for(let i=0;i<6;i++){
     const d=i*tau/6+u.cycle*.5;
     points.push(k==='ice'?[x+99*Math.cos(d),y+99*Math.sin(d)]:[x+(i<3?1:-1)*(i%3+1)*53,y+25*Math.sin(i)]);
   }
   start(k,.77,{kind33:k,x,y,points,len:280});return;
 }
 if(k==='pillars'||k==='minefield'){
   const light=k==='pillars',n=id==='heart'?6:light?4:2,points=[[t.x,t.y]];
   for(let i=0;i<n;i++){
     const d=i*tau/n+u.cycle*.6;points.push([t.x+101*Math.cos(d),t.y+101*Math.sin(d)]);
   }
   start(k,id==='dawn'?.34:light?.73:1.04,{ritual:true,points,r:light?31:46});return;
 }
 if(k==='cross'||k==='cage'){
   const n=k==='cross'?4:8;start('beam',1.15,{len:465,rays:Array.from({length:n},(_,j)=>j*tau/n)});return;
 }
 if(k==='blink'){start(k,.9,{x:t.x-128,y:t.y});return}
 start(k,k==='swarm'||k==='tide'?1.24:k==='beam'?1:.696,{len:k==='dash'?185:365});
}
function drive54(b,u,dt){
 if(u.hp<=0)return;
 const s=b.state,h=b.nearest(u,[s.hero,...(s.others||[])].filter(v=>v.hp>0),Infinity)||s.hero;
 if(!(u.dash>0)&&b.walk54?.end>performance.now()){
   const {x,y}=b.walk54,n=Math.max(1,Math.hypot(x,y));
   b.move(u,x*dt*190/n,y*dt*190/n);
 }
 if(u.wind||u.dash>0||u.sweep>0)hostile(b,u,h,dt);
 else if(u.repeatMove&&u.cool<=0)cast54(b,u,h,'flux',u.repeatMove);
}

export {drive54,cast54,spells54};
