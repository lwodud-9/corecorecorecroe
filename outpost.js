// Permanent choices use one slot per category. A preview never spends currency.
export const upgrades={
 job:{
  duelist:['결투가',1200,'공격력 +14% · 사거리 −10%'],
  scout:['유격대장',1200,'이동속도 +12% · 공격력 −5%'],
  marksman:['저격수',1200,'사거리 +22% · 공격속도 −8%'],
  lancer:['돌격대장',1200,'공격속도 +15% · 공격력 −7%']},
 theme:{
  polar:['극야의 성채',3000,'별똥별과 오로라가 흐르는 겨울밤'],
  frost:['서리 항구',400,'빙하색 하늘 · 눈발'],dusk:['붉은 황혼',400,'노을빛 하늘 · 불씨'],mint:['별빛 정원',400,'청록빛 하늘 · 반딧불']},
 badge:{
  aurora:['별을 품은 자',3000,'채팅 닉네임에 오색 아우라','#9affff'],
  moon:['달의 파수꾼',450,'연보라 닉네임','#d5a6ff'],sun:['태양의 후예',450,'금빛 닉네임','#ffce65'],wave:['새벽의 별',450,'민트 닉네임','#69fce3']},
 weapon:{
  noel:['성야의 종',0,'공격력 +30% · 이속 +15% · 공속 +5% · 시작 C 모듈 1개','#ff486d'],
  glint:['유성단검',7000,'공격력 +9% · 이동속도 +4%','#70ffdf'],
  amber:['호박색 포신',7000,'공격력 +16% · 공속 −4%','#ffac54'],
  sky:['극광 발사기',7000,'공속 +12% · 탄속 +15%','#8ae9ff'],
  iris:['자수정 활',7000,'사거리 +18% · 공격력 +6%','#cea4ff'],
  fang:['설원의 송곳니',7000,'공격력 +5% · 공속 +7%','#fff4da'],
  sunfire:['여명 엔진',7000,'공속 +8% · 이동속도 +8%','#ff8295']},
 trait:{
  fierce:['맹공',300,'펫 공격력 +10%'],swift:['민첩',300,'펫 공격 간격 −9%'],far:['감각',300,'펫 사거리 +60']}
};
export function pasture(p,now){
 const f=p.pasture;
 if(!f)return 0;
 return Math.min(3500,Math.floor(Math.max(0,now-f.since)/172800));
}
export function stationAction(p,o,now){
 if(o.action==='farm'){
   if(!p.pasture){p.pasture={since:now,total:0};return {started:true};}
   const reward=pasture(p,now);
   if(!reward)return {error:'아직 수확할 코어가 없어요.'};
   p.pasture.since=reward===3500?now:p.pasture.since+reward*172800;
   p.pasture.total+=reward;p.cores+=reward;return {reward};
 }
 const {group,id}=o,pet=o.pet;
 if(group==='evolve'||group==='trait'){
   if(!Number.isInteger(pet)||!p.pets?.includes(pet))return {error:'보유 펫을 선택하세요.'};
   p.evolved??={};
   if(group==='evolve'){
     if(p.evolved[pet]||p.cores<900)return {error:'진화 조건을 확인하세요.'};
     p.evolved[pet]=true;p.cores-=900;return {label:'펫 진화'};
   }
   if(!p.evolved[pet])return {error:'먼저 진화하세요.'};
 }
 if(!Object.hasOwn(upgrades,group)||typeof id!=='string'||!Object.hasOwn(upgrades[group],id))return {error:'지원하지 않는 항목입니다.'};
 const [name,cost]=upgrades[group][id],slot=group==='trait'?'pet'+pet:group;
 const k=slot+'/'+id,owned=p.stationOwned??=[],active=p.station??={};
 if(!owned.includes(k)){
   if(group==='weapon'&&id==='noel')return {error:'크리스마스 출석 한정입니다.'};
   if(!o.buy||p.cores<cost)return {error:'코어가 부족합니다.'};
   owned.push(k);p.cores-=cost;
 }else if(o.buy)return {error:'이미 구매했습니다.'};
 active[slot]=active[slot]===id?null:id;
 return {label:name,selected:active[slot]};
}
export function fieldOptions(p){
 const v=p.station||{},result={};
 for(const key of ['job','weapon','badge'])if(v[key]&&p.stationOwned?.includes(key+'/'+v[key]))result[key]=v[key];
 if(p.evolved?.[p.pet]&&p.pets?.includes(p.pet)){
   result.evolved=true;result.trait=v['pet'+p.pet]||null;
 }
 return result;
}
const boosts={noel:[1.3,1.05,1,1.15],duelist:[1.14,1,.9],scout:[.95,1,1,1.12],marksman:[1,.92,1.22],lancer:[.93,1.15],glint:[1.09,1,1,1.04],amber:[1.16,.96],sky:[1,1.12,1,1,1.15],iris:[1.06,1,1.18],fang:[1.05,1.07],sunfire:[1,1.08,1,1.08]};
export function fieldStats(st,h){
 for(const id of [h.job,h.weapon])if(id&&Object.hasOwn(boosts,id)){
   const [damage,rate,range=1,speed=1,velocity=1]=boosts[id];
   st.damage*=damage;st.rate*=rate;st.range*=range;st.speed*=speed;st.velocity*=velocity;
 }
 return st;
}
