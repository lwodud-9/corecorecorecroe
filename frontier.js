import {healthFloor,bossInterval,bossHealth,marchWave,citadelTiles,size} from './data.js';
const skies=['폭우','질풍','지진','폭염','유성우','자기 폭풍'];
const skyNear=(u,v,d)=>Math.hypot(u.x-v.x,u.y-v.y)<d;
export const monarchs={
 anvil42:['녹슨 집행관','#ff874e','dash ring fan'],
 moth42:['유리날개 나방','#83ecff','fan beam fork'],
 reef42:['심해의 종지기','#de97ff','spiral echo ring'],
 winterStar:['겨울별의 파수꾼','#91efff','ice snow skate snow ice'],
 riders:['황혼의 기수','#cf8aff','fan dash beam ring'],
 emberKnight:['화염 기사','#ff7d4e','dash fan dash'],
 rimeKnight:['서리 기사','#74ffff','beam ring beam'],
 galeKnight:['폭풍 기사','#88ec99','spiral fan dash'],
 static34:['결손의 기록관','#75ffec','beam ring dash'],
 umbra:['적월 산양','#ff416a','beam ring beam fork'],
 omega:['오메가 사탄','#f36833','beam spiral fan blink ring'],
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
export function bossKind(level,wave,final=false,interval=7){
 if(final)return level>=6?'static34':level>=5?'umbra':level===4?'riders':level>=2?'eclipse':'flux';
 if(wave===35)return 'sentinel';
 if(wave===30)return ['abyss','dawn','heart'][Math.min(2,level)];
 if(level>=3)return ['anvil42','moth42','reef42','abyss','dawn'][(Math.floor(wave/interval)+4)%5];
 const pool=['ram','eye','wasp',...['abyss','dawn'].slice(0,level)];
 return pool[(wave/interval-1)%pool.length];
}
export function crownBoss(s,t,final,forced){
 const lv=s.rules.clears||0,kind=forced||bossKind(lv,s.wave,final,bossInterval(s.rules));
 const [title,tint,pattern]=monarchs[kind];
 delete t.frozenKind;
 const wave=s.rules.practice?({abyss:30,dawn:30,heart:30,sentinel:35,ram:7,eye:14,wasp:21}[kind]||21):s.wave;
 const hp=Math.round((final?(s.rules.practice&&kind==="omega"?72000:23500):wave===35?31450:wave===30?23000:1150+wave*175)*(1+.27*lv)*bossHealth(s.rules));
 Object.assign(t,{boss:kind,title,tint,pattern:pattern.split(' '),maxHp:hp,hp,cool:.35,wind:null,cycle:0,power:final?Math.round((30+lv*4)*1.3):wave===30?48+4*lv:17+wave*.44+lv*2,range:275});
 if(['anvil42','moth42','reef42'].includes(kind)){
   t.hp=t.maxHp=Math.round(hp*1.14);t.power=Math.round(t.power*1.08);
 }
 if(final){
   t.stage=1;t.finalForm=true;
   if(kind==="static34")t.hp=t.maxHp=Math.round(t.hp*2.35);
   if(kind==="umbra")t.hp=t.maxHp=Math.round(t.hp*2.1);
   if(kind==='riders')t.hp=t.maxHp=Math.round(t.hp*1.65);
   s.red=true;t.zone='붉은샛';}
}
// Only a destroyed, unawakened fourth-mutation citadel opens the seal.
// Old saves already fighting a mobile emperor retain that encounter.
function openThrone(b){
 const s=b.state,cx=s.cols/2,cy=s.cols/3;
 const occupied=[...s.buildings,...s.bases].filter(u=>u.hp>0);
 let best=Infinity,spot;
 for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){
   const x=(cx+dx+.5)*32,y=(cy+dy+.5)*32;
   const cost=dx*dx+dy*dy+occupied.reduce((n,v)=>n+(skyNear(v,{x,y},42)?500:skyNear(v,{x,y},154)?3:0),0);
   if(cost<best){spot={x,y};best=cost;}
 }
 s.throne={...spot,step:'seal',enraged:s.wave>=marchWave(s.rules),opened:s.time};
 // Clear the central floor and connect it to the map's ten-tile road grid.
 const col=spot.x>>5,row=spot.y>>5;
 for(let y=row-7;y<=row+7;y++)for(let x=col-8;x<=col+8;x++){
   if(!b.ground(x,y))b.map[y*s.cols+x]=0;
 }
 s.landRev=(s.landRev||0)+1;b.grid();
 s.vote=null;s.market=null;s.restUntil=0;s.sky=null;s.strikes=[];
 s.pending=s.pending.filter(o=>o.base!==-2);
 b.floatText(s.hero,'붉은샛 함락 · 중앙 봉인이 열렸다','#ffe495');
}
// Keep the expedition snapshot in the save, outside the replicated throne HUD.
function muster(b,a){
 const s=b.state,core=s.buildings.find(v=>v.type==='core'&&v.hp>0);
 if(!core)return false;
 const army=s.friends.filter(v=>v.hp>0);
 s.reserve={buildings:s.buildings.filter(v=>v.hp>0),friends:army,drops:s.drops};
 a.troops=army.length;
 s.buildings=[{...core,x:a.x,y:a.y+208,hp:core.maxHp,queue:[],cool:0}];
 s.bases=[];s.enemies=[];s.drops=[];s.pending=[];s.unresolved=[];s.bolts=[];
 b.shots=[];b.clearTeamShots?.();b.grid();
 const heroes=[s.hero,...(s.others||[])];
 heroes.forEach((h,i)=>{
   h.x=a.x+(i-(heroes.length-1)/2)*26;h.y=a.y+15;h.safe=Math.max(h.safe||0,s.time+2.4);
 });
 // 25 columns by 12 rows fit all 300 units inside the cleared arena.
 const columns=Math.min(25,Math.max(5,Math.ceil(Math.sqrt(army.length*2))));
 s.friends=army.slice().sort((l,r)=>l.range-r.range).map((u,i)=>{
   const col=i%columns,row=Math.floor(i/columns),width=Math.min(columns,army.length-row*columns);
   return {...u,x:a.x+(col-(width-1)/2)*19,y:a.y+40+row*13,order:{imperial:true}};
 });
 b.floatText(s.hero,'최후의 전투 · 병력 '+army.length+'기 집결','#ffdc87');
 return true;
}
export function throneStep(b){
 const s=b.state,a=s.throne;
 if(!a)return;
 if(a.step==='seal'){
   if(![s.hero,...(s.others||[])].some(h=>h.hp>0&&skyNear(h,a,39)))return;
   if(!muster(b,a))return;
   a.step='rising';a.start=s.time;
   b.effects.push({kind:'burst',x:a.x,y:a.y,r:122,life:.25,color:'#ffdc87'});
   return;
 }
 if(a.step!=='rising'||s.time<a.start+2.4)return;
 a.step='fight';
 const head={id:s.id++,x:a.x,y:a.y-102,type:'heavy',speed:0,part:'head',order:null};
 crownBoss(s,head,true,'eclipse');
 if(a.enraged){head.maxHp*=2;head.hp=head.maxHp;head.power*=2;}
 Object.assign(head,{zone:'황제의 옥좌',title:'대식의 황제 · 머리',cool:1.45,locked:true});
 a.head=head.id;
 s.enemies.push(head);
 for(const side of [-1,1]){
   const hp=Math.round(head.maxHp*.18);
   s.enemies.push({id:s.id++,type:'heavy',part:side<0?'left':'right',side,master:head.id,
     x:a.x+side*119,y:a.y-12,boss:'gauntlet',zone:'황제의 옥좌',title:side<0?'왼손':'오른손',
     tint:side<0?'#ffa24e':'#c697ff',hp,maxHp:hp,power:head.power*.8,range:375,speed:0,
     cool:side<0?.6:2.1,cycle:0,order:null});
 }
 for(const v of s.enemies)if(v.part)b.effects.push({kind:'burst',x:v.x,y:v.y,r:76,life:.25,color:v.tint});
}

export function siege(b){
 const s=b.state;
 if(s.rules.trial)return;
 const citadel=s.bases.find(t=>t.id===-2);
 if(!citadel)return;
 if(!s.rules.endless&&s.rules.clears===3&&!citadel.boss&&citadel.hp<=0){
   if(!s.throne)openThrone(b);
   return;
 }
 if(!s.rules.endless&&s.rules.clears!==3&&!citadel.boss&&(citadel.hp<=0||citadel.hp<citadel.maxHp||[s.hero,...(s.others||[]),...s.friends].some(v=>v.hp>0&&skyNear(v,citadel,size*citadelTiles+.001)))){
   citadel.home={x:citadel.x,y:citadel.y};
   crownBoss(s,citadel,true);
   b.grid();
 }
 if((s.wave%bossInterval(s.rules)===0||s.wave===30||s.wave===35)&&s.wave>0&&s.lastBossWave!==s.wave){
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
   const ice=s.rules.region==='ice';
   const list=(ice?['폭설','우박','혹한','자기 폭풍']:skies).filter(v=>v!==s.lastSky);
   s.sky=s.lastSky=ice&&s.lastSky!=="크레바스"&&b.random()<.07?"크레바스":list[Math.floor(b.random()*list.length)];s.skyEnd=s.time+22;s.nextSky=s.time+105;s.nextStrike=s.time+2;
 }
 if(s.time>=s.skyEnd)s.sky=null;
 if(s.sky&&s.time>=s.nextStrike){
   s.nextStrike+=4;
   if(s.sky==='혹한')for(const f of s.friends)if(f.hp>1)f.hp=Math.max(1,f.hp*.96);
   if(s.sky==='크레바스'){
     s.nextStrike=s.skyEnd+1;
     const candidates=s.buildings.filter(t=>t.type!=='core'&&t.hp>0);
     if(candidates.length){
       const t=candidates[Math.floor(b.random()*candidates.length)];
       s.strikes.push({x:t.x,y:t.y,r:20,at:s.time+3,quake:t.id,rift:true});
     }
   }
   if(s.sky==='지진'){
     s.nextStrike=s.skyEnd+1;
     const pool=s.buildings.filter(v=>v.type!=='core'&&v.hp>0);
     for(let i=0,n=Math.ceil(pool.length*.09);i<n;i++){
       const t=pool.splice(Math.floor(b.random()*pool.length),1)[0];
       s.strikes.push({x:t.x,y:t.y,r:20,at:s.time+2,quake:t.id});
     }
   }
   if(s.sky==='우박'||s.sky==='폭우'||s.sky==='유성우'){
     const list=s.sky!=='유성우'?[s.hero,...(s.others||[]),...s.enemies.slice(0,2)]:s.enemies.slice(-4);
     for(const u of list)if(u.hp>0)s.strikes.push({x:u.x,y:u.y,r:41,at:s.time+1.35,meteor:s.sky==='유성우'});
   }
   if(s.sky==='자기 폭풍')for(const f of s.enemies)f.chill=Math.max(f.chill||0,2.5);
 }
 s.strikes=s.strikes.filter(p=>{
   if(s.time<p.at)return true;
   b.effects.push({kind:'burst',r:p.r,x:p.x,y:p.y,life:.27,color:'#93ffff'});
   if(p.quake){const t=s.buildings.find(v=>v.id===p.quake&&v.type!=='core');if(t){
     if(t.hp>0&&!p.rift)t.quakeExempt50=true;
     t.hp=0;
     if(p.rift){b.map[(t.y>>5)*s.cols+(t.x>>5)]=6;s.landRev=(s.landRev||0)+1;b.grid();b.floatText(t,'크레바스 · 개간 키트로 복구','#adeaff');}
   }}
   else{
     for(const t of s.enemies)if(skyNear(t,p,p.r))t.hp=Math.max(healthFloor(t,s.time),t.hp-(p.meteor?140:70));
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
 const march=marchWave(s.rules);
 if(s.wave>=march-5&&!s.rules.trial&&!s.omen){s.omen=true;b.floatText(s.hero,'붉은샛 각성 · '+march+'차에 침공합니다','#ff8368')}
 if(s.wave<march||s.march||s.rules.trial)return;
 const base=s.bases.find(v=>v.id===-2);
 if(!base)return;
 if(!s.rules.ultra&&s.rules.clears===3&&!base.boss){
   s.march=true;
   for(const u of s.enemies)if(!u.boss&&!u.enraged){u.enraged=true;u.hp*=2;u.maxHp*=2;u.power*=2;}
   b.floatText(s.hero,'황제 격노 · 붉은샛을 파괴하세요','#ff9367');
   return;
 }
 s.bases=s.bases.filter(u=>u!==base);b.grid();
 if(!base.finalForm)crownBoss(s,base,true);
 for(const v of s.enemies)if(v.master===base.id){v.master=s.id;v.march=true;}
 
 base.id=s.id++;base.type='heavy';base.march=s.march=true;
 base.maxHp*=2;base.hp=base.maxHp;base.power*=2;base.speed=84;base.wave=march;base.returning=false;delete base.home;
 s.enemies.push(base);
 for(const u of s.enemies)if(!u.boss&&!u.enraged&&u.hp>0){
   u.enraged=true;u.hp*=2;u.maxHp*=2;u.power*=2;
 }
 for(const order of s.pending)if(order.base===-2)order.home={x:base.x,y:base.y,id:-2,hp:1};
 b.floatText(s.hero,'최후의 진격 · 적 전력 두 배','#ff6655');
}

// Reuse the fort, squad and terrain for the night siege. Keep campaign wave
// intact so survival scores and mutation progress cannot be counted twice.
const nightOrder=[
 ['ram','eye'],['wasp','emberKnight'],['abyss','rimeKnight'],
 ['dawn','galeKnight'],['heart','riders'],['flux'],['eclipse'],['umbra'],['static34'],['omega']
];
export function crossGate(b,enter){
 const s=b.state;if(!s.portal||(s.rules.ultra||s.rules.superHard)&&!enter)return;
 s.portal=false;
 if(!enter){s.status='won';return;}
 if(s.reserve){
   const {buildings,friends,drops}=s.reserve;
   s.buildings=buildings;s.friends=friends;s.drops=drops;
   delete s.reserve;
   b.floatText(s.buildings.find(v=>v.type==='core'),'원정대 복귀 · '+friends.length+'기','#8fffe6');
 }
 s.throne=null;s.dark=0;s.march=false;s.bases=[];s.unresolved=[];s.pending=[];s.enemies=[];s.bolts=[];
 s.sky=null;s.skyEnd=0;s.strikes=[];s.counter=null;b.shots=[];b.clearTeamShots?.();s.market=null;s.vote=null;s.delayed=false;
 s.restUntil=s.next=s.time+30;b.grid();
 const core=s.buildings.find(u=>u.type==='core');
 core.hp=core.maxHp;
 for(const h of [s.hero,...s.others||[]]){
   h.hp=h.maxHp;h.safe=s.time+4;
   h.x=core.x;h.y=core.y;
   for(let k=0;k<24;k++){
     const x=(core.x>>5)+Math.round(2*Math.cos(k)),y=(core.y>>5)+Math.round(2*Math.sin(k));
     if(b.passable(x,y,true)){h.x=x*32+16;h.y=y*32+16;break;}
   }
 }
}
function rift(b,core,n){
 const distances=b.field(core.x>>5,core.y>>5,true);
 for(let j=0;j<240;j++){
   const a=n*2.4+j*.39,r=14-Math.floor(j/24);
   const x=(core.x>>5)+Math.round(r*Math.cos(a)),y=(core.y>>5)+Math.round(r*Math.sin(a));
   if(b.passable(x,y)&&b.passable(x-1,y)&&distances[y*b.state.cols+x]>=0)return {x:x*32+16,y:y*32+16};
 }
 return {x:b.state.hero.x,y:b.state.hero.y};
}
export function nightSiege(b,core){
 const s=b.state;
 if(!core||s.unresolved.length||s.dark>=10)return;
 const n=s.dark+1;
 s.rift??=rift(b,core,n);
 if(s.time<s.next||s.vote&&!s.vote.locked)return;
 const gate=s.rift,wave=100+n,group=nightOrder[n-1],start=s.enemies.length;
 const hp=[4750,6000,7250,8500,9750,15000,19000,23000,27000,72000][n-1];
 for(const [i,kind] of group.entries()){
   if(!b.spawn(gate,'enemies','heavy',i)){
     s.enemies.length=start;s.rift=null;return;
   }
   const boss=s.enemies.at(-1);
   // The lone twilight rider has no escort or phase lock.
   crownBoss(s,boss,n>=6,kind);
   boss.wave=wave;boss.march=true;boss.speed=65;boss.zone='다크룸';
   boss.cool+=i*.72;
   boss.maxHp=boss.hp=Math.round(hp*(1+.18*(s.rules.clears||0))*bossHealth(s.rules));
   boss.power=Math.round((20+n*2)*(n>=6?1.3:1));
 }
 s.dark=n;s.rift=null;s.delayed=false;s.unresolved=[wave];s.lastWave=s.time;
 const flanks=[gate,rift(b,core,n+1),rift(b,core,n+2)];
 for(let i=0;i<10+3*n;i++)if(b.spawn(flanks[i%3],'enemies',['runner','heavy','gyro','caster','echoBot'][i%5],i)){
   const v=s.enemies.at(-1);v.wave=wave;v.hp=v.maxHp*=2+n*.48;v.cool=i*.09;v.speed*=.9+(i%6)*.04;
 }
}
export function bossStages(b){
 const s=b.state;
 for(const u of s.enemies.concat(s.bases)){
   if(!u.finalForm||u.hp<=0)continue;
   const pursuit=u.boss==='flux'&&s.afterMask&&s.dark==null&&(s.rules.superHard||s.rules.ultra);
   if(u.boss==='flux'&&u.stage===2&&!u.lastStand&&u.hp<=u.maxHp*.1+.001){
     u.lastStand=true;u.mask=null;u.repeatMove=null;u.dash=0;
     const duration=pursuit?5:1.38;
     if(pursuit)u.gateUntil=s.time+duration;
     u.wind={type:'vanish',time:duration,left:duration,len:360};
     b.floatText(u,'마지막 잔상 · 원형 탄막','#ff9367');
   }
   if(u.boss==='riders'&&u.stage===1&&!u.escort){
     u.escort=true;b.floatText(u,'세 기사를 쓰러뜨려 봉인 해제',u.tint);
     for(const [i,kind] of ['emberKnight','rimeKnight','galeKnight'].entries()){
       if(b.spawn(u,'enemies','heavy',i+1)){
         const v=s.enemies.at(-1);crownBoss(s,v,false,kind);
         v.hp=v.maxHp=Math.round(u.maxHp*.11);v.speed=79;v.master=u.id;v.wave=u.wave;v.march=u.march;
       }
     }
   }
   if(u.part==='head')u.locked=s.enemies.some(v=>v.master===u.id&&v.part&&v.hp>0);
   if(u.boss==='riders')u.locked=u.stage===1&&u.hp<=u.maxHp*.5&&s.enemies.some(v=>v.master===u.id&&v.hp>0);
   if(u.stage===2||u.hp>u.maxHp*.5)continue;
   if(u.locked)continue;
   if(pursuit)u.gateUntil=s.time+5;
   u.stage=2;u.turn33=0;u.retreat=0;u.sweep=0;u.wind=null;u.repeatMove=null;u.mask=null;u.deckIndex=0;u.dash=0;u.cool=1.1;u.cycle=0;
   if(u.boss==='umbra'){
     u.body33={x:u.x,y:u.y+45};const gain=Math.round(u.maxHp*.18);u.hp+=gain;u.maxHp+=gain;
   }
   u.title=({static34:'결손의 기록관 · 삭제된 성역',winterStar:'겨울별의 파수꾼 · 백색 정적',flux:'천면인마 · 잔상의 무도',eclipse:'대식의 황제 · 검은 만찬',riders:'침묵의 해일',umbra:'적월 산양 · 핏빛 성흔',omega:'오메가 사탄 · 종언의 왕좌'})[u.boss];
   u.tint=({static34:'#ff588b',winterStar:'#7be7ff',riders:'#59e2ff',flux:'#cf9dff',eclipse:'#ff9a47',omega:'#ffcc52',umbra:'#ff284f'})[u.boss];
   if(u.part==='head'){
     u.title='대식의 황제 · 끝없는 허기';u.cool=1.6;s.bolts.length=0;
     s.throne.second=s.time;
     for(const v of s.enemies)if(v.retainer===u.id)v.hp=0;
   }
   b.effects.push({kind:'burst',x:u.x,y:u.y,r:120,life:.25,color:u.tint});
   b.floatText(u,'Ⅱ · '+u.title,u.tint);
 }
}
