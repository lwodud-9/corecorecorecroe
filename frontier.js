const skies=['폭우','질풍','지진','폭염','유성우','자기 폭풍'];
const skyNear=(u,v,d)=>Math.hypot(u.x-v.x,u.y-v.y)<d;
export const monarchs={
 ram:['철갑 산군','#d89652','dash ring dash fan'],
 eye:['흑요 감시자','#bb87ff','beam fan beam ring'],
 wasp:['독침 여왕','#a7e96c','fan dash fan ring'],
 abyss:['잿불의 군주','#ff604a','ring dash fan beam dash'],
 dawn:['백야의 세라핌','#ffea9a','beam fan ring beam fan'],
 heart:['맥동하는 성채','#ff4985','ring ring fan dash ring'],
 flux:['천면인마','#9eeafa','fan dash beam ring'],
 sentinel:['황혼의 파수꾼','#ffa353','beam dash fan ring beam ring dash fan'],
 eclipse:['대식의 황제','#fa375a','dash beam ring fan dash ring beam']
};
export function bossKind(level,wave,final=false){
 if(final)return level>=2?'eclipse':'flux';
 if(wave===35)return 'sentinel';
 if(wave===30)return ['abyss','dawn','heart'][Math.min(2,level)];
 const pool=['ram','eye','wasp',...['abyss','dawn'].slice(0,level)];
 return pool[(wave/7-1)%pool.length];
}
function crownBoss(s,t,final){
 const lv=s.rules.clears||0,kind=bossKind(lv,s.wave,final);
 const [title,tint,pattern]=monarchs[kind];
 const hp=Math.round((final?23500:s.wave===35?37000:s.wave===30?23000:1150+s.wave*175)*(1+.27*lv)*(1+.6*((s.rules.players||1)-1)));
 Object.assign(t,{boss:kind,title,tint,pattern:pattern.split(' '),maxHp:hp,hp,cool:.35,wind:null,cycle:0,power:final?30+lv*4:s.wave===30?48+4*lv:17+s.wave*.44+lv*2,range:275});
 if(final){s.red=true;t.zone='붉은샛';}
}
export function siege(b){
 const s=b.state;
 if(s.rules.trial)return;
 const citadel=s.bases.find(t=>t.id===-2);
 if(!citadel)return;
 if(!citadel.boss&&(citadel.hp<=0||citadel.hp<citadel.maxHp||[s.hero,...(s.others||[]),...s.friends].some(v=>v.hp>0&&skyNear(v,citadel,310)))){
   citadel.home={x:citadel.x,y:citadel.y};
   crownBoss(s,citadel,true);
   b.grid();
 }
 if((s.wave%7===0||s.wave===30||s.wave===35)&&s.wave>0&&s.lastBossWave!==s.wave){
   if(!b.spawn(citadel,'enemies','heavy'))return;
   const boss=s.enemies.at(-1);boss.wave=s.lastBossWave=s.wave;
   crownBoss(s,boss,false);boss.speed=68;
 }
}
export function weather(b,dt){
 const s=b.state;
 if(s.rules.trial)return;
 s.nextSky??=100;s.strikes??=[];
 if(s.time>=s.nextSky){
   const list=skies.filter(v=>v!==s.lastSky);
   s.sky=s.lastSky=list[Math.floor(b.random()*list.length)];s.skyEnd=s.time+22;s.nextSky=s.time+105;s.nextStrike=s.time+2;
 }
 if(s.time>=s.skyEnd)s.sky=null;
 if(s.sky&&s.time>=s.nextStrike){
   s.nextStrike+=4;
   if(s.sky==='지진'){
     s.nextStrike=s.skyEnd+1;
     const pool=s.buildings.filter(v=>v.type!=='core'&&v.hp>0);
     for(let i=0,n=Math.ceil(pool.length*.09);i<n;i++){
       const t=pool.splice(Math.floor(b.random()*pool.length),1)[0];
       s.strikes.push({x:t.x,y:t.y,r:20,at:s.time+2,quake:t.id});
     }
   }
   if(s.sky==='폭우'||s.sky==='유성우'){
     const list=s.sky==='폭우'?[s.hero,...(s.others||[]),...s.enemies.slice(0,2)]:s.enemies.slice(-4);
     for(const u of list)if(u.hp>0)s.strikes.push({x:u.x,y:u.y,r:41,at:s.time+1.35,meteor:s.sky==='유성우'});
   }
   if(s.sky==='자기 폭풍')for(const f of s.enemies)f.chill=Math.max(f.chill||0,2.5);
 }
 s.strikes=s.strikes.filter(p=>{
   if(s.time<p.at)return true;
   b.effects.push({kind:'burst',r:p.r,x:p.x,y:p.y,life:.27,color:'#93ffff'});
   if(p.quake){const t=s.buildings.find(v=>v.id===p.quake&&v.type!=='core');if(t)t.hp=0;}
   else{
     for(const t of s.enemies)if(skyNear(t,p,p.r))t.hp-=p.meteor?140:70;
     if(!p.meteor)for(const t of [s.hero,...(s.others||[]),...s.friends])if(t.hp>0&&skyNear(t,p,p.r)&&!(t.safe>s.time)){if(t.type==='hero')b.hurtHero(t);else t.hp-=18;}
     b.effects.push({kind:'beam',x:p.x-38,y:p.y-410,tx:p.x,ty:p.y,color:'#baffff',r:5,life:.17});
   }
   return false;
 });
}
export function invasion(b){
 const s=b.state;
 if(!s.built&&!s.rules.trial&&s.time+1e-8>=s.deadline)s.hunted=true;
 if(s.hunted&&s.time>=(s.huntAt||0)){
   s.huntAt=s.time+.47;
   for(const base of s.bases){
     if(s.enemies.length>=200)break;
     if(b.spawn(base,'enemies',b.random()<.7?'stalker':'siegebot',s.id)){
       const u=s.enemies.at(-1);
       u.hunter=true;u.speed=199;u.power=65;u.hp=u.maxHp=420;
     }
   }
 }
 if(s.wave>=35&&!s.rules.trial&&!s.omen){s.omen=true;b.floatText(s.hero,'붉은샛 각성 · 40차에 침공합니다','#ff8368')}
 if(s.wave<40||s.march||s.rules.trial)return;
 const base=s.bases.find(v=>v.id===-2);
 if(!base)return;
 s.bases=s.bases.filter(u=>u!==base);b.grid();
 crownBoss(s,base,true);
 base.id=s.id++;base.type='heavy';base.march=s.march=true;
 base.maxHp*=2;base.hp=base.maxHp;base.power*=2;base.speed=84;base.wave=40;base.returning=false;delete base.home;
 s.enemies.push(base);
 for(const u of s.enemies)if(!u.boss&&!u.enraged&&u.hp>0){
   u.enraged=true;u.hp*=2;u.maxHp*=2;u.power*=2;
 }
 for(const order of s.pending)if(order.base===-2)order.home={x:base.x,y:base.y,id:-2,hp:1};
 b.floatText(s.hero,'최후의 진격 · 적 전력 두 배','#ff6655');
}
