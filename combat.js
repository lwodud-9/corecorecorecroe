import {index} from './data.js';
const tau=2*Math.PI;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function turn(p,a,step){
 const t=Math.atan2(p.dy,p.dx);
 const angle=t+Math.max(-step,Math.min(step,Math.atan2(Math.sin(a-t),Math.cos(a-t))));
 p.dx=Math.cos(angle);p.dy=Math.sin(angle);
}
function ray(b,u,a,len,r,color,power,hostile=false){
 const s=b.state,dx=Math.cos(a),dy=Math.sin(a);
 const candidates=hostile?[...s.buildings,...s.friends,s.hero,...(s.others||[])]:[...s.enemies,...s.bases];
 for(let d=0;d<len;d+=4){
   const x=Math.floor((u.x+dx*d)/32),y=Math.floor((u.y+dy*d)/32);
   if(!b.ground(x,y)){len=d;break;}
   if(hostile&&b.byCell.get(index(x,y))?.id>0){len=Math.min(len,d+21);break;}
 }
 for(const v of candidates){
   const x=v.x-u.x,y=v.y-u.y,t=x*dx+y*dy;
   if(v.hp>0&&t>=0&&t<=len&&Math.abs(x*dy-y*dx)<=r+9)b.damage(u,v,power,!hostile,'impact');
 }
 b.effects.push({kind:'beam',x:u.x,y:u.y,tx:u.x+dx*len,ty:u.y+dy*len,color,r,life:.18});
}
export function volley(b){
 const s=b.state,h=s.hero,m=s.items,st=b.stats(),a=h.aim;
 const n=h.volley=(h.volley||0)+1;
 const color=m.toxin?'#bafd4c':m.ember?'#ff702e':m.frost?'#79efff':m.chain?'#ab89ff':m.guide?'#ff8ffc':m.seeker?'#6affbb':m.giant?'#ff9e45':m.laser?'#5ef5ff':'#ffc469';
 const radius=Math.min(17,4+4*(m.giant||0)+(m.hammer?2:0));
 function shoot(angle,mul=1,opt={}){
   if(b.shots.length>=320)return;
   const crit=m.lucky&&b.random()<.2;
   b.shots.push({x:h.x,y:h.y,dx:Math.cos(angle),dy:Math.sin(angle),r:radius,color:crit?'#ffeb47':color,
     power:st.damage*mul*(crit?1+m.lucky:1),left:st.range,bounce:m.bounce||0,hits:[],travel:0,...opt});
 }
 if(m.cadence&&n%5===0)shoot(a,3*m.cadence,{r:radius*3,color:'#f9a5ff'});else shoot(a);
 const front=m.lure||m.needleRain||h.role==='tracker'?b.nearest(h,[...s.enemies,...s.bases],st.range):null;
 if(front){
   const angle=Math.atan2(front.y-h.y,front.x-h.x);
   if(m.lure||h.role==='tracker')shoot(angle,.65*((m.lure||0)+(h.role==='tracker'?1:0)),{color:'#85ff98'});
   if(m.needleRain&&n%6===0)for(let i=0;i<5;i++)shoot(angle,.66*m.needleRain,{delay:i*.07,color:'#74d5ff',r:3});
 }
 if(m.sunwheel&&n%5===0)for(let i=0;i<16;i++)shoot(n+i*tau/16,.45*m.sunwheel,{delay:(i%2)*.13,bend:i%2?1:-1,color:i%2?'#ff855c':'#ffd855'});
 if(m.phalanx&&n%3===0)for(let i=-2;i<=2;i++)shoot(a,.7*m.phalanx,{x:h.x-i*11*Math.sin(a),y:h.y+i*11*Math.cos(a),pierce:3,color:'#ffb774'});
 if(m.petals&&n%4===0)for(let i=-3;i<=3;i++)shoot(a+i*.44,.6*m.petals,{delay:.22,color:'#fc8bd1',bend:i*.25});
 if(m.iris&&n%8===0)for(let i=0;i<(m.laser?8:4);i++)ray(b,h,a+i*tau/(m.laser?8:4),st.range,4,'#fc8aff',st.damage*m.iris);
 if(m.drum&&n%7===0){
   b.effects.push({kind:'burst',r:100,life:.24,x:h.x,y:h.y,color:'#ffd16b'});
   for(const t of s.enemies)if(t.hp>0&&dist(t,h)<100)b.damage(h,t,55*m.drum,true,'impact');
 }
 if(m.reverse&&n%3===0)ray(b,h,a+Math.PI,st.range*1.7,4,'#ffda76',st.damage*1.5*m.reverse);
 if(m.embershot)shoot(a,.55*m.embershot,{ignite:true,slow:.55,color:'#ff6c34',r:6});
 if(m.scissor)for(const k of [-1,1])shoot(a-k*.23,.8*m.scissor,{x:h.x-k*19*Math.sin(a),y:h.y+k*19*Math.cos(a),pierce:2,color:'#84ffe1'});

 const pair=[-1,1];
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
 if(m.trap&&n%4===0)for(let i=-1;i<=1;i++)shoot(a+i*.45,.7*m.trap,{freeze:true,color:'#b8fcff'});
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
 if(m.satellite)shoot(a,m.satellite,{x:h.x+23*Math.cos(s.time*3),y:h.y+23*Math.sin(s.time*3)});
 if(m.flare&&n%6===0)shoot(a,3*m.flare,{r:radius*3,color:'#ff4b28'});
}
export function advance(b,dt,extra=false){
 const s=b.state,m=s.items,h=s.hero,targets=[...s.enemies,...s.bases],speed=b.stats().velocity;
 if(!extra)for(const t of targets){
   if(t.burn>0||t.acid>0){
     const both=t.burn>0&&t.acid>0;
     t.hp-=(t.id===-2?1-b.shield():1)*dt*((t.burn>0?6*(m.ember||1):0)+(t.acid>0?4*(m.toxin||1):0))*(both?2:1);
     t.burn=(t.burn||0)-dt;t.acid=(t.acid||0)-dt;
   }
   t.root=Math.max(0,(t.root||0)-dt);
 }
 for(const p of b.shots){
   if(p.delay>0){p.delay-=dt;continue;}
   if(p.returning)turn(p,Math.atan2(h.y-p.y,h.x-p.x),10);
   else{
     if(m.guide&&h.firing)turn(p,h.aim,dt*7*m.guide);
     if(m.seeker){
       const t=b.nearest(p,targets.filter(v=>!p.hits.includes(v.id)),m.sprint?300:150);
       if(t)turn(p,Math.atan2(t.y-p.y,t.x-p.x),dt*6*m.seeker);
     }
     if(p.bend)turn(p,Math.atan2(p.dy,p.dx)+p.bend*dt*2,1);
     if(p.wave)turn(p,Math.atan2(p.dy,p.dx)+dt*10*p.wave*Math.cos(p.travel/24),1);
   }
   const travel=Math.min(speed*dt*(p.slow||1),p.left),steps=Math.ceil(travel/6);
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
     for(const t of targets){
       if(t.hp<=0||Math.abs(t.x-x)>p.r+12||dist(t,p)>p.r+10||p.hits.includes(t.id))continue;
       const power=p.power*(1+(p.travel<85?.45*(m.pin||0):0))*(1+(t.chill>0?.6*(m.icepick||0)*(m.frost?2:1):0))*(1+(p.travel>=(m.needle?60:120)?.8*(m.sniper||0):0))*
         (1+.3*(m.drillbit||0)*p.hits.length)*(1+(t.hp/t.maxHp<=.35?.8*(m.finish||0):0));
       b.damage(h,t,power,true,'impact');
       if(m.ember||p.ignite)t.burn=3;
       if(p.freeze)t.chill=3;
       if(m.coinShot&&b.random()<(m.drill?.5:.25))s.ore+=4*m.coinShot;
       if(m.nest&&!p.fragment)shards(b,t,p.power*.36*m.nest,4,t.id);
       if(m.toxin)t.acid=5;
       if(m.gravity)t.root=.35*m.gravity;
       if(m.blast){
         const radius=m.gravity?80:50;
         for(const other of targets)if(other!==t&&other.hp>0&&dist(t,other)<radius)other.hp-=(other.id===-2?1-b.shield():1)*power*.45*m.blast*b.stats().boost;
         b.effects.push({kind:'burst',x:t.x,y:t.y,r:radius,life:.24});
       }
       p.hits.push(t.id);
       if(p.hits.length> (m.prism||0)+(m.drillbit||0)+(p.pierce||0)){p.dead=true;break;}
     }
     if(p.dead)break;
   }
   p.left-=travel;
   if(p.left<=0&&!p.dead&&m.returner&&!p.returning){p.returning=true;p.left=dist(h,p)+40;p.hits=[];p.power*=m.returner;}
 }
 b.shots=b.shots.filter(p=>!p.dead&&p.left>0);
}

export function hostile(b,u,target,dt){
 const s=b.state;
 if(u.dash>0){
   const ox=u.x,oy=u.y;
   b.move(u,Math.cos(u.aim)*dt*350,Math.sin(u.aim)*dt*350);
   u.dash-=dt;
   const v=b.nearest(u,[...s.buildings,s.hero,...(s.others||[]),...s.friends],23);
   if(v){b.damage(u,v,u.power*1.35,false,'red');u.dash=0;}
   if(Math.hypot(u.x-ox,u.y-oy)<2)u.dash=0;
   return true;
 }
 if(u.wind){
   const w=u.wind;
   w.left-=dt;
   if(w.left>0)return true;
   u.wind=null;u.cool=w.type==='beam'?2.2:1.45;
   if(w.type==='dash'){u.dash=w.len/350;return true;}
   if(w.type==='beam'){ray(b,u,u.aim,w.len,6,'#ff3056',u.power,true);return true;}
   const count=w.type==='ring'?10:w.type==='fan'?3:1;
   for(let j=0;j<count&&s.bolts.length<400;j++){
     const angle=u.aim+(count===10?j*tau/10:(j-(count-1)/2)*.32);
     s.bolts.push({x:u.x,y:u.y,dx:Math.cos(angle),dy:Math.sin(angle),speed:count===10?92:count===1?145:115,
       left:count===10?260:310,power:u.power*(count===1?1:.7),ring:count===10});
   }
   return true;
 }
 if(!target)return false;
 if(u.cool>0)return false;
 u.aim=Math.atan2(target.y-u.y,target.x-u.x);
 const patterns={runner:'dash',caster:'fan',heavy:'ring',sniperBot:'beam',outpost:'fan',raider:'single'};
 const type=u.type==='outpost'&&!s.rules.trial?['fan','beam','ring'][(u.cycle=(u.cycle||0)+1)%3]:patterns[u.type]||['ring','beam','fan'][(u.cycle=(u.cycle||0)+1)%3];
 const time=type==='beam'?1.05:type==='dash'?.78:.55;
 u.wind={type,left:time,time,len:type==='dash'?152:type==='beam'?255:170};
 return true;
}
export function enemyFire(b,dt){
 const s=b.state,targets=[...s.buildings,...s.friends,s.hero,...(s.others||[])];
 for(const p of s.bolts){
   p.x+=p.dx*dt*p.speed;p.y+=p.dy*dt*p.speed;p.left-=dt*p.speed;
   if(!b.ground(Math.floor(p.x/32),Math.floor(p.y/32))){p.left=0;continue;}
   const v=b.nearest(p,targets,13);
   if(v){b.damage(p,v,p.power,false,'impact');p.left=0;}
 }
 s.bolts=s.bolts.filter(p=>p.left>0);
}

export function shards(b,t,power,n,id){
 for(let j=0;j<n&&b.shots.length<320;j++){
   const angle=j*tau/n;
   b.shots.push({x:t.x,y:t.y,dx:Math.cos(angle),dy:Math.sin(angle),r:4,color:'#ff89bd',power,left:115,bounce:0,hits:[id],travel:0,fragment:true});
 }
}
