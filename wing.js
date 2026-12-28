import {fieldOptions,stationAction} from './outpost.js';
// Companions travel with their owner. Shared fixed palette for camp and field.
export const flock=[
 ['호박벌','ffbb48',0],['가시콩','94dc78',1],['이슬비','72e1ff',2],['불씨','ff8269',3],['밤나방','be96ff',4],['톱니쥐','91bfc8',5],['솜별','ffe2cc',6],
 ['쌍꼬리','fff479',1],['서리여우','8cbfff',2],['용암새','ff6952',3],['달토끼','cdadff',4],['청동매','73e9c1',5],['별가루','fff6dc',6],['소나기','53bcff',7],['잎도마뱀','adf560',8],['홍옥룡','ff7f93',9],['모래벌','ffc34a',0],
 ['천둥고래','4dfff3',7],['유성사자','ffc735',8],['백야룡','ff83ed',9],['빙하늑대','82acff',2],['태양불사조','ff573e',3]
].map(([name,color,kind],id)=>({id,name,color:'#'+color,kind,stars:id<7?1:id<17?2:3,
 skill:['속사','갈래탄','냉각','발화','연쇄','관통','구체 확산','낙뢰','회전 폭발','삼중 광선'][kind]}));
export function recruit(profile,random=Math.random){
 if(profile.cores<500)return null;
 const n=random(),stars=n<.75?1:n<.99?2:3,group=flock.filter(t=>!t.exclusive&&t.stars===stars);
 const pet=group[Math.floor(random()*group.length)],owned=profile.pets??=[];
 const duplicate=owned.includes(pet.id);
 profile.cores-=duplicate?400:500;
 if(!duplicate){owned.push(pet.id);profile.pet??=pet.id;}
 return {pet,duplicate};
}
export function pixelPet(c,id,x,y,t){
 const pet=flock[id];if(!pet)return;
 c.save();c.translate(Math.round(x),Math.round(y+2*Math.sin(t*5)));
 const dot=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const ink='#11172b',a=pet.color;
 for(const k of [-1,1]){
   const f=pet.kind%3,wing=Math.round(2*Math.sin(10*t));
   dot(k*8-3,-3+wing,6,5,ink);dot(k*8-2,-2+wing,4,3,a);
   dot(k*4-2,-8-f,4,5+f,ink);dot(k*4-1,-7-f,2,4,a);
 }
 if(pet.exclusive){
   for(const k of [-1,1])for(let j=0;j<4;j++){
     const a=k*(8+j*2)-1,d=-5-j*2+Math.round(2*Math.sin(t*5));
     dot(a,d,3,9-j,ink);dot(a,d,2,7-j,j%2?'#cb96ff':pet.color);
   }
   dot(-6,-11,12,4,'#f8ad50');dot(-2,-14,4,6,'#fff3b4');
 }
 if(pet.stars===3){
   for(let k=0;k<8;k++)dot(Math.round(13*Math.cos(t+k*.785)),Math.round(10*Math.sin(t+k*.785)),2,2,a);
 }
 for(const k of [-1,1]){
   if(id%4===0){dot(k*10-2,-7,4,6,ink);dot(k*10-1,-6,2,4,'#ffeeb7')}
   if(id%4===1){dot(k*5-2,5,4,5,ink);dot(k*5-1,6,2,3,a)}
   if(id%4===2){dot(k*4-1,-11,3,6,a);dot(k*6-1,-12,2,3,ink)}
   if(id%4===3)dot(k*7-2,4,4,4,a);
 }
 dot(-6,-5,13,11,ink);dot(-4,-6,9,14,ink);dot(-5,-4,11,9,a);
 dot(-3,-5,6,2,'#ffffffaa');dot(-4,-1,9,4,ink);
 for(const k of [-3,2])dot(k,-1,2,2,'white');
 dot(-1,5,3,3,a);
 for(let j=0;j<pet.stars;j++)dot((1-pet.stars)*3+6*j,-12-(id%2),3,2,'#ffe380');
 c.restore();
}
export function petStats(p,h={}){
 const k=p.kind;
 const power=(p.exclusive?39:[0,9,17,30][p.stars])*(h.petBoost||100)/100*(h.evolved?1.15:1)*(h.trait==='fierce'?1.1:1);
 return {power,damage:power*(k===5||k===7?1.6:1),
   rate:(.98-.14*p.stars)*(k===0?.5:1)*(h.trait==='swift'?.91:1),
   range:165+32*p.stars+(h.trait==='far'?60:0),radius:k===8?95:k===6?68:0,
   extras:[0,1,0,0,2,1,4,0,7,2][k],extraMul:k===9?1:.65};
}
export function petDescription(p,h={}){
 const k=p.kind,s=petStats(p,h),n=x=>String(Math.round(x*100)/100);
 const extra=n(s.power*s.extraMul),more='추가 '+s.extras+'기 × '+extra;
 const effect=[
   '빠른 단일 표적 공격',more+' (주변 130)', '1.5초 냉각 · 일반 적 이속 −40%',
   '추가 피해 '+n(s.power*.45)+' · 3초 발화 (기본 6/초)',
   more+' · 연쇄 범위 130',more+' · 직선 관통 (130 이내)',more+' · 폭발 반경 68',
   '낙뢰 · 감전 1.5초간 초당 4 피해',more+' · 폭발 반경 95',more+' · 삼중 광선 (주변 130)'
 ][k];
 const title=['벌침 속사','가시 분열','얼음 바늘','불씨탄','전류 사슬','관통 톱니','별빛 폭발','쌍갈래 가시','서리 결정','용암탄','달빛 전류','회전 칼날','별가루 폭발','낙뢰','맹독 포물탄','홍옥 광선','모래침','삼중 낙뢰','유성 폭발','백야 광선','빙하 송곳니','불사조 화염탄','월식 삼중 광선'][p.id];
 return title+' | 피해 '+n(s.damage)+' · '+n(s.rate)+'초마다 · 사거리 '+s.range+' | '+effect+(p.id===14?' · 적 유닛 중독 2초 (기본 4/초)':'');
}
export function assistWing(b){
 const s=b.state,h=s.hero,p=flock[h.pet];
 if(!p||h.hp<=0||s.rules.trial)return;
 const pending=flights46.get(h);
 if(pending){
   if(!pending.stats.radius&&pending.fx){pending.fx.tx=pending.t.x;pending.fx.ty=pending.t.y}
   if(s.time<pending.at)return;
   flights46.delete(h);
   if(pending.p===p)land46(b,h,p,pending);
 }
 if(h.petAt>s.time)return;
 const stats=petStats(p,h),t=b.nearest(h,s.enemies.concat(s.bases),stats.range);
 h.petAt=s.time+(t?stats.rate:.18);
 if(!t)return;
 const delay=travel46(p),shot={t,p,stats,x:h.x-22,y:h.y-18,tx:t.x,ty:t.y,at:s.time+delay};
 if(delay){
   flights46.set(h,shot);
   b.effects.push(shot.fx={kind:'pet46',x:shot.x,y:shot.y,tx:t.x,ty:t.y,r:p.id,life:delay+.19});
 }else land46(b,h,p,shot);
}
const flights46=new WeakMap();
function travel46(p){return p.id===14?.4:[.1,.15,.17,.2,0,.16,.24,0,.26,0][p.kind]}
function land46(b,h,p,shot){
 const s=b.state,k=p.kind,{stats,t}=shot,{power,radius}=stats;
 const poison=p.id===14,origin={x:shot.x,y:shot.y},center=radius?{x:shot.tx,y:shot.ty}:t;
 const hit=(u,mul,fx=true)=>{
   if(poison&&u.id>0){u.acid=Math.max(u.acid||0,2);u.dotOwner=h.id}
   b.damage(h,u,mul*power,true,'impact');
   if(fx)b.effects.push({kind:'pet46',x:origin.x,y:origin.y,tx:u.x,ty:u.y,r:p.id,life:.19});
 };
 const primary=t.hp>0&&(s.enemies.includes(t)||s.bases.includes(t))&&(!radius||Math.hypot(t.x-center.x,t.y-center.y)<=radius);
 if(primary){
   hit(t,k===5||k===7?1.6:1,!travel46(p));
   if(k===2)t.chill=Math.max(t.chill||0,1.5);
   if(k===3){t.dotOwner=h.id;t.burn=3;hit(t,.45,false)}
   if(k===7&&t.id>0){t.shock45=1.5;t.sparkOwner45=h.id}
 }else if(!radius)return;
 let left=stats.extras;
 for(const u of s.enemies){
   if(!left)break;
   if(u===t||u.hp<=0)continue;
   const dx=t.x-shot.x,dy=t.y-shot.y;
   if(k===5&&(Math.abs((u.x-t.x)*dy-(u.y-t.y)*dx)>14*Math.hypot(dx,dy)||(u.x-t.x)*dx+(u.y-t.y)*dy<0))continue;
   if(Math.hypot(center.x-u.x,center.y-u.y)>(radius||130))continue;
   if(k===4){origin.x=t.x;origin.y=t.y}
   if(k===1||k===5)b.effects.push({kind:'pet46',x:t.x,y:t.y,tx:u.x,ty:u.y,r:p.id,life:travel46(p)+.19});
   hit(u,stats.extraMul,k===4||k===9);left--;
 }
}

// Winter archive. Days are UTC epoch days shifted to Korea, independent of device timezone.
export const koreaDay=ms=>Math.floor((ms+32400000)/86400000);
export const winterOpen=ms=>ms>=Date.parse('2026-12-22T00:00:00+09:00')&&ms<Date.parse('2027-01-01T00:00:00+09:00');
export const winterKit=[
 ['소나무 활',4],['은방울',0,4],['털장화',0,0,5],['별빛 안경',0,0,0,7],['눈송이 깃',0,0,0,0,12],['난로 장갑',2,2],['산타 모자',2,0,2],
 ['빙하 석궁',8],['종탑 태엽',0,8],['썰매 부츠',0,0,9],['서리 망원경',0,0,0,14],['혜성 촉',4,0,0,0,15],['호두까기 검',4,4],['순록 뿔',4,0,4],['유리 구슬',0,4,0,8],['겨울 망토',0,0,5,7],['선물 리본',0,4,4],
 ['북극성 왕관',7,6],['백야의 창',9,0,0,9],['루돌프 엔진',0,8,7],['성야의 지팡이',6,0,0,10,14],['눈보라 날개',5,4,5]
].map(([name,...values],id)=>{
 const mods={},parts=[];
 ['damage','rate','speed','range','velocity'].forEach((k,i)=>{
   if(values[i]){mods[k]=values[i];parts.push(['공격력','공속','이속','사거리','탄속'][i]+' +'+values[i]+'%')}
 });
 return {id,name,mods,skill:parts.join(' · '),stars:id<7?1:id<17?2:3,kit:true};
});
export function recordSpend(p,label,cost,at){
 if(!Number.isSafeInteger(cost)||cost<=0)return;
 p.spentTotal=(p.spentTotal||0)+cost;
 p.spendLog=[{at,label,cost,left:p.cores},...(p.spendLog||[]).slice(0,99)];
}
export function winterAction(p,op,now,random=Math.random){
 const before=p?.cores;
 const result=applyWinter(p,op,now,random);
 if(!result.error&&p.cores<before){
   const label=result.label|| (op.action==='dual'?'두 번째 장비 칸 해금':
     op.action==='strike'?benchInfo(p,op.kind,op.id).item.name+' +'+(op.level+1)+' 강화':
     op.action==='buyPack'?(op.kind==='pet'?'SSR 펫':'SSR 장비팩'):
     '장비 획득 ×'+result.lot.length);
   recordSpend(p,label,before-p.cores,now);
 }
 return result;
}
function applyWinter(p,op,now,random){
 if(!p||!Number.isSafeInteger(p.cores))return {error:'저장 상태를 확인하세요'};
 if(op?.action==='festival'||op?.action==='voucher')return festiveGift(p,op,now,random);
 if(op&&typeof op==='object')return atelier(p,op,now,random);
 if(op==='claim'){
   const day=koreaDay(now);
   if(p.attended>=day)return {error:'오늘은 이미 출석했어요'};
   const count=(p.stamps||0)%7+1,reward=count===7?150:50;
   p.attended=day;p.stamps=count;p.cores+=reward;
   return {reward};
 }
 const count=op==='one'?1:op==='ten'?10:0;
 if(!count||!winterOpen(now))return {error:'크리스마스 픽업 기간이 아닙니다'};
 if(p.cores<count*500)return {error:'코어가 부족합니다'};
 const owned=p.winterOwned??=[],lot=[];
 for(let i=0;i<count;i++){
   const roll=random(),stars=roll<.75?1:roll<.99?2:3;
   const group=winterKit.filter(g=>!g.exclusive&&g.stars===stars);
   const pet=group[Math.floor(random()*group.length)],duplicate=owned.includes(pet.id);
   if(!duplicate)owned.push(pet.id);
   p.cores-=duplicate?400:500;
   lot.push({pet,duplicate});
 }
 return {lot};
}

// 3.0 Atelier. Numbered archive entries are never mixed into random pickup pools.
flock.push({id:22,name:'황혼의 월식룡',kind:9,color:'#95ffef',stars:3,exclusive:true,skill:'월식 삼중 광선 · 최대 3명에게 기본 피해 39'});
winterKit.push(
 {id:22,name:'황혼의 면류관',kit:true,stars:3,exclusive:true,mods:{damage:10,rate:7},skill:'공격력 +10% · 공속 +7%'},
 {id:23,name:'새벽빛 날개',kit:true,stars:3,exclusive:true,mods:{speed:12,range:14},skill:'이속 +12% · 사거리 +14%'});
// Keep old archive IDs stable for saved games and cooperative loadouts.
for(const [name,stars,mods] of [
 ['김준혁의 양말',1,{speed:7,rate:1}],
 ['김준혁의 모자',2,{damage:9,rate:2}],
 ['김준혁의 안경',3,{damage:10,range:12,velocity:5}]
]){
 const labels={damage:'공격력',rate:'공속',speed:'이속',range:'사거리',velocity:'탄속'};
 winterKit.push({id:winterKit.length,name,stars,mods,kit:true,skill:Object.entries(mods).map(([k,v])=>labels[k]+' +'+v+'%').join(' · ')});
}
export const shopPacks={pet:[22],gear:[22,23]};
export const benchInfo=(p,kind,id)=>{
 const pet=kind==='pet',item=(pet?flock:winterKit)[id],key=kind+'-'+id;
 if(!item||!Number.isInteger(id)||!['pet','gear'].includes(kind)||!(pet?p.pets:p.winterOwned)?.includes(id))return null;
 const piece=p.smith?.[key],level=piece?.level||0;
 const power=piece?Math.max(100+10*level,Math.min(100+15*level,(piece.power||100)-(piece.balance52?0:10*level))):100;
 return {key,item,slot:pet?'pet':'winter',level,power,cost:[0,300,1800,3000][item.stars]*(level+1)};
};
export function syncForge52(p,state){
 const h=state?.hero;if(!h)return;
 for(const [slot,boost,kind] of [['pet','petBoost','pet'],['winter','gearBoost','gear'],['winter2','gearBoost2','gear']]){
   if(h[slot]==null)continue;
   const entry=benchInfo(p,kind,h[slot]);
   if(!entry){h[slot]=null;delete h[boost];if(kind==='pet'){h.evolved=false;h.trait=null;}continue;}
   if(h[boost]>100){if(entry.level)h[boost]=Math.min(h[boost],entry.power);else delete h[boost];}
 }
}
export function wearGear(p,id,plus,second){
 const entry=benchInfo(p,'gear',id);
 if(!entry||second&&!p.dual||plus&&!entry.level)return;
 const slot=second?'winter2':'winter',other=second?'winter':'winter2';
 if(p[other]===id)return;
 const k=second?'gear2':'gear',strong=p.strong??={};
 const remove=p[slot]===id&&!!plus===(strong[k]===entry.key);
 p[slot]=remove?null:id;strong[k]=!remove&&plus?entry.key:null;
}
export function outfit(p){
 const result=fieldOptions(p);
 const extra=p.dual&&p.winter2!==p.winter&&benchInfo(p,'gear',p.winter2);
 if(extra){
   result.winter2=p.winter2;
   if(extra.level&&p.strong?.gear2===extra.key)result.gearBoost2=extra.power;
 }
 for(const kind of ['pet','gear']){
   const slot=kind==='pet'?'pet':'winter',entry=benchInfo(p,kind,p[slot]);
   if(entry&&entry.level&&p.strong?.[kind]===entry.key)result[kind+'Boost']=entry.power;
 }
 return result;
}
export const errands=[
 ['kills',20,'적 20기 처치',30],['kills',60,'적 60기 처치',50],['wave',3,'3차 공세 도달',30],
 ['wave',6,'6차 공세 도달',50],['wall',5,'방벽 5개 유지',30],['gun',3,'포탑 3기 유지',40],
 ['mine',2,'채굴기 2개 유지',40],['army',3,'부대원 3명 유지',40],['time',150,'150초 생존',40]
];
export function questBoard(p,day){
 if(p.errands?.day===day)return p.errands;
 let seed=day^0xb122;
 const ids=[];
 while(ids.length<3){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const n=Math.floor(seed/4294967296*errands.length);
   if(!ids.some(i=>errands[i][0]===errands[n][0]))ids.push(n);
 }
 return p.errands={day,ids,best:{},taken:[]};
}
export function atelier(p,op,now,random=Math.random){
 const fail=error=>({error});
 if(op.action==='station'||op.action==='farm')return stationAction(p,op,now);
 if(op.action==='dual'){
   if(p.dual||p.cores<10000)return fail('이미 해금했거나 코어가 부족합니다.');
   p.cores-=10000;p.dual=true;p.winter2=null;return {opened:true};
 }
 if(op.action==='claimWeek'){
   const q=weekLog(p,now),i=op.id;
   if(op.week!==q.week||!Number.isInteger(i)||!weekGoals[i]||q.taken.includes(i))return fail('이미 지급됐거나 만료된 주간 의뢰입니다.');
   const [stat,goal,,,reward]=weekGoals[i];
   if(!(q[stat]>=goal))return fail('목표를 달성하세요.');
   q.taken.push(i);p.cores+=reward;return {reward};
 }
 if(op.action==='claimTask'){
   const q=questBoard(p,koreaDay(now)),i=op.id;
   if(q.day!==op.day||!q.ids.includes(i)||q.taken.includes(i))return fail('이미 지급됐거나 만료된 의뢰입니다.');
   const [stat,goal,,reward]=errands[i];
   if(!(q.best[stat]>=goal))return fail('목표를 달성하세요.');
   q.taken.push(i);p.cores+=reward;return {reward};
 }
 if(!['pet','gear'].includes(op.kind))return fail('종류 오류');
 const {kind,id}=op;
 if(op.action==='buyPack')return fail('판매 종료');
 const entry=benchInfo(p,kind,id);
 if(op.action!=='strike'||!entry||entry.level>=4||entry.level!==op.level||p.cores<entry.cost)return fail('강화 조건을 확인하세요.');
 const risky=entry.level>=2,finalStep=entry.level===3;
 if(risky&&op.riskAck!==true)return fail('원본까지 파괴될 수 있다는 경고에 동의해야 합니다.');
 const roll=random();
 const label=entry.item.name+' +'+(entry.level+1);
 p.cores-=entry.cost;p.forgeReset51=true;
 if(risky&&roll<(finalStep?.33:.10)){
   delete p.smith?.[entry.key];
   for(const k of Object.keys(p.strong||{}))if(p.strong[k]===entry.key)delete p.strong[k];
   if(kind==='pet'){
     p.pets=p.pets.filter(v=>v!==id);
     if(p.pet===id)p.pet=null;
     if(p.evolved)delete p.evolved[id];
     if(p.station)delete p.station['pet'+id];
     if(p.stationOwned)p.stationOwned=p.stationOwned.filter(k=>!k.startsWith('pet'+id+'/'));
   }else{
     p.winterOwned=p.winterOwned.filter(v=>v!==id);
     if(p.winter===id)p.winter=null;
     if(p.winter2===id)p.winter2=null;
   }
   return {destroyed:true,label:label+' 파괴 · 원본 소멸'};
 }
 if(finalStep&&roll<.55){
   const last=p.smith?.[entry.key]?.lastGain;
   const power=Math.max(120,Math.min(130,entry.power-([10,15].includes(last)?last:15)));
   p.smith[entry.key]={level:2,power,balance52:true};
   return {downgraded:true,power,label:entry.item.name+' 강화 강등 · +3 → +2'};
 }
 if(roll<(finalStep?.66:risky?.15:.05))return {failed:true,label:label+' 강화 실패'};
 const gain=op.perfect===true?15:10;
 const power=Math.min(100+15*(entry.level+1),entry.power+gain);
 (p.smith??={})[entry.key]={level:entry.level+1,power,balance52:true,lastGain:gain};
 if(kind==='gear'){
   const secondary=p.dual&&(p.winter2===id||p.winter!==id&&op.second===true);
   p[secondary?'winter2':'winter']=id;(p.strong??={})[secondary?'gear2':'gear']=entry.key;
 }else{p.pet=id;(p.strong??={}).pet=entry.key;}
 return {power};
}

// Monday midnight KST. Progress is a delta so reloads and repeated frames do not duplicate it.
export const weekGoals=[
 ['kills',50,'경계 근무','적 50기 처치',150],
 ['wave',10,'전선 사수','공세 10회 돌입',200],
 ['time',900,'장기 주둔','15분간 생존',300],
 ['kills',300,'섬멸 작전','적 300기 처치',400],
 ['wave',30,'철벽 방어','공세 30회 돌입',450]
];
export function weekLog(profile,now){
 const week=Math.floor((koreaDay(now)-4)/7);
 if(profile.weekTasks?.week!==week)profile.weekTasks={week,kills:0,wave:0,time:0,taken:[]};
 return profile.weekTasks;
}
export function trackWeek(profile,s,now){
 if(!s.built||s.rules.trial||s.rules.lab)return;
 const q=weekLog(profile,now),prev=s.weekMark;
 const next={week:q.week,kills:s.kills||0,wave:s.wave||0,time:Math.floor(s.time)};
 if(prev?.week===q.week)for(const k of ['kills','wave','time'])q[k]+=Math.max(0,next[k]-prev[k]);
 s.weekMark=next;
}

export const festivalPrizes=['300 코어','공용 뽑기권 10장','1,000 코어','SSR 장비','SSR 펫','2,026 코어','성야의 종'],festivalOdds=[50,3,30,2,2,12,1];
function festiveGift(p,op,now,random){
 const day=koreaDay(now);
 let index,kind=op.kind;
 if(op.action==='festival'){
   if(!winterOpen(now)||p.festivalDay>=day)return {error:'출석 기간과 오늘의 수령 기록을 확인하세요.'};
   const roll=Math.floor(random()*100);
   index=[50,53,83,85,87,99,100].findIndex(n=>roll<n);
   p.festivalDay=day;p.festivalPrize=index;
   if(index===1)p.snowTickets=(p.snowTickets||0)+10;
   else if(index===6){
     const owned=p.stationOwned??=[];
     if(!owned.includes('weapon/noel'))owned.push('weapon/noel');else {p.cores+=2026;return {index,label:'성야의 종 · 중복 +2,026 코어'};}
   }else if(index===3||index===4)kind=index===3?'gear':'pet';
   else p.cores+=[300,0,1000,0,0,2026][index];
   if(index!==3&&index!==4)return {index,label:festivalPrizes[index]};
 }else{
   if(!['gear','pet'].includes(kind)||!(p.snowTickets>0))return {error:'사용 가능한 교환권이 없습니다.'};
   p.snowTickets--;
 }
 const r=index===undefined?random():1,stars=r<.75?1:r<.99?2:3;
 const pool=(kind==='gear'?winterKit:flock).filter(v=>!v.exclusive&&v.stars===stars);
 const owned=p[kind==='gear'?'winterOwned':'pets']??=[];
 const item=pool[Math.floor(random()*pool.length)],duplicate=owned.includes(item.id);
 if(duplicate)p.cores+=100;else owned.push(item.id);
 return {index,label:item.name+(duplicate?' · 중복 +100 코어':'')};
}
