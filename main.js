import {upgrades,pasture} from './outpost.js';
import {monarchs,crownBoss} from './frontier.js';
import {festivalPrizes,festivalOdds,recordSpend,wearGear,weekGoals,weekLog,trackWeek,benchInfo,outfit,questBoard,errands,shopPacks,winterKit,winterAction,winterOpen,koreaDay,flock,pixelPet,recruit} from './wing.js';
import {decodeMotion} from './stream.js';
import {variant,summary} from './study.js';
import {tentArt,skyline} from './art.js';
import {signatures,creditsAllowed,marchWave,hardReward,awardBreach,abyssGear,aidRoles,curses,loadouts,equipped,training,classes,frontCount,arsenal,size,index,buildings,modules,resources,costLabel,wallPath,troops} from './data.js';
import {Battle,cameraFor} from './sim.js';
import {terrainArt,draw,buildingIcon} from './art.js';

const $=id=>document.getElementById(id);
const field=$('field'),ctx=field.getContext('2d'),mini=$('mini').getContext('2d');
const guestKey='goa-frontier-v1';
let saveKey=guestKey,account=null,revision=0,loadingCloud=false,uploading=false,pendingSlot=null;
const emptyProfile=()=>({cores:0,clears:0,role:'hero',skin:'plain',owned:['hero','plain']});
try{account=JSON.parse(sessionStorage.getItem('frontier-account')||localStorage.getItem('frontier-account'));}catch{}
if(account)saveKey=guestKey+'-'+account.name;
function applySlot(file){
 profile=file?.profile||emptyProfile();modeUI();decorateCamp();
 saved=file?.state?.status==='playing'?file.state:null;
 $('resume').disabled=!saved;
}
function statusCloud(t){$('sync').textContent=t;}
let saveTimer,saveDue=0,failedSaves=0,retrySaveAt=0,cloudGzip=false,lastMilestone='';
function scheduleSave(delay){
 const due=Math.max(Date.now()+delay,retrySaveAt);
 if(saveTimer&&saveDue<=due)return;
 clearTimeout(saveTimer);saveDue=due;
 saveTimer=setTimeout(()=>{saveTimer=null;if(!document.hidden&&navigator.onLine!==false)upload();},Math.max(0,due-Date.now()));
}
async function upload(){
 if(uploading||loadingCloud||!pendingSlot||!account)return;
 if(active&&battle.state.rules.practice){scheduleSave(60000);return;}
 clearTimeout(saveTimer);saveTimer=null;
 uploading=true;
 const owner=account,slot=pendingSlot,key=saveKey;
 pendingSlot=null;
 try{
   const res=await api('save',{slot,rev:revision});
   if(account!==owner)return;
   if(res.rev==null){loadingCloud=true;statusCloud('다른 기기에서 저장됨 · 새로고침 필요');return;}
   revision=res.rev;failedSaves=retrySaveAt=0;
   if(pendingSlot)localStorage.setItem(key+'-pending',JSON.stringify({revision,slot:pendingSlot}));
   if(res.bonus){
     profile.cores+=res.bonus;
     if(pendingSlot){
       pendingSlot.profile.cores+=res.bonus;
       localStorage.setItem(key+'-pending',JSON.stringify({revision,slot:pendingSlot}));
     }
     localStorage.setItem(key,JSON.stringify(pendingSlot||{...slot,profile}));
     if($('basecamp').open)camp();
     notify((res.bonus>0?'관리자 지급 +':'관리자 회수 ')+res.bonus.toLocaleString()+' 코어');
   }
   if(!pendingSlot)localStorage.removeItem(key+'-pending');
   statusCloud('☁ '+owner.name+' · 저장 완료');
 }catch(e){
   if(owner===account){pendingSlot=pendingSlot||slot;
     retrySaveAt=Date.now()+Math.min(300000,15000*2**failedSaves++);
     if(failedSaves<=5)scheduleSave(0);
     statusCloud('기기에 저장됨 · '+e.message);}
 }finally{uploading=false;}
}
function persist(force=false){
 const slot={version:1,profile,state:saved};
 const raw=JSON.stringify(slot);
 const same=localStorage.getItem(saveKey)===raw;
 if(same&&!force){if(pendingSlot&&!saveTimer&&failedSaves<=5)scheduleSave(180000);return;}
 localStorage.setItem(saveKey,raw);
 if(account){
   pendingSlot=JSON.parse(raw);
   localStorage.setItem(saveKey+'-pending',JSON.stringify({revision,slot:pendingSlot}));
   const milestone=JSON.stringify([saveKey,profile.cores,saved?.wave,saved?.unresolved?.length,saved?.items]);
   scheduleSave(force||lastMilestone!==milestone?1200:180000);
   lastMilestone=milestone;
 }
}
async function loadCloud(){
 if(!account)return;
 const owner=account;
 loadingCloud=true;
 statusCloud('☁ 저장 불러오는 중');
 for(const id of ['start','resume','camp','coop'])$(id).disabled=true;
 try{
   const res=await api('load');
   if(owner!==account)return;
   revision=res.rev;
   cloudGzip=res.gzip===true;
   const pending=JSON.parse(localStorage.getItem(saveKey+'-pending'));
   const useLocal=pending&&pending.revision===revision;
   const file=useLocal?pending.slot:res.slot||JSON.parse(localStorage.getItem(saveKey))||JSON.parse(localStorage.getItem(guestKey));
   if(pending&&!useLocal){
     localStorage.setItem(saveKey+'-conflict',JSON.stringify(pending));
     localStorage.removeItem(saveKey+'-pending');
   }
   const prior33=owner.admin?JSON.stringify(res.slot):'';
   applySlot(file);
   const admin33=owner.admin&&owner.name==='관리자1'&&!owner.expired;
   if(admin33){
     const merge=(list,ids)=>[...new Set([...(list||[]),...ids])];
     profile.owned=merge(profile.owned,Object.keys(classes));
     profile.pets=merge(profile.pets,flock.map(v=>v.id));
     profile.winterOwned=merge(profile.winterOwned,winterKit.map(v=>v.id));
     profile.iceOpen=true;profile.journal??={};
     for(const id of Object.keys({...modules,...curses,...signatures}))profile.journal[id]=true;
     modeUI();
   }
   loadingCloud=false;
   statusCloud('☁ '+owner.name+' · 동기화 완료');
   if(useLocal||!res.slot||admin33&&JSON.stringify(file)!==prior33)persist(true);
   else localStorage.setItem(saveKey,JSON.stringify(file));
 }catch(e){
   if(owner===account){applySlot(JSON.parse(localStorage.getItem(saveKey)));statusCloud('동기화 중단 · 다시 로그인하세요');}
 }finally{
   if(account===owner){if($('board').open)renderRecord();for(const id of ['start','camp','coop'])$(id).disabled=false;$('resume').disabled=!saved;}
 }
}
let inputAt=Date.now();
const idleFor=()=>active&&!paused?0:Date.now()-inputAt;
function returnToGame(){
 const idle=idleFor();inputAt=Date.now();
 if(idle>=300000&&!document.hidden)refreshLobby();
}
for(const event of ['keydown','pointerdown','wheel','touchstart'])window.addEventListener(event,returnToGame,{passive:true});
function refreshLobby(){
 if(!account||account.expired||document.hidden)return;
 if(pendingSlot)scheduleSave(1000);
 heartbeat();if(!active){readChat();fetchWeekly();}
}
window.addEventListener('online',()=>{failedSaves=retrySaveAt=0;refreshLobby()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){inputAt=Date.now();refreshLobby();}});
window.addEventListener('pagehide',()=>{if(active&&!online)save();});
const keys=new Set();
let socket=null,host=false,online=false,seat=null,recovering=false;
let commandMode=false;
let fieldPointer=null;
function panel(name=''){
  document.body.dataset.panel=name;
}
function cancelTouch(){
  commandMode=false;attackMove=false;
  $('order').classList.remove('active');
  fieldPointer=null;
  ui.drag=null;ui.wallStart=null;ui.pointer=null;
  panel();
}
const guide=$('guide');
const ui={place:null,pointer:null,drag:null,wallStart:null,selected:new Set(),overview:true};
let zoom=1;
let battle=new Battle(),terrain=terrainArt(battle.map,battle.state.rules.region),camera=cameraFor(battle.state.hero,zoom,field.width,field.height);
let active=false,paused=false,speed=1,notice=0,refresh=0,saveMark=0;
let saved=null;
let profile={cores:0,clears:0,role:'hero',skin:'plain',owned:['hero','plain']};
let markedPing='';
const challenges=['superHard','ultra','blind','wide','elite','double'];
const groups=new Map();
let attackMove=false;

try {
  const file=JSON.parse(localStorage.getItem(saveKey));
  if(file?.profile)profile=file.profile;
  if(file?.version===1&&file.state?.status==='playing')saved=file.state;
} catch {
  notify('저장 데이터를 읽을 수 없습니다.');
}
$('resume').disabled=!saved;

function notify(message){
  $('toast').textContent=message;
  notice=performance.now()+3600;
}
function save(){
  if(!active||battle.state.rules.lab||battle.state.rules.trial||battle.state.rules.coop)return;
  try {
    saved=battle.state.status==='playing'?battle.state:null;persist();
  } catch {
    notify('브라우저에서 진행 상황을 저장할 수 없습니다.');
  }
}
let easyMode=false;
function levelCap33(easy){return account?.admin&&!account.expired&&account.name==='관리자1'?999:profile[easy?'easyClears':'clears']||0}
const pickLevel=(easy=easyMode)=>Math.max(0,Math.min(profile[easy?'easyPick':'normalPick']??(profile[easy?'easyClears':'clears']||0),levelCap33(easy)));
function modeUI(){
  $('stagePick').textContent='변이 '+(pickLevel()+1)+'단계 변경 ▾';

  $('standard').textContent='노말 · 변이 '+(pickLevel(false)+1);
  $('beginner').textContent='김준혁용 모드 · 변이 '+(pickLevel(true)+1);
  for(const id of ['standard','beginner'])$(id).setAttribute('aria-pressed',String((id==='beginner')===easyMode));
  $('modeHint').textContent=easyMode?'초보 전용 · 45초 준비 · 공세 감소 · 본진과 벽 강화 · 변이만 별도 집계':'기본 난이도 · 협동은 방장이 모드를 선택합니다';
  for(const id of ['ultra','superHard']){
    $(id).disabled=easyMode||pickLevel(false)<3;
    if($(id).disabled)$(id).checked=false;
  }
  if(!easyMode&&$('ultra').checked)$('modeHint').textContent='울트라 슈퍼 하드 · 추가 천면인마와 다크룸 10차 필수';
  else if(!easyMode&&$('superHard').checked)$('modeHint').textContent='슈퍼 하드 · 추가 천면인마와 다크룸 10차 필수';
  $('hardNotice').hidden=easyMode;
  if($('headline').textContent==='고아지키기')$('intro').textContent=easyMode?'45초 안에 본진을 지으세요. 시작 광물 500 · 본진과 방벽 체력 +50% · 공세 병력 약 35% 감소':'25초 안에 본진을 지으세요. 미니맵의 주황색 전초기지를 점령하고 가장 먼 붉은 본진을 파괴하세요.';
  $('aiMode').textContent=easyMode?'김준혁용 모드':$('ultra').checked?'울트라 슈퍼 하드 · 다크룸 필수':$('superHard').checked?'방 생성 시 슈퍼 하드 적용':'일반 작전';
}
function reward32(s,p){
 const r=s.rules,won=s.status==='won',lv=(r.rewardRank??r.clears??0)+1;
 const progress=Math.max(0,s.wave-(s.dark==null?s.unresolved.length:0));
 const combat=progress*4+Math.floor(s.kills/10);
 if(!won||r.endless)return Math.floor(combat*(r.beginner?.2:1));
 const first=lv>(p[r.beginner?'easyClears':'clears']||0);
 const amounts=first?[500,800,1100,1500,2000,2600]:[250,450,700,1000,1300,1700];
 const base=amounts[Math.min(5,lv-1)]+Math.max(0,lv-6)*(first?400:250);
 const ice=r.region==='ice';
 if(ice){
   p.iceOpen=true;
   if(!p.owned.includes('drifter'))p.owned.push('drifter');
 }
 return hardReward(s)+Math.floor((base+(ice?500:0)+(s.darkCleared?700:0))*(r.beginner?.2:1));
}
function progressWin(rules){
  if(rules.rewardRank!=null)rules={...rules,clears:rules.rewardRank};
  const key=rules.beginner?'easyClears':'clears';
  if((rules.clears||0)>=(profile[key]||0)){
    profile[key]=(profile[key]||0)+1;
    delete profile[rules.beginner?'easyPick':'normalPick'];
  }
  modeUI();
  return profile[key]+1;
}
$('standard').onclick=()=>{easyMode=false;modeUI()};
$('beginner').onclick=()=>{easyMode=true;modeUI()};
modeUI();
skyline($('sunset'));
$('routes31').onclick=()=>{
 $('best31').textContent='이 기기 무한 방어 최고 기록　'+(localStorage.getItem('ashBest31')||0)+'차';
 $('route31').showModal();
};
$('trial').onclick=()=>$('brief').showModal();
$('deploy').onclick=()=>{$('brief').close();begin(null,{...variant($('condition').value),starter:$('starter').checked});};
$('abort').onclick=()=>$('brief').close();
$('tutorial').onclick=toggleGuide;
function begin(state,trial,lab=false){
  if(!trial&&!lab&&(state?(state.rules?.ultra||state.rules?.superHard):$('ultra').checked||$('superHard').checked)&&(state?.rules?.clears??pickLevel(false))<3){
    $('intro').textContent='슈퍼 하드와 울트라는 노말 변이 4단계부터 참가할 수 있습니다.';return;
  }
  markedPing='';
  cancelTouch();
  const rules={abyss:profile.owned.includes('pioneer'),relaxed:$('relaxed').checked,role:profile.role,...outfit(profile),pet:profile.pet,winter:profile.winterOwned?.includes(profile.winter)?profile.winter:null,skin:profile.skin,clears:pickLevel(false)};
  for(const name of challenges)rules[name]=$(name).checked;
  if(easyMode)Object.assign(rules,{beginner:true,clears:pickLevel(true),relaxed:true,superHard:false,ultra:false});
  if(!lab&&!trial&&!state)Object.assign(rules,{region:$('land31').value,manual:!$('auto31').checked,endless:$('loop31').checked});
  if(!lab&&!trial&&!state){
    rules.iceOpen=!!profile.iceOpen;
    if(rules.region==='ice'){
      if(rules.beginner){$('intro').textContent='빙하 협곡은 노말에서 선택하세요.';return;}
      rules.rewardRank=rules.clears;
      rules.clears=Math.max(3,rules.clears);
    }
  }
  if(lab)Object.assign(rules,{lab:true,superHard:false,ultra:false});
  battle=new Battle(state,trial||rules);battle.state.rules.expedition=!trial;
  if(trial?.starter){
    const spot=battle.planSpot('core');
    if(spot)battle.build('core',spot.x,spot.y);
  }
  groups.clear();attackMove=false;
  terrain=terrainArt(battle.map,battle.state.rules.region);
  if(!lab&&!state&&!trial&&!rules.beginner&&!rules.endless)startRun(battle.state);
  camera=cameraFor(battle.state.hero,zoom,field.width,field.height);
  active=true;paused=false;speed=1;ui.overview=false;
  ui.place=battle.state.built?null:'core';ui.drag=null;ui.wallStart=null;ui.selected.clear();keys.clear();
  $('overlay').hidden=true;
  $('filters').firstElementChild.click();
  $('inspect').closest('aside').scrollTop=0;
  saveMark=battle.state.time;
  save();update();
  notify(state?'저장한 작전을 이어갑니다.':trial?.starter?'본진 설치 완료 · 포탑과 채굴기를 지으세요.':(rules.beginner?45:25)+'초 안에 빈 땅을 클릭해 본진을 설치하세요.');
}
$('start').onclick=()=>{
  if(saved&&!confirm('저장된 작전을 새 작전으로 덮어쓸까요?'))return;
  begin(null);
};
$('resume').onclick=()=>{if(saved)begin(saved);};
$('menu').onclick=e=>{
  if(e.isTrusted&&online&&seat&&battle.state.status==='playing')return $('leaveChoice').showModal();
  goLobby();
};
function goLobby(hold=false){
  stop33();
  leaveRoom(hold);
  cancelTouch();
  if(active&&!battle.state.rules.lab){countErrands(battle.state);if(battle.state.rules.trial||battle.state.rules.coop&&battle.state.status==='playing')persist();}
  save();if(pendingSlot)scheduleSave(1200);active=false;paused=false;keys.clear();
  ui.place=null;ui.drag=null;ui.wallStart=null;
  $('overlay').hidden=false;
  $('headline').textContent='고아지키기';
  modeUI();
  $('resume').disabled=!saved;
  update();
};
function toggleGuide(){
  keys.clear();
  ui.drag=null;ui.wallStart=null;
  if(guide.open)guide.close();
  else guide.showModal();
}
$('help').onclick=toggleGuide;
$('close-guide').onclick=toggleGuide;
function togglePause(){if(online)return transmit("pause");if(active){paused=!paused;keys.clear();if(paused)save();update();}}
$('pause').onclick=togglePause;
$('speed').onclick=()=>{speed=speed===1?.5:speed===.5?2:1;update();};
window.addEventListener('pagehide',save);
window.addEventListener('blur',()=>keys.clear());

for(const [name,types] of Object.entries({기본:['core','wall','turret','mine','barracks','mill','forge'],포탑:['wall','turret','mortar','icegun','tesla','rail'],경제:['mine','mill','forge','clearLand'],지원:['barracks','workshop','beacon','depot','clinic','heartPlant']})){
  const tab=document.createElement('button');
  tab.textContent=name;
  tab.classList.toggle('active',name==='기본');
  tab.onclick=()=>{
    for(const other of $('filters').children)other.classList.toggle('active',other===tab);
    for(const choice of $('build').children)choice.hidden=types.length>0&&!types.includes(choice.dataset.build);
  };
  $('filters').append(tab);
}
$('zoom').onclick=()=>{
  zoom=zoom===1?1.5:zoom===1.5?.75:1;
  camera=cameraFor(battle.state.hero,zoom,field.width,field.height);
  ui.pointer=null;
  $('zoom').textContent=zoom+'× 보기';
};
$('screen').hidden=!document.fullscreenEnabled;
$('screen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{notify('이 브라우저에서는 전체화면을 사용할 수 없습니다.');}
};
document.addEventListener('fullscreenchange',()=>{
  $('screen').textContent=document.fullscreenElement?'창 모드':'전체화면';
});
$('pads').onclick=()=>{keys.clear();$('settings').showModal();};
$('done').onclick=()=>$('settings').close();
const miniTouch=$('miniTouch').getContext('2d');
const touchScreen=matchMedia('(pointer:coarse),(max-width:950px)');
$('radar').onclick=()=>{
 const expanded=$('radar').getAttribute('aria-pressed')!=='true';
 $('radar').setAttribute('aria-pressed',String(expanded));
};
$('quickUse').onclick=consume;
for(const event of ['contextmenu','selectstart','dragstart'])$('touch').addEventListener(event,e=>e.preventDefault());
function adjustPads(){
  for(const pad of [$('walkPad'),$('firePad')]){
    pad.style.scale=$('padSize').value/100;
    pad.style.opacity=1-$('fade').value/100;
  }
}
try{
 const savedPads=JSON.parse(localStorage.getItem('goa-controls'));
 if(savedPads)for(const key of ['padSize','fade'])$(key).value=savedPads[key];
}catch{}
adjustPads();
for(const key of ['padSize','fade'])$(key).onchange=()=>{
 try{localStorage.setItem('goa-controls',JSON.stringify({padSize:$('padSize').value,fade:$('fade').value}));}catch{}
};
$('padSize').oninput=adjustPads;
$('fade').oninput=adjustPads;
function place(type){
  if(!active)return;
  if(buildings[type].unique&&battle.state.buildings.some(v=>v.type===type)){notify(buildings[type].name+'는 팀당 한 채입니다.');return;}
  if(type==='core'&&battle.state.built){notify('본진이 이미 있습니다.');return;}
  if(type!=='core'&&!battle.state.built){notify('본진을 먼저 건설하세요.');return;}
  cancelTouch();
  ui.place=ui.place===type&&type!=='core'?null:type;
  if(ui.place)notify(buildings[type].name+' · '+buildings[type].hint);
  ui.selected.clear();
  update();
}
function pick(){if(online)return transmit("pick");notify(battle.collect()||'가까운 자원 상자가 없습니다.');update();}
function demolishSelected(){
  if(!active||guide.open)return;
  if(ui.selected.size>1){notify('철거할 건물을 한 채만 선택하세요');return;}
  const b=battle.state.buildings.find(u=>ui.selected.has(u.id));
  if(!b){notify('철거할 건물을 먼저 선택하세요.');return;}
  if(b.type==='core'){notify('본진은 철거할 수 없습니다.');return;}
  const name=buildings[b.type].name;
  const refund=Math.floor((b.paid??buildings[b.type].cost)*.35);
  panel();
  if(online){transmit("demolish",{id:b.id});ui.selected.clear();return;}
  battle.demolish(b);
  ui.selected.clear();
  notify(name+' 철거 · 광물 +'+refund);
  save();update();
}
function orderFriends(order){
  if(online)return transmit("order",{ids:[...ui.selected],order});
  const squad=battle.state.friends.filter(u=>ui.selected.has(u.id));
  const side=Math.ceil(Math.sqrt(squad.length));
  squad.forEach((u,i)=>{
    u.order=order;
    if(order?.x!=null&&!order.target&&side>1){
      const x=order.x+(i%side-Math.floor(side/2))*22;
      const y=order.y+(Math.floor(i/side)-Math.floor(side/2))*22;
      if(battle.passable(Math.floor(x/32),Math.floor(y/32)))u.order={...order,x,y};
    }
  });
}
window.addEventListener('keydown',event=>{
  if(event.target.closest?.('#lobby'))return;
  if($('desk').open||$('storybook').open||$('winterBox').open||$('contract').open||$('gateDialog').open||$('forge').open||$('moderation').open)return;
  if($('market').open){if(event.code==='KeyM'&&!event.repeat)$('market').close();return;}
  if($('comms').open||$('room').open)return;
  if(online&&event.key==='Enter'){event.preventDefault();$('talk').click();return;}
  if(event.code==='Space'&&active&&!document.querySelector('dialog[open]')){
    event.preventDefault();if(!event.repeat)togglePause();return;
  }
  if(event.target instanceof HTMLButtonElement&&[' ','Enter'].includes(event.key))return;
  const key=event.key.toLowerCase();
  if($('brief').open||$('settings').open||$('board').open||$('ranking').open||$('basecamp').open)return;
  if(key==='h'){
    if(!event.repeat)toggleGuide();
    return;
  }
  if(guide.open||!active||$('settings').open)return;
  if(key.startsWith('arrow')||key==='escape'||key==='delete')event.preventDefault();
  if(key==='p'&&!event.repeat)togglePause();
  if(paused&&['w','a','s','d','q','e'].includes(key))return;
  if(!paused)keys.add(key);
  if(event.repeat)return;
  if(['Digit1','Digit2','Digit3'].includes(event.code)&&(event.ctrlKey||event.shiftKey)){
    event.preventDefault();
    if(event.ctrlKey)groups.set(event.code,[...ui.selected].filter(id=>battle.state.friends.some(u=>u.id===id)));
    else {ui.place=null;ui.selected=new Set(groups.get(event.code)||[]);}
    update();return;
  }
  if(key==='m'&&battle.trading())$('trader').click();
  if(key==='g')$('army').click();
  if(key==='t'&&ui.place)$('quick').click();
  const type=Object.keys(buildings).find(id=>buildings[id].key.toLowerCase()===key);
  if(type)place(type);
  if(key==='escape'){cancelTouch();ui.place=null;ui.selected.clear();update();}
  if(key==='e')pick();
  if(key==='q')consume();
  if(key==='r')setAttackMove();
  if(key==='delete')demolishSelected();
  if(key==='x'){orderFriends(null);notify('선택 부대 정지');}
  if(key==='f'){orderFriends({follow:true});notify('선택 부대 합류');}
});
window.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));

function pointer(event){
  const rect=field.getBoundingClientRect();
  return {x:(event.clientX-rect.left)*camera.w/rect.width+camera.x,y:(event.clientY-rect.top)*camera.h/rect.height+camera.y};
}
function tile(point){return {x:Math.floor(point.x/size),y:Math.floor(point.y/size)};}
function nearby(point,list,radius=19){
  return list.find(u=>Math.hypot(u.x-point.x,u.y-point.y)<radius);
}
function install(at,keep=false){
  const type=ui.place;
  if(!type)return;
  if(buildings[type].tool){
    const reason=battle.canBuild(type,at.x,at.y);
    if(reason){notify(reason);return;}
    keep=false;
  }
  if(online){transmit("build" ,{type,...at});if(!keep&&type!=="wall")ui.place=null;update();return;}
  const error=battle.build(type,at.x,at.y);
  if(error){notify(error+' · 추천 설치를 눌러보세요');return;}
  if(buildings[type].tool){
    terrain=terrainArt(battle.map,battle.state.rules.region);notify('개간 완료 · 광물 −500');
  }else notify(buildings[type].name+' 건설 완료');
  if(type==='core'||(!keep&&type!=='wall'))ui.place=null;
  if(type==='barracks'&&!ui.place){
    ui.selected=new Set([battle.state.buildings.at(-1).id]);
    panel('selection');
    $('inspect').closest('aside').scrollTop=0;
  }
  update();
}
$('quick').onclick=()=>{
  if(!active||!ui.place||buildings[ui.place].tool)return;
  const spot=battle.planSpot(ui.place);
  if(spot)install(spot);
  else notify('자원과 빈 땅을 확인하세요 · '+costLabel(buildings[ui.place]));
};
$('defer').onclick=()=>{if(online)return transmit('defer');if(active&&battle.postpone()){notify('다음 공세까지 30초 추가');update();}};
$('summon').onclick=()=>{
  if(online){
    const {vote,hero}=battle.state;
    if(vote&&!vote.locked)transmit('summon',{wave:vote.wave,accept:!vote.yes.includes(hero.id)});
    return;
  }
  const s=battle.state;
  if(active&&s.built&&!s.rules.trial&&!s.unresolved.length){
    s.allowNext=true;s.next=s.time+3;s.restUntil=0;update();
  }
};
$('mini').addEventListener('contextmenu',e=>{
  e.preventDefault();
  if(!active)return;
  const rect=$('mini').getBoundingClientRect(),w=battle.state.cols*32;
  issueOrder({x:w*(e.clientX-rect.left)/rect.width,y:w*2/3*(e.clientY-rect.top)/rect.height});
});
function buildLine(from,to){
  if(online)return transmit("walls",{from,to});
  let placed=0,error='';
  for(const {x,y} of wallPath(from,to)){
    const why=battle.build('wall',x,y);
    if(why)error=why;else placed++;
  }
  notify(placed?'방벽 '+placed+'칸 건설':error);
}
let trigger33=null;
function stop33(){
 if(trigger33){keys.delete(trigger33.code);trigger33=null;sendControls();}
}
function aim33(e){
 const t=pointer(e),h=battle.state.hero;
 keys.delete(trigger33.code);trigger33.code='aim'+Math.round(Math.atan2(t.y-h.y,t.x-h.x)*100);
 keys.add(trigger33.code);sendControls();
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(type,e=>{if(e.pointerId===trigger33?.id)stop33()});
window.addEventListener('blur',stop33);
field.addEventListener('pointermove',e=>{if(trigger33?.id===e.pointerId)aim33(e)});
field.addEventListener('pointerdown',event=>{
  if(!active||event.button!==0)return;
  if(online&&markedPing){transmit('ping',{label:markedPing,...pointer(event)});markedPing='';return;}
  if(fieldPointer!==null||trigger33)return;
  const aimState=battle.state;
  if(aimState.items.aim33&&!paused&&!event.shiftKey&&!ui.place&&!commandMode&&!ui.selected.size&&!nearby(pointer(event),aimState.buildings.concat(aimState.friends))){
    trigger33={id:event.pointerId};field.setPointerCapture(event.pointerId);aim33(event);return;
  }
  fieldPointer=event.pointerId;
  field.setPointerCapture(event.pointerId);
  panel();
  ui.pointer=pointer(event);
  if(ui.place==='wall')ui.wallStart=tile(ui.pointer);
  else if(!ui.place)ui.drag=ui.pointer;
});
field.addEventListener('pointermove',event=>{if(fieldPointer===null||fieldPointer===event.pointerId)ui.pointer=pointer(event);});
field.addEventListener('pointerleave',()=>{if(!ui.drag&&!ui.wallStart)ui.pointer=null;});
field.addEventListener('pointercancel',event=>{if(fieldPointer===event.pointerId)cancelTouch();});
field.addEventListener('pointerup',event=>{
  if(!active||event.button!==0)return;
  if(fieldPointer!==event.pointerId)return;
  fieldPointer=null;
  const point=pointer(event),at=tile(point),s=battle.state;
  if(commandMode){
    issueOrder(point);
    cancelTouch();
    return;
  }
  if(ui.wallStart&&ui.place==='wall')buildLine(ui.wallStart,at);
  else if(ui.place){
    install(at,event.shiftKey);
  } else if(ui.drag){
    const a=ui.drag;
    ui.selected.clear();
    if(Math.hypot(point.x-a.x,point.y-a.y)>12){
      const start=tile(a),end=tile(point);
      const walls=s.buildings.filter(u=>u.type==='wall'&&
        (u.x>>5)>=Math.min(start.x,end.x)&&(u.x>>5)<=Math.max(start.x,end.x)&&
        (u.y>>5)>=Math.min(start.y,end.y)&&(u.y>>5)<=Math.max(start.y,end.y));
      const fromWall=walls.some(u=>(u.x>>5)===(a.x>>5)&&(u.y>>5)===(a.y>>5));
      if(!fromWall)for(const u of s.friends){
        if(u.x>=Math.min(a.x,point.x)&&u.x<=Math.max(a.x,point.x)&&u.y>=Math.min(a.y,point.y)&&u.y<=Math.max(a.y,point.y))ui.selected.add(u.id);
      }
      if(!ui.selected.size&&walls.length){
        for(const u of walls)ui.selected.add(u.id);
        panel('selection');
      }
    } else {
      const target=nearby(point,[...s.friends,...s.buildings,s.hero]);
      if(target){
        ui.selected.add(target.id);
        panel('selection');
      }
    }
  }
  ui.wallStart=null;ui.drag=null;
  update();
});
field.addEventListener('contextmenu',event=>{
  event.preventDefault();
  if(event.pointerType==='touch'||!active)return;
  if(ui.place){ui.place=null;update();return;}
  issueOrder(pointer(event));
});
function issueOrder(p){
  const at=tile(p),s=battle.state;
  const target=nearby(p,[...s.enemies,...s.bases].filter(u=>battle.visible[index(tile(u).x,tile(u).y)]));
  if(target||battle.passable(at.x,at.y)){
    const destination=target??{x:at.x*size+16,y:at.y*size+16};
    const barracks=s.buildings.find(u=>ui.selected.has(u.id)&&u.type==='barracks');
    if(barracks){
      if(online)transmit("rally",{id:barracks.id,x:destination.x,y:destination.y});
      barracks.rally={x:destination.x,y:destination.y};
      notify('집결지 지정 완료');
    }else{
      orderFriends({x:destination.x,y:destination.y,target:target?.id,move:!target&&!attackMove});
    }
    attackMove=false;
  }else notify('이동할 수 없는 곳입니다.');
}

function itemCard(element,id,hint=''){
  const key=(id??'')+hint;
  if(element.dataset.content===key)return;
  element.dataset.content=key;
  element.hidden=!id;
  if(!id){element.replaceChildren();return;}
  const item=allGear[id];
  if(element.id==='item-preview'){
    element.dataset.grade=hint.includes('획득')?item.tier:'';
    element.getAnimations().forEach(a=>a.cancel());
    if(element.dataset.grade){
      const level='DCBAS'.indexOf(item.tier);
      element.animate([{opacity:0,scale:.85},{opacity:1,scale:1.03,offset:.15},{opacity:1,scale:1,offset:.88},{opacity:0,scale:1}],{duration:2500,fill:'forwards'});
      for(let n=0;n<level*7;n++){
        const spark=document.createElement('i'),a=n*2.4;
        spark.className='spark';element.parentElement.append(spark);
        const radius=45+(n%6)*13;
        spark.animate([{opacity:1,transform:'translate(0,0)'},{opacity:0,transform:'translate('+Math.cos(a)*radius+'px,'+Math.sin(a)*radius+'px)'}],{duration:550+level*160}).onfinish=()=>spark.remove();
      }
    }
  }
  element.innerHTML='<strong data-tier="'+item.tier+'">'+glyph(id)+item.tier+' · '+item.name+'</strong><p>'+item.desc+'</p>'+
    (item.combo?'<p>'+item.combo+'</p>':'')+(hint?'<small>'+hint+'</small>':'');
}
const lootElement=$('loot');
const detail=$('item-detail');
function showOwned(event){
  const id=event.target.dataset.item;
  if(!id)return;
  const items=battle.state.items;
  const links=battle.synergies().filter(([,a,b])=>a===id||b===id);
  itemCard(detail,id,links.map(link=>link[0]+' — '+link[3]).join(' · ')||'보유 ×'+items[id]);
}
lootElement.addEventListener('click',showOwned);
lootElement.addEventListener('pointerover',showOwned);
lootElement.addEventListener('focusin',showOwned);
lootElement.addEventListener('pointerleave',()=>{
  if(!lootElement.contains(document.activeElement))itemCard(detail,null);
});
lootElement.addEventListener('focusout',event=>{
  if(!lootElement.contains(event.relatedTarget))itemCard(detail,null);
});
const allGear={...modules,...curses,...signatures};
const glyphs={...Object.fromEntries(Object.entries(signatures).map(([id,v])=>[id,v.icon])),
 riftMaker:signatures.riftMaker.icon,
 ...Object.fromEntries(Object.entries(curses).map(([id,v])=>[id,v.icon])),
 ...Object.fromEntries(Object.entries(arsenal).map(([k,v])=>[k,v[3]])),
 ore:'182c567e3c1800',wood:'0c163264c88c70',metal:'003c7e42247e00',
 hammer:'783c1e18306040',heart:'0066ffff7e3c18',lens:'3844444438100c',
 feather:'061e3a74386040',medic:'18187e7e181800',gear:'245a6642665a24',
 scrap:'3c183c7e5a7e3c',scope:'183c5a995a3c18',coil:'3c427e427e423c',
 prism:'081422417f001c',heartwood:'3c425aa55a423c',crown:'00495d7f3e003e',
 boots:'1818181c3e7e00',magnet:'666666663c1800',timber:'183c7e183c7e18',
 reactor:'183c665a663c18',drill:'7e3c3c18181800',pulse:'000824527e0800',
 frost:'185a3c7e3c5a18',echo:'24662400183c18',split:'42662418181818',
 chain:'0c18307e0c1830',twin:'7838580e0a0e00',alloy:'663c7e7e3c1800'
};
function glyph(id){
  const pixels=[];
  for(let row=0;row<7;row++){
    const mask=parseInt(glyphs[id].slice(row*2,row*2+2),16);
    for(let col=0;col<8;col++)if(mask&(128>>col))pixels.push(col*2+'px '+row*2+'px');
  }
  return '<i class="glyph" style="box-shadow:'+pixels.join(',')+'"></i>';
}
for(const key of Object.keys(resources))$('res-'+key).innerHTML=glyph(key);
for(const [type,def] of Object.entries(buildings)){
  const button=document.createElement('button');
  button.dataset.build=type;
  button.title=def.name+' · '+costLabel(def)+' · '+def.hint;
  button.setAttribute('aria-label',button.title);
  const costs=Object.entries({ore:'#71ffc4',wood:'#ffa768',metal:'#a6c9ff'}).map(([key,color])=>{
    const cost=key==='ore'?def.cost:def[key];
    return cost?'<span style="color:'+color+'">'+glyph(key)+cost+'</span>':'';
  }).join('');
  button.innerHTML='<span class="shortcut">'+def.key+'</span>'+def.name+'<small class="cost">'+costs+'</small>';
  button.prepend(buildingIcon(type,battle));
  button.onclick=()=>place(type);
  $('build').append(button);
}
function setProgress(items){
 return loadouts.map(([,name,ids,effect])=>{
   const have=ids.filter(id=>items[id]).length;
   if(!have)return '';
   return '<div class="setRow '+(have===3?'complete':'')+'"><strong>'+name+' '+have+'/3</strong> '+(have===3?'발동':'수집 중')+'<br>'+
     ids.map(id=>'<span class="'+(items[id]?'got':'')+'">'+allGear[id].name+'</span>').join(' · ')+'<br>'+effect+'</div>';
 }).join('');
}
function renderMarket(){
 const s=battle.state,shop=$('market'),btn=$('trader');
 btn.hidden=!active||!battle.trading();
 if(btn.hidden){if(shop.open)shop.close();return;}
 const left=Math.ceil(s.next-s.time);
 btn.textContent='떠돌이 상인 · M  '+left+'초';
 if(!shop.open)return;
 $('purse').textContent=(online?'팀 광물 ':'광물 ')+Math.floor(s.ore)+'  /  '+left+'초 뒤 출발'+(online?' · 공용 재고, 구매자 장착':' · 즉시 장착');
 const shelves=$('shelves');
 const signature=JSON.stringify([s.market.offers,s.items]);
 if(shelves.dataset.stock!==signature){
   shelves.dataset.stock=signature;
   shelves.replaceChildren();
   s.market.offers.forEach((v,i)=>{
     const item=modules[v.id],button=document.createElement('button');
     button.dataset.slot=i;button.dataset.wave=s.wave;button.dataset.tier=item.tier;
     const related=loadouts.filter(([, ,ids])=>ids.includes(v.id)).map(([,name,ids,desc])=>{
       const count=ids.filter(k=>s.items[k]).length;
       return name+' '+count+'/3'+(count===2&&!s.items[v.id]?' → 완성! · '+desc:'');
     });
     button.innerHTML=glyph(v.id)+'<span><b>'+item.tier+' · '+item.name+'</b><br>'+item.desc+'<em>'+related.join('　')+'</em></span><strong>'+(v.sold?'품절':glyph('ore')+v.cost)+'</strong>';
     shelves.append(button);
   });
 }
 Array.from(shelves.children).forEach((el,i)=>{const v=s.market.offers[i];el.disabled=v.sold||s.ore<v.cost||s.hero.hp<=0;});
}
function heartStrip(h){
  const amount=Math.max(0,h.hp)/20,shield=(h.machine||0)/20,cap=h.maxHp/20;
  const icon=(blue,fill)=>'<i class="lifePixel'+(blue?' steel':'')+'" style="--fill:'+fill+'%"></i>';
  const row=(n,max,blue)=>Array.from({length:Math.ceil(max)},(_,i)=>icon(blue,Math.max(0,Math.min(1,n-i))*100)).join('');

  return '<span class="lifeRow" aria-label="하트 '+amount+' / '+cap+' 기계 심장 '+shield+'">'+
    (Math.ceil(cap)+Math.ceil(shield)>7?icon(false,100)+amount+'/'+cap+(shield?icon(true,100)+shield:''):row(amount,cap,false)+row(shield,shield,true))+'</span>';
}
function renderStats(){
  const s=battle.state,stats=battle.stats();
  const values=[['하트',heartStrip(s.hero)],['피해',+(stats.damage*stats.boost).toFixed(1)],['연사',stats.rate.toFixed(2)],['사거리',stats.range],['탄속',Math.round(stats.velocity)],['이속',Math.round(stats.speed)],['처치',s.kills]];
  if(s.rules.blind)values.shift();
  $('consume').textContent=s.pocket.length?'Q '+s.pocket[0]+' ×'+s.pocket.length:'Q 빈 슬롯';
  $('consume').disabled=$('quickUse').disabled=paused||!s.pocket.length;
  $('quickUse').textContent=s.pocket.length?s.pocket[0]+' '+s.pocket.length:'사용';
  if(s.hero.safe>s.time)values.push(['무적',(s.hero.safe-s.time).toFixed(1)+'초']);
  const html=values.map(([label,value])=>'<div>'+label+' <b>'+value+'</b></div>').join('')+
    (s.caches.length?'<em>본진 상자 ×'+s.caches.length+'</em>':'');
  if($('stats').dataset.content!==html){$('stats').dataset.content=html;$('stats').innerHTML=html;}
  const links=setProgress(s.items)+battle.synergies().map(([name,a,b,effect])=>'<div>'+name+' · '+effect+'</div>').join('');
  if($('links').innerHTML!==links)$('links').innerHTML=links;
}
const portraits=new Map();
function portrait(type,level=1,skin){
  const key=type+level+skin;
  if(!portraits.has(key))portraits.set(key,buildingIcon(type,battle,level,skin).toDataURL());
  return '<img class="portrait" alt="" src="'+portraits.get(key)+'">';
}
function production(b){
  const job=b.queue[0],reserved=battle.armySize();
  const choices=Object.entries(troops).map(([type,d])=>{
    const [wood,metal]=training[type],price={cost:d.price,wood,metal};
    return     '<button data-action="train" data-type="'+type+'" '+(reserved>=300||!battle.canPay(price)||b.queue.length>=6?'disabled':'')+'>'+portrait(type)+d.name+'<small>'+costLabel(price)+'</small>사거리 '+d.stats[3]+' · '+d.time+'초<br><small>'+d.hint+'</small></button>';}).join('');
  const queue=b.queue.map((j,i)=>'<button title="생산 취소" data-action="cancelJob" data-slot="'+i+'">'+portrait(j.type)+'</button>').join('');
  return '<div class="train">'+choices+'</div>병력 '+battle.state.friends.length+' / 300 · 예약 '+(reserved-battle.state.friends.length)+'　생산 '+b.queue.length+'/6'+
    (job?'<progress max="'+troops[job.type].time+'" value="'+Math.floor(troops[job.type].time-job.left)+'"></progress><div class="jobs">'+queue+'</div>눌러 취소':'')+
    '<button data-action="rally">집결지</button>';
}
function setAttackMove(){
  if(!battle.state.friends.some(u=>ui.selected.has(u.id)))return;
  panel();commandMode=true;attackMove=true;notify('공격하며 이동할 곳을 선택하세요');
}
function consume(){
  if(!active||paused)return;
  if(online)return transmit("use");
  notify(battle.use());update();save();
}
$('consume').onclick=consume;
let lastInspect='';
function update(){
  const s=battle.state;
  $('labControl').textContent=s.rules.practice?'훈련 · 소환':'소환';
  $('labControl').hidden=!active||!s.rules.lab||!!s.rules.training32;
  $('guide32').hidden=!active||!s.rules.training32||s.step32==null;
  if(active&&!s.rules.lab){rememberRun(s);if(s.built&&s.time>=(s.questCheck||0)){countErrands(s);s.questCheck=s.time+.4;}}
  $('overlay').inert=active;
  document.body.classList.toggle('running',active);
  $('fab').hidden=$('odds').hidden=!!s.rules.trial;
  $('fab').disabled=s.ore<10000||s.hero.hp<=0||!active;
  if(online&&!$('liveGraph').hidden)graph(s,$('liveGraph'));
  $('ore').textContent=Math.floor(s.ore);
  $('income').textContent='+'+battle.income().toFixed(1)+'/초';
  for(const id of ['wood','metal']){
    $(id).textContent=Math.floor(s[id]);
    $(id+'Rate').textContent='+'+battle.income(id).toFixed(2)+'/초';
  }
  const banner=$('alert');
  const countdown=Math.max(0,Math.ceil(s.next-s.time));
  const rest=s.restUntil>s.time;
  $('quick').hidden=!ui.place||!!buildings[ui.place].tool;
  $('quick').textContent=ui.place?buildings[ui.place].name+' 추천 설치':'';
  $('defer').hidden=s.rules.practice||s.rules.trial||!s.built||!!ui.place;
  $('defer').disabled=!!s.delayed;
  $('summon').hidden=s.rules.practice||s.rules.trial||!s.built||!!ui.place||s.unresolved.length>0||countdown<=3&&(!s.rules.manual||s.allowNext||s.wave>=15&&s.wave<18);
  $('summon').textContent='지금 공세';
  $('planner').hidden=!active;
  renderMarket();
  document.body.classList.toggle('planning',paused&&active);
  banner.hidden=!active||(s.built&&countdown>10&&!s.pending.length);
  const region=s.sky&&({'크레바스':'건물 붕괴 예고 · 개간 가능','우박':'낙하 지점 회피','혹한':'병력 현재 체력 −4% / 4초','폭설':'병력 이동 −28%','폭우':'낙뢰 예고','질풍':'적 이속 +20%','폭염':'병력 이속 −15%','지진':'본진 외 시설 일부 붕괴','자기 폭풍':'적 주기적 둔화','유성우':'적에게 운석 낙하'})[s.sky];
  $('climate').textContent=s.sky?s.sky+' · '+region+' '+Math.ceil(s.skyEnd-s.time)+'초':'';
  const bars=$('bossBars');
  bars.classList.toggle('imperial',s.throne?.step==='fight');
  bars.replaceChildren();
  if(active)for(const u of [...s.enemies,...s.bases].filter(t=>t.boss&&t.hp>0).sort((a,b)=>Number(!!b.part)-Number(!!a.part)||(b.stage||0)-(a.stage||0)).slice(0,4)){
    const el=document.createElement('div');
    el.textContent=(u.stage?'P'+u.stage+' ':'')+(u.zone==='다크룸'?'심연':u.boss==='winterStar'?'빙하 협곡':u.march?'침공 ×2':u.returning&&!u.march?'복귀 중':u.zone||u.wave+'차')+' · '+u.title+(u.mask?' · '+({ram:'철갑 산군',eye:'흑요 감시자',wasp:'독침 여왕'})[u.mask]:'')+(u.wind?.type==='stomp'?' · 거인의 발자국':'')+(u.locked?(u.part?' [양손 파괴]':' [기사 처치]'):'')+(u.regen?' ↑':'')+'   '+Math.ceil(u.hp)+' / '+u.maxHp;
    if(u.part){
      const head=u.part==='head';
      el.classList.toggle('palm',!head);
      el.textContent=(head?'P'+u.stage+' 대식의 황제'+(u.locked?' · 손 먼저':''):u.title)+' '+Math.ceil(100*u.hp/u.maxHp)+'%';
    }
    if(u.gateUntil>s.time)el.textContent='천면인마 · 피해 차단 '+(u.gateUntil-s.time).toFixed(1)+'초 · '+Math.round(u.hp/u.maxHp*100)+'%';
    el.style.setProperty('--hp',(100*u.hp/u.maxHp)+'%');el.style.setProperty('--tint',u.tint);
    bars.append(el);
  }
  if(s.hunted||s.wave>=marchWave(s.rules)-5&&!s.rules.trial)banner.hidden=false;
  banner.textContent=s.hunted?'추격대 출격 · 무한 증원':!s.built?'빈 땅에 본진 설치  '+Math.ceil(s.deadline-s.time)+'초':
    s.pending.length?s.wave+'차 공세 진행 중':(s.wave+1)+'차 공세  '+countdown+'초';
  if(s.dark==null&&!s.rules.trial&&s.wave>=marchWave(s.rules)-5){
    banner.textContent=s.march?'최후의 진격 · 적 전력 ×2':'경고 · 보스 강화 중 · '+marchWave(s.rules)+'차 본진 침공';
    if(s.march){$('summon').hidden=$('defer').hidden=true;}
  }
  expeditionUI(s);
  if(s.rules.manual&&s.built&&!s.march&&!s.allowNext&&countdown<=0&&s.dark==null){
    banner.hidden=false;banner.textContent='수동 대기 · 자원 생산 중지';
  }
  if(s.rules.endless&&s.built&&!s.pending.length)banner.textContent='∞ 방어 · '+banner.textContent;
  if(s.hiddenFight&&s.dark==null){banner.hidden=false;banner.textContent='빙하 협곡 · 마지막 별';$('summon').hidden=$('defer').hidden=true;}
  const life=s.rules.blind?'???':heartStrip(s.hero);
  if($('health').dataset.life!==life){$('health').dataset.life=life;$('health').innerHTML=life;}
  $('rushBar').value=Math.max(0,1-(s.next-s.time)/Math.max(1,s.next-(s.lastWave||0)));
  $('wave').textContent=s.rules.training32?'연습':s.march?'최종 결전':s.status==='playing'?(rest?'정비':s.wave+'차')+' · '+countdown+'초':'종료';
  if(s.rules.training32){banner.hidden=true;$('tips').textContent='';}
  if(s.dark!=null&&active){
    $('wave').textContent='다크룸 '+s.dark+'/10';
    banner.hidden=false;banner.textContent=s.unresolved.length?'심연의 군세 · '+s.dark+'차 방어':(s.dark+1)+'차 균열 · '+countdown+'초';
  }
  const t=s.rules.trial?Math.max(0,Math.ceil(300-s.time)):Math.floor(s.time);
  $('tips').textContent=s.reconnectWait||(!paused&&!banner.hidden&&innerWidth>550?'':paused?'전술 정지 · 건설 및 지휘 가능':!s.built?'① 빈 땅에 본진 설치':s.time<24&&!s.buildings.some(b=>b.type==='turret')?'② 기관포탑을 골라 본진 옆에 설치':s.time<32?'③ 이동하며 방향 사격 · 조준선을 피하세요':'');
  $('objective').parentElement.hidden=!!ui.selected.size;
  $('mini').parentElement.hidden=document.body.dataset.panel!=='info'&&s.buildings.some(u=>u.type==='barracks'&&ui.selected.has(u.id));
  $('clock').textContent=[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':');
  $('speed').textContent=speed+'×';$('speed').disabled=online||!active||s.rules.trial;
  if(online){
    const v=s.vote,btn=$('summon');
    $('defer').hidden=!host||!v||v.locked;
    btn.hidden=!active||!v||s.march||v.wave!==(s.dark!=null?101+s.dark:s.wave+1);
    if(!btn.hidden){
      const mine=v.yes.includes(s.hero.id),waiting=s.next-s.time<=1/30;
      btn.disabled=paused||v.locked;
      btn.dataset.ready=mine?'yes':'no';
      btn.textContent=(s.dark!=null?'다크룸 '+(s.dark+1):v.wave)+'차 공세  ·  '+(v.locked?countdown+'초 뒤 시작':(mine?'수락 취소':'수락')+'  '+v.yes.length+' / '+v.need);
      if(waiting&&!v.locked){banner.hidden=false;$('wave').textContent='투표 대기';banner.textContent='공세 투표 대기 · 자동 생산 일시 정지';}
    }else if(s.unresolved.length&&!s.march&&s.dark==null){
      $('wave').textContent=s.wave+'차 방어 중';
      if(s.wave<marchWave(s.rules)-5)banner.hidden=true;
    }
  }else{$('summon').disabled=false;$('summon').dataset.ready='no';$('summon').hidden||=!active;}
  if(s.rules.hexes?.length&&s.time<10){banner.hidden=false;banner.textContent='변이 저주  ·  '+s.rules.hexes.join(' / ');}
  if(s.dark==null&&s.sweepUntil>s.time){
    banner.hidden=false;banner.textContent='청소부 습격  ·  경제 시설 방어  '+s.wave+'/18';
    $('defer').hidden=$('summon').hidden=true;
  }
  if(s.wave===20&&s.bases.some(u=>u.rebuilt)&&s.time-s.lastWave<9){banner.hidden=false;banner.textContent='망자의 전초기지 재건 · 좀비 시체를 4초 내에 파괴하세요';}
  $('pause').textContent=paused?'계속':'일시정지';$('pause').disabled=!active||(online&&!host)||!!s.reconnectWait;
  $('objective').textContent=!s.built?(s.rules.beginner?45:25)+'초 안에 빈 땅에 본진을 설치하세요.':s.bases.some(b=>b.type==='outpost')?'전초기지 '+s.bases.filter(b=>b.type==='outpost').length+'곳 생존 · 점령하면 해당 방향의 공세가 멈춥니다.':'가장 먼 붉은 본진을 파괴하세요.';
  if(rest)$('objective').textContent=(s.wave%7===0?'주간 정비':'방어 성공')+' · '+countdown+'초 동안 기지를 정비하세요.';
  if(s.dark==null&&!s.rules.trial&&s.built&&!rest)$('objective').textContent='변이 '+((s.rules.clears||0)+1)+' · 전초기지 '+s.bases.filter(v=>v.type==='outpost').length+'곳 · 적 본진 피해 감소 '+Math.round(battle.shield()*100)+'%';
  if(s.dark!=null)$('objective').textContent='균열에서 오는 모든 적을 막으세요 · 10차 오메가 사탄';
  else if(s.counter)$('objective').textContent=(s.rules.ultra?'울트라':'슈퍼 하드')+' · '+s.counter.label;
  if(s.rules.trial)$('objective').textContent='본진과 개척자를 지켜 5분간 생존하세요.';
  if(s.rules.superHard&&s.dark==null&&s.unresolved.length&&!s.march&&!s.throne)
    $('objective').textContent+=' · 출격 대기 '+(s.queuedCount??s.pending.length)+' / 전장 '+(s.enemyCount??s.enemies.length);
  $('build-info').textContent=ui.place?'· '+buildings[ui.place].name+(ui.place==='wall'?' 선택 · 드래그로 연속 설치':' 선택'):'';
  for(const button of $('build').children){
    const type=button.dataset.build;
    const price=battle.price(type);
    if(button.dataset.cost!==String(price)){
      button.dataset.cost=price;
      button.querySelector('.cost span').lastChild.textContent=price||'무료';
      button.title=buildings[type].name+' · '+costLabel({...buildings[type],cost:price})+' · '+buildings[type].hint;
      button.setAttribute('aria-label',button.title);
    }
    if(s.rules.practice)$('objective').textContent=s.arena?(s.arena.result||'청 '+s.enemies.filter(u=>u.arenaTeam===0).length+' : '+s.enemies.filter(u=>u.arenaTeam===1).length+' 홍 · '+Math.floor(s.time-s.arena.since)+'초')+' · 이동 WASD / 조이스틱 · 소환에서 대전 종료':'훈련장 · 소환으로 표적과 보스 선택';
    button.disabled=!active||s.throne?.troops!=null||(type==='core'?s.built:!s.built)||(buildings[type].unique&&s.buildings.some(v=>v.type===type));
    button.classList.toggle('active',ui.place===type);
  }
  if(s.reconnectWait){banner.hidden=false;banner.textContent=s.reconnectWait;$('objective').textContent=s.reconnectWait;}else if(s.afterMask&&s.dark==null){
    $('wave').textContent='최후의 추격';
    $('objective').textContent='추가 보스 천면인마를 쓰러뜨리고 다크룸으로 진입하세요.';
    banner.hidden=false;banner.textContent=(s.rules.ultra?'울트라 슈퍼 하드':'슈퍼 하드')+' · 천면인마 출현';
    $('summon').hidden=$('defer').hidden=true;
  }else if(s.throne){
    const a=s.throne,stage=a.step;
    const objective=stage==='seal'?'중앙 마법진을 밟으면 아군 전원이 집결합니다':stage==='rising'?'최후의 전투 · '+(a.troops??s.friends.length)+'기 집결 · 기지 가동 중지':stage==='defeated'?'남은 보스를 처치하세요':a.second?'Ⅱ · 끝없는 허기 · 황제의 머리를 파괴하세요':'Ⅰ · 양손을 파괴하고 머리 체력을 50%까지 낮추세요';
    $('objective').textContent=objective;
    $('wave').textContent=stage==='seal'?'중앙 집결':stage==='rising'?'강림':a.second?'황제 Ⅱ':'황제 Ⅰ';
    banner.hidden=false;banner.textContent=objective;
    $('summon').hidden=$('defer').hidden=true;
  }else if(s.rules.clears===3&&s.dark==null&&!s.rules.trial&&!s.march){
    $('objective').textContent='변이 4 · 붉은샛 파괴 후 중앙 마법진으로 이동';
    if(s.march)banner.textContent='적 전력 ×2 · 붉은샛을 파괴하세요';
  }else if(s.march)$('objective').textContent='결전 · 진격하는 군주를 격파하세요. 적 체력·공격력 ×2';
  renderStats();
  if(ui.place)$('objective').textContent=buildings[ui.place].hint+(!s.rules.trial&&buildings[ui.place].gun?' · 적 본진 20칸 / 전초기지 9칸 내 설치 금지':'');
  $('build-info').title=ui.place?buildings[ui.place].hint:'';
  const lootKey=JSON.stringify(s.items);
  if($('loot').dataset.items!==lootKey){
    const loot=Object.entries(s.items).map(([id,n])=>'<button type="button" aria-label="'+allGear[id].name+'" data-item="'+id+'" data-tier="'+allGear[id].tier+'">'+glyph(id)+(n>1?'×'+n:'')+'</button>').join('');

    itemCard(detail,null);
    $('loot').dataset.items=lootKey;
    $('loot').innerHTML=loot||'—';
  }
  const b=s.buildings.find(u=>ui.selected.has(u.id));
  const friends=s.friends.filter(u=>ui.selected.has(u.id));
  const drop=active?battle.nearbyDrop():null;
  const preview=$('item-preview');
  const reward=s.rewards[0];
  const cache=battle.cache();
  if(active&&battle.nearbyPart()&&!reward){
    itemCard(preview,null);
  }else if(active&&cache&&!reward){
    itemCard(preview,cache.id,'E · 수거');
  }else if(active&&reward){
    reward.until??=s.time+2.6;
    itemCard(preview,reward.id,reward.reason+' · 획득'+(reward.formed?' · 세트 완성! '+reward.formed:' 및 자동 장착'));
    if(s.time>=reward.until)s.rewards.shift();
  }else{
    itemCard(preview,null);
  }
  const [roleName,,ability]=classes[s.hero.role]||classes.hero;
  let inspect=portrait(s.hero.role||'hero',1,s.hero.skin)+roleName+' · 사거리 '+battle.stats().range+'<br>'+(s.rules.trial?'동아리 공통 장비':ability)+(s.hero.role==='warden'?'<br>부활 '+(s.hero.revive?'가능':'소진'):'');
  for(const id of [s.hero.winter,s.hero.winter2])if(winterKit[id])inspect+='<br>장비 · '+winterKit[id].name;
  if(b){
    const d=buildings[b.type];
    const upgrade=battle.upgradePrice(b);
    const batch=b.type==='wall'?battle.wallQuote(ui.selected):null;
    const buttons=s.throne?.troops!=null?[]:[
      ['repair',s.hero.repairAt>s.time?'수리 '+(s.hero.repairAt-s.time).toFixed(1)+'초':'수리 · 10',b.hp>=b.maxHp||s.ore<10||s.hero.repairAt>s.time],
      ['upgrade',b.level===3?'최대 강화':'강화 · '+costLabel(upgrade),b.level>=3||!battle.canPay(upgrade)],

      ...(b.type==='core'?[]:[['demolish','철거 · Del',false]])
    ];
    inspect=portrait(b.type,b.level)+'<strong>'+d.name+'</strong> · Lv.'+b.level+'<br>내구도 '+Math.ceil(b.hp)+' / '+b.maxHp+
      (b.level<3?'<br>강화 후 내구도 '+b.maxHp+' → '+(b.maxHp+Math.round(d.hp*.45))+(d.gun?'<br>피해 '+d.gun[0]*b.level+' → '+d.gun[0]*(b.level+1)+' · 범위 '+(d.range+13*(b.level-1))+' → '+(d.range+13*b.level):['mine','mill','forge'].includes(b.type)?'<br>초당 생산 '+battle.share(battle.productionRate(b)).toFixed(2)+' → '+battle.share(battle.productionRate(b,b.level+1)).toFixed(2):b.type==='clinic'?' · 회복 간격 '+(35-5*b.level)+'초 → '+(30-5*b.level)+'초':b.type==='barracks'?' · 생산 속도 +25%p':''):'')+
      '<br>'+d.hint+
      (b.type==='heartPlant'?'<br>다음 지급 '+b.grantWave+'차 공세':'')+
      (b.level===3&&['mine','mill','forge'].includes(b.type)?'<br>초당 생산 '+battle.share(battle.productionRate(b)).toFixed(2):'')+
      (d.gun?'<br>누적 피해 '+Math.floor(b.damage):'')+
      (b.type==='barracks'?production(b):'')+'<br>'+
      buttons.map(([action,label,disabled])=>'<button data-action="'+action+'" '+(disabled||!active?'disabled':'')+'>'+label+'</button>').join('');
    if(batch&&ui.selected.size>1){
      const n=batch.walls.length;
      inspect=portrait('wall',b.level)+'<strong>방벽 '+ui.selected.size+'칸 선택</strong><br>강화 가능 '+n+'칸 · 최대 단계 제외<br>'+costLabel(batch.price)+
        '<br><button data-action="wallBatch" '+(!n||n>200||!battle.canPay(batch.price)?'disabled':'')+'>'+(!n?'최대 강화':n>200?'200칸 이하로 선택':battle.canPay(batch.price)?'한 단계 일괄 강화':'자원 부족')+'</button>';
    }else if(batch)inspect+='<br>방벽부터 드래그하면 여러 칸을 강화합니다.';
  }else if(friends.length){
    const lead=friends.reduce((a,b)=>a.range>=b.range?a:b);
    inspect=portrait(lead.type)+troops[lead.type].name+' · '+friends.length+'기 선택<br>최장 사거리 '+lead.range+' · 공격 '+lead.power+'<br>'+troops[lead.type].hint+(lead.type==='doctor'?'<br>치료제 '+(lead.charges??6)+'/6 · 본진에서 12초당 1회 충전':'')+
      '<br><button data-action="advance">공격 이동</button><button data-action="follow">합류</button><button data-action="stop">정지</button>';
  }
  else if(drop)inspect=resources[drop.resource]+' +'+battle.bundle(drop)+' · E 수거';
  if(inspect!==lastInspect){$('inspect').innerHTML=inspect;lastInspect=inspect;}
}
$('inspect').addEventListener('click',event=>{
  const action=event.target.dataset.action;
  if(!action||!active)return;
  if(action==='advance'){setAttackMove();return;}
  if(action==='stop'||action==='follow'){troopCommand(action);return;}
  const b=battle.state.buildings.find(u=>ui.selected.has(u.id));
  if(!b)return;
  if(action==='wallBatch'){
    const rows=battle.wallQuote(ui.selected).walls.map(u=>[u.id,u.level]);
    if(online)transmit('wallBatch',{rows});else{notify(battle.improveWalls(rows));update();}
    return;
  }
  if(action==='rally'){cancelTouch();commandMode=true;notify('집결 지점을 선택하세요');return;}
  if(online){transmit(action,{id:b.id,type:event.target.dataset.type,slot:Number(event.target.dataset.slot)});return;}
  if(action==='train'){if(!battle.queue(b,event.target.dataset.type))notify('자원과 대기열을 확인하세요');update();return;}
  if(action==='cancelJob'){
    const [job]=b.queue.splice(Number(event.target.dataset.slot),1);
    if(job){battle.state.wood+=job.wood||0;battle.state.metal+=job.metal||0;battle.state.ore+=troops[job.type].price;battle.state.metrics.spent-=troops[job.type].price;}
    update();return;
  }
  if(action==='demolish'){demolishSelected();return;}
  battle[action](b);
  update();
});
function finish(){
  closeForge();
  cancelTouch();
  const s=battle.state;
  if(s.rules.trial){
    persist();active=false;keys.clear();ui.place=null;
    $('overlay').hidden=false;$('resume').disabled=!saved;
    $('headline').textContent=s.status==='won'?'방어 성공':'방어 종료';
    $('intro').textContent=summary(s);
    update();return;
  }
  if(s.rules.lab){$('menu').click();return;}
  countErrands(s);rememberRun(s);
  const wonRun=s.status==='won';
  const progress=s.wave-(s.dark==null?s.unresolved.length:0);
  const bonus=challenges.filter(key=>s.rules[key]).length;
  const payout=reward32(s,profile)+(wonRun&&!s.rules.beginner?25*bonus:0);
  profile.cores+=payout;
  const nextRank=wonRun&&progressWin(s.rules);
  showBreach(s);
  if(active)countErrands(battle.state);
  save();active=false;keys.clear();ui.place=null;ui.drag=null;ui.wallStart=null;
  if(s.rules.endless){
    const best=Math.max(Number(localStorage.getItem('ashBest31'))||0,progress);
    localStorage.setItem('ashBest31',String(best));
  }else submitRun(battle.state);
  const won=battle.state.status==='won';
  $('headline').textContent=won?'잿빛 변경 확보':'작전 실패';
  $('intro').textContent=s.hunted&&!won?'추격대에 포위됐습니다. 다음에는 제한 시간 안에 본진을 지어 보세요.':battle.state.timeout?'25초 안에 본진을 설치하지 못했습니다. 새 작전에서 빈 땅을 클릭하세요.':won?'적 본진을 파괴했습니다. 방어선을 넘어 변경을 탈환했습니다.':'개척자 또는 본진을 잃었습니다. 새 작전에서 다른 위치에 기지를 세워 보세요.';
  if(won)$('intro').textContent='붉은샛 탈환 · 다음 변이 '+nextRank+'단계';
  if(s.rules.endless){$('headline').textContent='무한 방어 종료';$('intro').textContent=progress+'차 방어 성공 · 최고 '+localStorage.getItem('ashBest31')+'차';}
  if(won&&s.rules.region==='ice'&&!s.rules.ultra&&!s.rules.superHard)$('headline').textContent='빙하 협곡 · '+(s.darkCleared?'얼어붙은 기억':'새벽의 귀환');
  $('intro').textContent+=' · 코어 +'+payout;
  $('resume').disabled=true;$('overlay').hidden=false;afterAction(s,payout);
  update();
}
let previous=performance.now(),acc=0;
function bindPad(id,directions){
  const pad=$(id),knob=pad.querySelector('i');
  let pointerId=null,rect=null;
  function clearDirections(){
    for(const key of directions)keys.delete(key);
  }
  function release(event){
    if(event?.pointerId!=null&&pointerId!==event.pointerId)return;
    pointerId=null;
    clearDirections();
    knob.style.transform='';
    if(online)sendControls();
  }
  function steer(event){
    if(pointerId!==event.pointerId)return;
    if(!active||paused||guide.open){release();return;}
    if(event.cancelable)event.preventDefault();
    const dx=event.clientX-rect.left-rect.width/2;
    const dy=event.clientY-rect.top-rect.height/2;
    const distance=Math.hypot(dx,dy);
    const scale=Math.min(1,rect.width*.31/(distance||1))*pad.offsetWidth/rect.width;
    knob.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';
    const previous=directions.map(key=>keys.has(key));
    clearDirections();
    if(distance<rect.width*.075){if(online)sendControls();return;}
    const ix=dx>0?1:0,iy=dy>0?3:2;
    if(Math.abs(dx)>distance*(previous[ix]?.33:.415))keys.add(directions[ix]);
    if(Math.abs(dy)>distance*(previous[iy]?.33:.415))keys.add(directions[iy]);
    if(online)sendControls();
  }
  pad.addEventListener('pointerdown',event=>{
    if(pointerId!==null||!active||paused||guide.open)return;
    event.preventDefault();
    rect=pad.getBoundingClientRect();
    pointerId=event.pointerId;
    pad.setPointerCapture(pointerId);
    steer(event);
  });
  pad.addEventListener('touchstart',event=>event.preventDefault(),{passive:false});
  pad.addEventListener('pointermove',steer);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,release);
  window.addEventListener('blur',release);
  window.addEventListener('resize',release);
}
bindPad('walkPad',['a','d','w','s']);
bindPad('firePad',['arrowleft','arrowright','arrowup','arrowdown']);
$('mobileGuide').onclick=toggleGuide;
$('info').onclick=()=>panel(document.body.dataset.panel==='info'?'':'info');
$('construction').onclick=()=>panel(document.body.dataset.panel==='build'?'':'build');
$('cancel').onclick=()=>{cancelTouch();ui.selected.clear();ui.place=null;update();};
$('gather').onclick=()=>{if(active&&!paused)pick();};
$('army').onclick=()=>{
  if(!active)return;
  cancelTouch();ui.place=null;
  ui.selected=new Set(battle.state.friends.map(u=>u.id));
  notify('병력 '+ui.selected.size+'기 선택');update();
};
function troopCommand(type){
  if(!active)return;
  cancelTouch();
  if(!battle.state.friends.some(u=>ui.selected.has(u.id))){
    notify('먼저 병력을 선택하세요.');return;
  }
  if(type==='order'){
    commandMode=true;
    $('order').classList.add('active');
    notify('이동할 곳이나 공격할 적을 탭하세요.');
  }else{
    orderFriends(type==='follow'?{follow:true}:null);
    notify(type==='follow'?'개척자 따라오기':'부대 정지');
  }
}
for(const type of ['order','follow','stop'])$(type).onclick=()=>troopCommand(type);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&active&&!online){keys.clear();cancelTouch();paused=true;save();update();}
});
let nextProfileSave=0;
function playClock(now){
 if(document.hidden||paused||battle.state.portal||battle.state.rules.lab)return;
 const key=online?'coopMs':'soloMs';
 profile[key]=(profile[key]||0)+Math.min(1000,Math.max(0,now-previous));
 if((online||battle.state.rules.trial)&&now>nextProfileSave){
   nextProfileSave=now+30000;persist();
 }
}
function frame(now){
  if(trigger33&&(!active||paused||document.hidden||!battle.state.items.aim33))stop33();
  if(active&&online&&now-receivedAt<2500)playClock(now);
  if(active&&!online&&!paused&&!$('desk').open&&!$('gateDialog').open&&!$('contract').open&&!$('forge').open&&!guide.open&&!$('settings').open){
    playClock(now);
    const metrics=battle.state.metrics;
    metrics.frames++;metrics.elapsed+=(now-previous)/1000;
    acc+=Math.min(.1,(now-previous)/1000)*speed;
    const mapRev=battle.state.landRev;
    while(acc>=1/30){battle.tick(1/30,keys);acc-=1/30;}
    if(battle.state.rules.training32)teach32(battle.state);
    if(mapRev!==battle.state.landRev)terrain=terrainArt(battle.map,battle.state.rules.region);
    camera=cameraFor(battle.state.hero,zoom,field.width,field.height);
    if(battle.state.time-saveMark>=5){saveMark=battle.state.time;save();}
    if(battle.state.status!=='playing'){flashHit(battle.state);finish();}
  } else acc=0;
  previous=now;
  if(now>=refresh){refresh=now+180;update();}
  if(now>=notice)$('toast').textContent='';
  if(active){
    const box=field.getBoundingClientRect();
    const ratio=Math.max(.78,Math.min(box.width/620,box.height/400,1.85),box.width/1320,box.height/1040);
    const w=Math.min(1320,Math.max(1,Math.round(box.width/ratio))),h=Math.min(1040,Math.max(1,Math.round(box.height/ratio)));
    if(field.width!==w||field.height!==h){field.width=w;field.height=h;}
    const authority=battle.state.hero;
    if(online){
      const at=performance.now();
      sendControls(at);
      battle.state.hero=localHero(authority,at);
    }
    camera=cameraFor(battle.state.hero,zoom,w,h);
    if(online&&tracks.length){
      const t=Math.max(0,Math.min(1,(now-receivedAt)/frameSpan));
      for(const [u,x,y,dx,dy] of tracks){u.x=x+dx*t;u.y=y+dy*t;}
      if(t===1)tracks=[];
    }
    flashHit(battle.state);
    const screenMini=touchScreen.matches?miniTouch:mini;
    const refresh=performance.now()>=(battle.nextMini||0);
    draw(ctx,screenMini,terrain,battle,camera,ui);
    if(refresh&&screenMini===miniTouch&&mini.canvas.offsetWidth)mini.drawImage(miniTouch.canvas,0,0);
    battle.state.hero=authority;
    pillScreen(battle.state);
  }
  if(!active)restoreWords();
  if(!active&&idleFor()>=600000){setTimeout(()=>requestAnimationFrame(frame),500);return;}
  requestAnimationFrame(frame);
}
update();
requestAnimationFrame(frame);

// Set this to the HTTPS origin of the ranking service when publishing.
const API_ORIGIN='https://goa-ashland-9.onrender.com';
$('scores').hidden=$('coop').hidden=!API_ORIGIN;
if(account)loadCloud();
// Warm the sleeping host without sending credentials or requiring a CORS preflight.
// Only retry the harmless wake request, never a registration that may have succeeded.
async function prepareAccountServer(){
  for(let attempt=0;attempt<2;attempt++){
    try{
      const response=await fetch(API_ORIGIN+'/wake',{method:'POST',body:'{}',signal:AbortSignal.timeout(attempt?65000:45000)});
      if(response.ok&&(await response.json()).ok===true)return;
    }catch{}
    if(!attempt)await new Promise(resolve=>setTimeout(resolve,1200));
  }
  throw Error('서버 연결이 지연되고 있습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 시도하세요.');
}
async function api(path,payload={},anonymous=false){
  if(!API_ORIGIN)throw Error('순위 서버 연결 전입니다. 개인 플레이가 가능합니다.');
  const headers={'Content-Type':'application/json'};
  if(account&&!anonymous)headers.Authorization='Bearer '+account.session;
  const owner=account;
  let body=JSON.stringify(payload);
  if(path==='save'&&cloudGzip&&body.length>2048&&typeof CompressionStream==='function'){
    try{
      const bytes=await new Response(new Blob([body]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
      if(bytes.byteLength<body.length){body=bytes;headers['Content-Encoding']='gzip';}
    }catch{}
  }
  const response=await fetch(API_ORIGIN+'/'+path,{method:'POST',headers,body,signal:AbortSignal.timeout(85000)});
  const result=await response.json().catch(()=>{throw Error('서버가 응답하지 않습니다. 잠시 후 다시 시도하세요.');});
  if(response.status===401&&owner&&owner===account){
    try{sessionStorage.removeItem('frontier-account');localStorage.removeItem('frontier-account');}catch{}
    loadingCloud=true;
    account.expired=true;
    statusCloud('세션 만료 · 기기에 저장 중 · 다시 로그인하세요');
    if(!active)accountUI();
  }
  if(!response.ok)throw Error(result.error||'서버 오류');
  return result;
}
let entryMode='';
function openEntry(mode){
 entryMode=mode;
 if(!$('board').open)$('board').showModal();
 accountUI();$('board').scrollTop=0;
 if(mode)$('nick').focus();
}
$('loginEntry').onclick=()=>openEntry('login');
$('signupEntry').onclick=()=>openEntry('register');
const lessons=[
 ['본진부터 세워요','새 작전을 시작하면 본진이 선택돼요. 25초 안에 주변이 넓은 빈 땅을 눌러 설치하세요. 김준혁용 모드는 45초를 줘요.','이동  WASD · 왼쪽 조이스틱',['hero','core']],
 ['자원을 모아요','채굴기와 제재소로 광물과 목재를 확보하세요. 자원 시설은 방벽 안쪽에 두면 청소부 습격을 막기 쉬워요.','건설 메뉴 → 경제 → 시설 선택 → 빈 땅',['mine','mill']],
 ['첫 공세를 막아요','방벽을 드래그해 길목을 막고 뒤에 포탑을 세우세요. 내 캐릭터는 방벽을 통과할 수 있어요.','공격  방향키 · 오른쪽 조이스틱',['wall','turret']],
 ['병력을 지휘해요','병영을 눌러 병력을 생산하세요. 여러 병력을 드래그해 선택하고 목표 지점을 지정하세요.','PC  드래그 선택 → 우클릭 이동',['barracks','soldier']],
 ['붉은 본진으로 진격해요','전초기지를 부수면 보복 공세가 시작돼요. 방어선을 먼저 점검하고 병력과 함께 붉은 본진과 보스에 도전하세요.','작전 중 조작법 버튼으로 키를 확인할 수 있어요.',['hero','soldier','turret']]
];
let lessonIndex=0;
function showLesson(i){
 lessonIndex=i;const [title,body,keys,icons]=lessons[i];
 $('lessonStep').textContent='첫 작전  '+(i+1)+' / '+lessons.length;
 $('lessonArt').innerHTML=icons.map(t=>portrait(t)).join('');
 $('lessonTitle').textContent=title;$('lessonText').textContent=body;$('lessonKeys').textContent=keys;
 $('lessonBack').disabled=!i;$('lessonNext').textContent=i===lessons.length-1?'로비로':'다음 →';
 if(!$('lessons').open)$('lessons').showModal();
 $('lessons').scrollTop=0;
}
function tutorial32(){
 if(active||online)return;
 begin(null,{lab:true,practice:true,training32:true,role:'hero',clears:0},true);
 const b=battle,s=b.state;
 s.randomSites=false;s.bases=[];s.enemies=[];s.caches=[];s.deadline=s.next=s.nextSky=1e8;
 s.ore=s.wood=s.metal=3000;s.drops=[{x:400,y:528,resource:'ore'}];
 s.step32=0;b.map.fill(0);b.grid();b.reveal();terrain=terrainArt(b.map);
 $('guide32').hidden=false;notify('연습 작전 · 저장한 작전은 유지됩니다');teach32(s);
}
function teach32(s){
 const h=s.hero,has=k=>s.buildings.some(u=>u.type===k);
 const phase=s.step32;
 const lessons32=[
 ['WASD 또는 왼쪽 패드로 오른쪽 광물에 다가가세요',Math.hypot(h.x-304,h.y-528)>9],
 ['본진을 빈 땅에 설치하세요 · T 추천 설치',s.built,'core'],
 ['파란 광물 가까이 이동해 자동 수거하세요',!s.drops.some(v=>v.resource==='ore')],
 ['채굴기를 설치하세요',has('mine'),'mine'],
 ['빈 땅 두 칸 이상 드래그해 방벽을 이으세요',s.buildings.filter(u=>u.type==='wall').length>=2,'wall'],
 ['방벽 뒤에 기관포탑을 설치하세요',has('turret'),'turret'],
 ['방향키 또는 오른쪽 패드로 사격하세요',h.firing],
 ['병영을 지으세요',has('barracks'),'barracks'],
 ['병영을 눌러 병력을 한 명 생산하세요',s.friends.length>0],
 ['병력을 선택하고 우클릭으로 이동 또는 합류(F)',s.friends.some(u=>u.order)],
 ['발사해 빙결 갈래를 확인하세요',h.volley>=s.practiceVolley+4],
 ['첫 공세를 막으세요',s.wave===1&&!s.enemies.length],
 ['훈련 완료 · 연습 종료 후 새 작전을 시작하세요',false]
 ];
 const [text,done,type]=lessons32[phase];
 $('guide32').firstElementChild.textContent=(phase<12?(phase+1)+'/12　':'')+text;
 if(done){
   s.step32++;ui.place=null;
   if(s.step32===10){battle.takeItem({id:'iceFork',reason:'훈련 보급'});s.practiceVolley=h.volley||0;}
   if(s.step32===11){
     const home=s.buildings.find(v=>v.type==='core');s.wave=1;
     for(let i=0;i<5;i++)battle.spawn({x:home.x+160,y:home.y},'enemies','raider',i);
   }
   return teach32(s);
 }
 if(type&&s.auto32!==phase){ui.place=type;s.auto32=phase;}
}
$('exit32').onclick=()=>goLobby();
$('learn').onclick=tutorial32;
$('lessonNext').onclick=()=>lessonIndex+1<lessons.length?showLesson(lessonIndex+1):$('lessons').close();
$('lessonBack').onclick=()=>showLesson(Math.max(0,lessonIndex-1));
$('leaveLesson').onclick=()=>$('lessons').close();
function accountUI(){
 const signed=!!account&&!account.expired;
 if(signed)entryMode='';
 $('signupEntry').hidden=$('loginEntry').hidden=signed;
 $('board').querySelector('h2').textContent=entryMode==='register'?'회원가입':entryMode?'로그인':'내 계정';
 $('recordBody').hidden=!!entryMode;
 $('secret').autocomplete=entryMode==='register'?'new-password':'current-password';
 for(const btn of $('auth').querySelectorAll('button'))btn.hidden=!!entryMode&&btn.value!==entryMode;
  decorateCamp();
  $('loginHint').hidden=!!account&&!account.expired;
  if($('board').open)renderRecord();
  $('laboratory').hidden=!account?.admin||account.expired;

  $('manage').hidden=!account?.admin||account.expired;
  if($('manage').hidden){$('moderation').close();$('people').replaceChildren();}
  if(account?.expired&&!active){
    $('auth').hidden=false;$('logout').hidden=true;$('lobby').hidden=true;
    $('nick').value=account.name;
    $('result').textContent='세션 만료 · 같은 아이디로 다시 로그인하세요.';return;
  }

  $('auth').hidden=!!account||!API_ORIGIN;
  $('logout').hidden=!account;
  $('lobby').hidden=!account;
  readChat();
  $('reload').hidden=!API_ORIGIN;
  $('result').textContent=account?account.name+' · 다음 새 작전부터 기록됩니다.':'로그인 후 새 작전을 시작하세요.';
}
const rankCache=new Map();
async function rankRows(mode){
 const cached=rankCache.get(mode),owner=account;
 if(cached&&cached.owner===owner&&cached.until>Date.now())return cached.rows;
 const rows=await api('rank',{mode});
 rankCache.set(mode,{owner,rows,until:Date.now()+(mode==='weekly'?300000:60000)});
 return rows;
}
async function fetchWeekly(){
 if($('isle33').open||!account||account.expired||idleFor()>=300000)return;
 if(!API_ORIGIN||active||document.hidden)return;
 try{
   const [winner]=await rankRows('weekly');
   $('weekName').textContent=winner?.name||'첫 기록 대기 중';
   $('weekPoints').textContent=winner?winner.score.toLocaleString()+'점':'';
 }catch{$('weekName').textContent='집계 연결 대기';$('weekPoints').textContent='';}
}
fetchWeekly();setInterval(fetchWeekly,300000);
let rankMode='cores',rankRequest=0,visitors=new Set(),presenceRequest=0;
function rankNames(parent,names){
 const parts=String(names).split(' · ');
 for(const [i,part] of parts.entries()){
   if(i)parent.append(' · ');
   const match=part.match(/^([가-힣A-Za-z0-9_]+)(.*)$/);
   if(!match){parent.append(part);continue;}
   const player=document.createElement('span');player.className='rankPlayer';
   player.append(document.createElement('i'),match[1]);
   markVisit(player,match[1]);parent.append(player,match[2]);
 }
}
function rankLine(v,unit='점'){
 const li=document.createElement('li'),score=document.createElement('b');if(v.pos)li.dataset.pos=v.pos;
 score.textContent=v.score.toLocaleString()+unit;
 const names=document.createElement('span');names.className='rankNames';
 if(v.pos)names.append(v.pos+'위　');rankNames(names,v.name);
 li.append(names,score);
 if([...names.querySelectorAll('[data-visitor]')].some(el=>el.dataset.visitor===account?.name))li.className='myScore';
 $('leaders').append(li);
}
let coreList=[];
function listCores(){
 const name=$('rankSearch').value.trim().toLowerCase();
 $('leaders').replaceChildren();
 const rows=coreList.filter(v=>v.name.toLowerCase().includes(name));
 if($('reverse').getAttribute('aria-pressed')==='true')rows.reverse();
 for(const v of rows)rankLine(v,'');
 $('scoreStatus').textContent=rows.length?'':'표시할 순위가 없습니다.';
}
$('rankSearch').oninput=listCores;
$('reverse').onclick=()=>{$('reverse').setAttribute('aria-pressed',String($('reverse').getAttribute('aria-pressed')!=='true'));listCores()};
async function rankings(){
 const request=++rankRequest,mode=rankMode;
 for(const button of document.querySelectorAll('#rankModes [data-mode]'))button.setAttribute('aria-pressed',button.dataset.mode===mode);
 $('scoreTitle').textContent={cores:'코어 순위',mutation:'최고 변이 · 노말',easyMutation:'최고 변이 · 김준혁용',honors:'명예의 전당',solo:'솔로 순위',coop:'협동 순위'}[mode];
 const mutations=['mutation','easyMutation'].includes(mode);
  $('scoreHint').textContent=mutations?'클리어한 최고 단계 · 상위 100명':mode==='cores'?'보유 코어 상위 100명':mode==='honors'?'솔로·협동 통합 · 시간 기록은 v1.9부터 집계':'승리 5,000점 + 방어 차수 × 100 + 처치 수';
 $('filtersRank').hidden=$('mineRank').hidden=true;
 $('leaders').replaceChildren();$('leaders').className=mode;
 $('scoreStatus').textContent='순위 불러오는 중…';
 try{
   const rows=await rankRows(mode);
   if(mode==='honors')rows[3]=(await rankRows('mutation'))[0];
   if(request!==rankRequest)return;
   $('scoreStatus').textContent='';
   if(mode==='cores'){
     coreList=rows.rows;$('filtersRank').hidden=$('mineRank').hidden=false;
     $('mineRank').textContent=rows.self?'내 순위　'+rows.self+'위 / '+rows.count+'명　◆ '+rows.balance.toLocaleString():'로그인하면 내 순위가 표시됩니다.';
     listCores();return;
   }
   if(mode==='honors'){
     ['고아의 왕','스피드스터','패배자','돌연변이'].forEach((title,i)=>{
       const row=rows[i],card=document.createElement('li'),head=document.createElement('strong'),val=document.createElement('span');
       head.textContent=title;
       if(row){rankNames(val,row.name);val.append('　'+(i===3?row.score+'단계':i?Math.floor(row.score/60)+'분 '+row.score%60+'초':row.score.toLocaleString()+'점'));}
       else val.textContent='기록 대기 중';
       card.append(head,val,['최고 점수','최단 승리','최단 패배','노말 최고 변이 클리어'][i]);$('leaders').append(card);
     });return;
   }
   if(!rows.length)$('scoreStatus').textContent='아직 등록된 기록이 없습니다.';
   rows.forEach((v,i)=>rankLine({...v,pos:v.pos||i+1},mutations?'단계':'점'));
 }catch(error){if(request===rankRequest)$('scoreStatus').textContent=error.message;}
}
$('scores').onclick=()=>{$('ranking').showModal();heartbeat();rankings();};
$('closeScores').onclick=()=>$('ranking').close();
for(const button of document.querySelectorAll('#rankModes [data-mode]'))button.onclick=()=>{rankMode=button.dataset.mode;rankings();};
$('rank').onclick=()=>openEntry('');
$('dismiss').onclick=()=>$('board').close();
$('reload').onclick=()=>{rankCache.clear();rankings()};
$('showSecret').onchange=()=>{$('secret').type=$('showSecret').checked?'text':'password';};
$('board').addEventListener('close',()=>{$('secret').value='';$('showSecret').checked=false;$('secret').type='password';});
$('auth').onsubmit=async event=>{
  event.preventDefault();
  const form=$('auth');
  if(form.dataset.busy)return;
  const name=$('nick').value.trim(),password=$('secret').value;
  if(!/^[가-힣a-zA-Z0-9_]{2,16}$/.test(name)){$('result').textContent='아이디는 한글·영문·숫자·밑줄 2~16자로 입력하세요.';return;}
  if(password.length<8||password.length>128||new TextEncoder().encode(password).length>72){$('result').textContent='비밀번호는 8자 이상, 최대 72바이트입니다.';return;}
  for(const button of form.querySelectorAll('button'))button.disabled=true;
  form.dataset.busy='yes';$('result').textContent='계정 확인 중… 서버가 처음 깨어나는 데 시간이 걸릴 수 있어요.';
  try{
    const action=entryMode||event.submitter?.value||'login';
    await prepareAccountServer();
    $('result').textContent=action==='register'?'회원가입 처리 중…':'로그인 처리 중…';
    try{
      account=await api(action,{name,password,remember:$('keepLogin').checked},true);
    }catch(error){
      if(error instanceof TypeError||error.name==='TimeoutError'||error.name==='AbortError'){
        throw Error(action==='register'?'서버 연결이 끊겼습니다. 가입이 완료됐을 수도 있으니 먼저 로그인을 시도해 보세요.':'서버 연결이 끊겼습니다. 잠시 후 다시 로그인하세요.');
      }
      throw error;
    }
    try{sessionStorage.removeItem('frontier-account');localStorage.removeItem('frontier-account');
    ($('keepLogin').checked?localStorage:sessionStorage).setItem('frontier-account',JSON.stringify(account));}catch{}
    saveKey=guestKey+'-'+account.name;pendingSlot=null;revision=0;
    $('secret').value='';await loadCloud();accountUI();heartbeat();fetchWeekly();
    if(action==='register'&&!account.expired&&!active){$('board').close();tutorial32();}
    if(loadingCloud&&!account.expired)$('result').textContent='로그인 완료 · 저장 동기화가 중단됐습니다. 다시 로그인하세요.';
  }catch(error){$('result').textContent=error.message;}
  finally{
    $('showSecret').checked=false;$('secret').type='password';
    for(const button of form.querySelectorAll('button'))button.disabled=false;
    delete form.dataset.busy;
  }
};
$('logout').onclick=async()=>{
  if(uploading){$('result').textContent='저장 완료 후 로그아웃하세요.';return;}
  if(pendingSlot){await upload();if(pendingSlot||loadingCloud){$('result').textContent='저장 동기화 후 로그아웃하세요.';return;}}
  const pending=api('logout');
  $('messages').replaceChildren();delete $('messages').dataset.last;
  $('photo').value=$('message').value=$('chatError').textContent='';chatLayout(!$('chatBody').hidden);
  account=null;saveKey=guestKey;pendingSlot=null;revision=0;loadingCloud=false;
  for(const id of ['start','camp','coop'])$(id).disabled=false;
  applySlot(JSON.parse(localStorage.getItem(guestKey)));statusCloud('손님 · 기기 저장');
  try{sessionStorage.removeItem('frontier-account');localStorage.removeItem('frontier-account');}catch{}
  accountUI();
  try{await pending;}catch{$('result').textContent='이 기기에서 로그아웃했습니다. 서버 세션 만료 대기 중';}
  heartbeat();
};
async function startRun(state){
  if(!account||account.expired)return;
  state.owner=account.name;
  try{state.runId=(await api('start')).id;if(battle.state===state)save();}
  catch(error){notify(error.message);}
}
async function submitRun(state){
  if(!account||state.owner!==account.name||!state.runId)return;
  try{
    const result=await api('finish',{id:state.runId,wave:state.wave-(state.dark==null?state.unresolved.length:0),kills:state.kills,won:state.status==='won',seconds:Math.floor(state.time)});
    if(battle.state===state)$('intro').textContent+=' · '+result.score+'점 등록';
  }catch(error){if(battle.state===state)$('intro').textContent+=' · '+error.message;}
}

const catalog=[
  ...Object.entries(classes).map(([id,[name,cost,hint]])=>[id,name,'role',cost,hint]),
  ['plain','기본','skin',0,'기본 장비'],
  ['halo','금빛 고리','skin',45,'머리 위에 금빛 고리'],
  ['ice','빙하 날개','skin',65,'청록색 날개']
];
function showBreach(s){
 const prize=$('breachPrize');
 prize.hidden=!awardBreach(profile,s);
 if(!prize.hidden)prize.innerHTML=portrait('pioneer',1,'plain')+' <b>영구 해금 · 심연 개척자</b><br>'+abyssGear.map(([id,,name])=>glyph(id)+name).join('　')+'<br>캠프에서 장착 · 다음 작전부터 전용 모듈 6종 등장';
}
function camp(){
  const open=profile.owned.includes('pioneer'),book=$('breachBook');
  book.querySelector('summary').textContent=open?'심연 기록 · 전용 모듈 6 / 6 해금':'심연 기록 · 다크룸 10차 공세 승리 시 해금';
  book.querySelector('div').innerHTML=abyssGear.map(([id,tier,name,desc])=>'<p>'+glyph(id)+'<b>'+tier+' · '+name+'</b>　'+desc+'</p>').join('');
  companions();
  $('wealth').textContent=profile.cores+' 코어 · 노말 변이 '+(profile.clears+1)+' · 김준혁용 변이 '+((profile.easyClears||0)+1);
  $('shop').replaceChildren();
  for(const [id,name,slot,cost,description] of catalog){
    const owned=profile.owned.includes(id);
    const current=profile[slot]===id;
    const button=document.createElement('button');
    const sealed=['pioneer','drifter'].includes(id)&&!owned;
    button.disabled=sealed||current||(!owned&&profile.cores<cost);
    const type=slot==='role'?id:profile.role;
    const skin=slot==='skin'?id:profile.skin;
    button.classList.toggle('equipped',current);
    button.dataset.id=id;
    button.innerHTML=portrait(type,1,skin)+'<strong>'+name+'</strong><span>'+(sealed?(id==='drifter'?'빙하 협곡 정복':'다크룸 정복'):current?'사용 중':owned?'장착':cost+' 코어')+'</span><small>'+description+'</small>';
    button.onclick=()=>{
      const next={...profile,[slot]:id};
      if(!owned){
        next.cores-=cost;recordSpend(next,name+' 해금',cost,winterNow());
        next.owned=[...profile.owned,id];
      }
      try{
        profile=next;persist();
        camp();
      }catch{$('wealth').textContent='저장할 수 없어 구매가 취소되었습니다.';}
    };
    $('shop').append(button);
  }
}
$('camp').onclick=()=>{$('petResult').textContent='';camp();$('basecamp').showModal();};
$('back').onclick=()=>$('basecamp').close();

let reading=false,readAgain=false,chatFailures=0,chatNext=0;
function chatLayout(open){
 $('chatBody').hidden=!open;
 $('foldChat').setAttribute('aria-expanded',String(open));
 $('foldChat').textContent=open?'로비 채팅　−':'로비 채팅　＋';
 if(open)$('messages').scrollTop=$('messages').scrollHeight;
}
chatLayout(innerWidth>760&&innerHeight>540);
$('foldChat').onclick=()=>{chatLayout($('chatBody').hidden);readChat();};
async function readChat(sent=false){
  if(!sent&&$('isle33').open)return;
  if(sent&&reading)readAgain=true;
  if(!sent&&($('chatBody').hidden||idleFor()>=300000||Date.now()<chatNext))return;
  if(!account||account.expired||active||document.hidden||reading)return;
  reading=true;
  const session=account.session;
  try{
    const view=$('messages');
    const rows=await api('messages',{after:Number(view.dataset.last||0)});
    chatFailures=chatNext=0;
    if(!rows.length)return;
    $('chatError').textContent="";
    if(session!==account?.session)return;
    if(view.dataset.last===String(rows.at(-1)?.id))return;
    view.dataset.last=String(rows.at(-1)?.id);
    for(const row of rows){
      const line=document.createElement('div');
      if(row.prefix){const tag=document.createElement('b');tag.className='chatBadges';tag.textContent=row.prefix;line.append(tag);}
      const tag=upgrades.badge[row.badge];
      const nick=deskNode(line,'span',(tag?'['+tag[0]+'] ':'')+row.name);
      markVisit(nick,row.name);if(row.badge==='aurora')nick.classList.add('haloNick');if(tag)nick.style.color=tag[3];line.append(' › '+row.body);
      if(row.image){
        const image=document.createElement('img');image.alt='대기실 사진';image.src=row.image;image.loading='lazy';line.append(image);
      }
      view.append(line);if(view.children.length>40)view.firstChild.remove();
    }
    view.scrollTop=view.scrollHeight;
    if($('chatBody').hidden)$('foldChat').textContent='＋ '+(rows.at(-1).prefix||'')+rows.at(-1).name+' › '+(rows.at(-1).body||'사진');
  }catch(error){chatNext=Date.now()+Math.min(300000,12000*2**Math.min(++chatFailures,5));$('chatError').textContent=error.message;}
  finally{reading=false;if(readAgain){readAgain=false;readChat(true);}}
}
$('say').onsubmit=async event=>{
  event.preventDefault();
  const body=$('message').value.trim();
  const file=$('photo').files[0];
  if(!body&&!file)return;
  const owner=account;
  try{
    let image;
    if(file){
      if(file.size>10e6||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('10MB 이하 JPG, PNG, WebP를 선택하세요.');
      const bitmap=await createImageBitmap(file,{resizeWidth:360});
      const c=document.createElement('canvas'),scale=Math.min(1,420/bitmap.height);
      c.width=Math.max(1,bitmap.width*scale);c.height=Math.max(1,bitmap.height*scale);
      c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
      image=c.toDataURL('image/jpeg',.62);
      if(image.length>96000)image=c.toDataURL('image/jpeg',.42);
      if(image.length>96000)throw Error('사진 용량이 큽니다. 더 작은 이미지를 골라주세요.');
    }
    if(owner!==account)return;
    await api('send',{body,image,badge:profile.station?.badge});$('photo').value='';
    $('message').value='';
    await readChat(true);
  }catch(error){$('chatError').textContent=error.message;}
};
setInterval(readChat,12000);accountUI();

function transmit(action,data={}){
  if(socket?.readyState===1)socket.send(JSON.stringify({action,...data}));
}
function leaveRoom(hold=false){
 if(hold!==true){transmit('leave');forgetSeat();}
 else if(seat){seat.until=Date.now()+60000;storeSeat();}
 $('leaveChoice').close();
 markedPing='';$('gateDialog').close();$('contract').close();
 if(chamber&&!chamber.pet)closeForge();
 const old=socket;socket=null;old?.close();online=host=false;
 resetMovement();networkBuildings.clear();motionRows=null;latestWorld=sequence=receivedAt=0;
 $('revive').hidden=true;
 $('teamToast').textContent='';$('liveGraph').hidden=true;$('radio').hidden=true;$('comms').close();$('room').close();
}
function failure(reason){
 forgetSeat();
 $('intro').textContent=reason;
 if(online){$('menu').click();$('intro').textContent=reason;return;}
 const old=socket;socket=null;old?.close();
 $('roomStatus').textContent=reason;
 $('waiting').hidden=true;$('setup').hidden=false;
}
let tracks=[],receivedAt=0,frameSpan=100;
const networkBuildings=new Map();
let motionRows=null;
function unpackActor(row){
 if(!Array.isArray(row))return row;
 const [id,type,x,y,hp,maxHp,heading,aim,step,cool,wind,variant,chill,burn,acid,freeze,charm,root,stun,fear,dash,fracture]=row;
 return {id,type,x,y,hp,maxHp,heading:heading/100,aim:aim/100,step,cool:cool/100,wind,variant,chill,burn,acid,freeze,charm,root,stun,fear,dash,fracture};
}
function unpackShot([id,x,y,dx,dy,color,r,mode,impactTime]){
 return {id,x,y,dx:dx/100,dy:dy/100,color,r,knife:mode===1,blade:mode===2,ring:mode===3,impactTime};
}
function unpackFrame(m){
 const v=m.packed,s=m.state;
 s.enemies=v.enemies.map(unpackActor);s.bolts=v.bolts.map(unpackShot);
 s.friends=v.frame?v.friends.map(row=>{
   const u=unpackActor(row.slice(0,-3));
   u.range=row.at(-3);u.power=row.at(-2);u.charges=row.at(-1);
   return u;
 }):v.friends.map(([row,range,power,charges])=>({...unpackActor(row),range,power,charges}));
 if(v.frame){
   latestWorld=v.frame;
   if(v.reset)networkBuildings.clear();
   for(const id of v.removed||[])networkBuildings.delete(id);
   if(v.bases)s.bases=v.bases;
   if(v.drops)s.drops=v.drops;
 }else networkBuildings.clear();
 for(const [id,type,x,y,hp,maxHp,level,cool,aim,damage,paid,queue,rally,grantWave] of v.buildings)
   networkBuildings.set(id,{id,type,x,y,hp,maxHp,level,cool:cool/100,aim:aim/100,damage,paid,queue:queue||[],rally,grantWave});
 if(!v.frame||v.reset||v.buildings.length||v.removed?.length)s.buildings=Array.from(networkBuildings.values());
 m.shots=v.shots.map(unpackShot);
 m.effects=v.effects.map(row=>{
   const [kind,x,y,color,life,tx,ty,r,label]=v.frame?row.slice(1):row;
   return {kind,x,y,color,life:life/100,tx,ty,r,label};
 });
 tracks=[];
 const at=performance.now();
 frameSpan=online?Math.max(65,Math.min(165,(at-receivedAt)*.25+frameSpan*.75)):100;receivedAt=at;
 if(!online||s.suspended)return;
 const prev=battle.state;
 for(const [from,to] of [[prev.enemies,s.enemies],[prev.friends,s.friends],[prev.others,s.others],[prev.bolts,s.bolts],[battle.shots,m.shots],[prev.bases,s.bases]]){
   if(!to?.length||!from.length)continue;
   const old=new Map();
   for(const u of from)old.set(u.id,u);
   for(const u of to){
     const a=old.get(u.id);
     if(a&&(u.x!==a.x||u.y!==a.y)&&Math.abs(u.x-a.x)+Math.abs(u.y-a.y)<90)
       tracks.push([u,a.x,a.y,u.x-a.x,u.y-a.y]);
   }
 }
}
let sync32={};
function receive(m){
 if(m.state&&m.thin32){
   if(m.thin32===2)sync32={};
   for(const key of ['items','pocket','effectsUntil','caches','market','counter','vote','rewards','strikes','sky','throne']){
     if(Object.hasOwn(m.state,key))sync32[key]=m.state[key];
     else if(Object.hasOwn(sync32,key))m.state[key]=sync32[key];
   }
 }
 if(m.ticket){
   seat={code:m.code,ticket:m.ticket,name:account?.name||'',until:0};storeSeat();
 }
 if(m.resumed){resetMovement();motionRows=null;latestWorld=sequence=0;}
 if(m.packed?.frame){
   if(m.packed.relative&&motionRows){
     for(const key of ['enemies','friends','shots','bolts','effects']){
       const prior=Array.from(motionRows[key].values()).filter(Array.isArray);
       for(const [i,row] of m.packed[key].entries()){
         if(!Array.isArray(row)||row[0]!==0)continue;
         const base=prior[i+row[1]];
         if(!base){transmit('resync');motionRows=null;return;}
         const patch=[-base[0],row[2]];
         let k=3;
         for(let j=1;j<base.length;j++)if(row[2]&(1<<j)){
           const v=row[k++];patch.push(Array.isArray(v)?v[0]:base[j]+v);
         }
         m.packed[key][i]=patch;
       }
     }
   }
   const decoded=decodeMotion(m.packed,motionRows);
   if(!decoded){if(motionRows)transmit('resync');motionRows=null;return;}
   motionRows=decoded;
 }
 if(m.packed)unpackFrame(m);
 if(m.bye)return failure(m.bye);
 if(m.self){host=m.host;$('identity').textContent=m.self+(host?' · 방장':' · 대원');}
 if(m.room){
   $('roomStatus').textContent=(m.endless?'∞ 무한 방어 · ':'')+(m.beginner?'김준혁용 모드 · ':m.ultra?'울트라 슈퍼 하드 · ':m.superHard?'슈퍼 하드 · ':'일반 작전 · ')+(host?'두 명부터 시작할 수 있습니다.':'방장이 시작하면 전투에 참여합니다.');
   $('waiting').hidden=false;$('number').textContent=m.room;$('roster').textContent=m.names.join('\n');
   $('launch').hidden=!host;$('launch').disabled=m.names.length<2;
 }
 if(m.line){
   const log=$('log');log.textContent=(log.textContent+'\n'+m.line).trim().split('\n').slice(-30).join('\n');
   log.scrollTop=log.scrollHeight;whisper(m.line);
 }
 if(m.assembly&&m.assembly===chamber?.id&&!chamber.pet)moduleDone(m.id,m.msg);
 if(m.msg)notify(m.msg);
 if(m.trade){$('receipt').textContent=m.trade;notify(m.trade);if(m.purchased)$('market').close();}
 if(m.select){ui.selected=new Set([m.select]);panel('selection');}
 if(!m.state)return;
 if(recovering){
   stopRetry();seat.until=0;storeSeat();$('returnGame').hidden=true;
 }
 if(!online){
   online=true;$('room').close();begin(m.state);$('radio').hidden=false;
   notify('협동 시작 · Enter 팀 채팅 · 내 위치로 신호 보내기');
 }else{
   if(m.state.land){battle.map=m.state.land;terrain=terrainArt(battle.map,battle.state.rules.region);}
   Object.assign(battle.state,m.state);
   if(m.state.land||m.state.buildings||m.state.bases){
     // Health and turret rotation change frequently. Keep the static vision
     // layer when the set of occupied building tiles did not change.
     const cached=battle.staticSight;
     const changed=m.state.land||!m.packed?.frame||m.packed.reset||m.packed.removed?.length||
       m.packed.buildings.some(([id,type,x,y])=>battle.byCell.get(index(x>>5,y>>5))?.id!==id);
     battle.grid();
     if(!changed)battle.staticSight=cached;
   }
   battle.reveal();
 }
 paused=!!m.state.suspended;
 reconcile(m);
 updateRevive();
 battle.shots=m.shots;battle.effects=m.effects;
 if(m.state.status!=='playing'){
   countErrands(battle.state);rememberRun(battle.state);closeForge();$('comms').close();
   $('menu').click();
   const win=m.state.status==='won',bonus=reward32(battle.state,profile);
   const nextRank=win?progressWin(battle.state.rules):1+(battle.state.rules.beginner?profile.easyClears||0:profile.clears);
   showBreach(battle.state);
   profile.cores+=bonus;persist();afterAction(battle.state,bonus);
   $('headline').textContent=m.state.status==='won'?'협동 승리':'협동 종료';
   $('intro').textContent=m.state.wave+'차 공세 · 팀 처치 '+m.state.kills+' · '+Math.floor(m.state.time)+'초 · 코어 +'+bonus+' · 다음 변이 '+(profile.clears+1);
 }
}
async function joinRoom(code){
 if(socket||$('setup').hidden)return;
 if(seat){if(!confirm('새 방에 들어가면 기존 작전 복귀를 포기합니다. 계속할까요?'))return;forgetSeat();}
 $('setup').hidden=true;$('roomStatus').textContent='서버에 연결 중… 첫 접속은 1분 정도 걸릴 수 있습니다.';
 const attempt={close(){}};socket=attempt;
 try{
   await api('wake').catch(()=>api('rank'));if(socket!==attempt)return;
   const ws=socket=new WebSocket(API_ORIGIN.replace(/^http/,'ws')+'/coop');
   ws.onopen=()=>{if(socket===ws)transmit('join',{relative:true,thin32:true,endless:$('loop31').checked,iceOpen:!!profile.iceOpen,hasDrifter:profile.owned.includes('drifter'),canResume:true,beginner:easyMode,easyClears:pickLevel(true),abyss:profile.owned.includes('pioneer'),compact:1,stream:2,ultra:$('ultra').checked,superHard:$('superHard').checked,...outfit(profile),pet:profile.pet,winter:profile.winterOwned?.includes(profile.winter)?profile.winter:null,code,clears:pickLevel(false),role:$('role').value,token:account?.expired?undefined:account?.session});};
   ws.onmessage=e=>{if(socket===ws)receive(JSON.parse(e.data));};
   ws.onclose=e=>lostConnection(ws,e);
   setTimeout(()=>{if(ws===socket&&$('waiting').hidden&&!online)failure('연결 시간 초과 · 다시 시도하세요.');},20000);
 }catch{if(socket===attempt)failure('서버에 연결할 수 없습니다. 다시 시도하세요.');}
}
for(const [key,[name]] of Object.entries(classes))$('role').add(new Option(name,key));
$('role').onchange=()=>$('ability').textContent=classes[$('role').value][2]+' · '+(aidRoles[$('role').value]||'기본 구조');
$('coop').onclick=()=>{
 $('identity').textContent=account?.name||'손님으로 참가 · 로그인 없이 플레이 가능';
 $('role').querySelector('option[value=drifter]').disabled=!profile.owned.includes('drifter');
 $('role').querySelector('option[value=pioneer]').disabled=!profile.owned.includes('pioneer');
 $('role').value=profile.role;$('role').onchange();
 $('log').textContent=$('roomStatus').textContent=$('code').value='';
 $('identity').textContent+=$('loop31').checked?' · 방 생성 시 무한 방어':' · 방 생성 시 일반 작전';
 $('setup').hidden=false;$('waiting').hidden=true;$('room').showModal();
};
$('exitRoom').onclick=leaveRoom;
$('room').oncancel=leaveRoom;
$('createRoom').onclick=()=>joinRoom('');
$('joinRoom').onsubmit=e=>{e.preventDefault();joinRoom($('code').value);};
$('launch').onclick=()=>transmit('start');
$('ping').onclick=()=>transmit('ping');
function updateRevive(){
 const s=battle.state,button=$('revive');
 button.hidden=!online||s.hero.hp>0||!s.reviveCost||s.status!=='playing';
 if(button.hidden)return;
 button.disabled=s.ore<s.reviveCost;
 button.dataset.cost=s.reviveCost;
 button.textContent='본진 부활 · 공동 광물 '+s.reviveCost.toLocaleString('en-US')+(button.disabled?' 필요':' 사용');
}
$('revive').onclick=()=>{
 if(!online)return;
 keys.clear();
 transmit('revive',{cost:Number($('revive').dataset.cost)});
 $('revive').disabled=true;
};
$('talk').onclick=()=>{keys.clear();crewUI();$('comms').showModal();$('line').focus();};
$('mute').onclick=()=>$('comms').close();
$('radioForm').onsubmit=e=>{e.preventDefault();transmit('chat',{body:$('line').value});$('line').value='';};
// Use local send times and the count of authoritative simulation steps spent
// on the last acknowledged input. No clock sync or client-supplied positions.
let lastKeys='',lastSent=-Infinity,sequence=0,historyKeys=[],ack=null;
let correction=null,lastDraw=null,latestWorld=0;
function resetMovement(){
 historyKeys=[];lastKeys='';lastSent=-Infinity;
 correction=lastDraw=ack=null;tracks=[];
}
function readControl(){
 return !paused&&!battle.state.portal&&!$('contract').open&&!$('gateDialog').open&&!forge.open&&!guide.open&&!$('comms').open&&!$('market').open&&!$('settings').open&&!document.hidden&&battle.state.hero.hp>0;
}
let keyFlush;
function sendControls(now=performance.now()){
 if(!online||!active)return;
 const held=readControl()?['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'].filter(k=>keys.has(k)):[];
 if(trigger33&&readControl())held.push(trigger33.code);
 const signature=held.join(',');
 if(signature===lastKeys&&now-lastSent<(signature?340:470))return;
 if(now-lastSent<16){
   keyFlush??=setTimeout(()=>{keyFlush=null;sendControls();},16);
   return;
 }
 const x=+held.includes('d')-held.includes('a'),y=+held.includes('s')-held.includes('w');
 const n=Math.hypot(x,y)||1;
 const input={seq:++sequence,at:now,x:x/n,y:y/n,ax:+held.includes('arrowright')-held.includes('arrowleft'),ay:+held.includes('arrowdown')-held.includes('arrowup')};
 historyKeys.push(input);
 if(historyKeys.length>64)historyKeys.shift();
 transmit('keys',{keys:held,seq:sequence,frame:latestWorld});
 lastKeys=signature;lastSent=now;
}
function predicted(hero,now){
 if(battle.state.portal||!ack||!historyKeys.length||hero.hp<=0||paused||document.hidden||now-receivedAt>450)return hero;
 const actor={...hero},last=historyKeys.at(-1);
 const speed=battle.stats().speed;
 for(let i=0;i<historyKeys.length;i++){
   const u=historyKeys[i];
   if(u.seq<ack[0]||(!u.x&&!u.y))continue;
   const from=u.at+(u.seq===ack[0]?ack[1]*1000/30:0);
   let ms=Math.min(now,historyKeys[i+1]?.at??now)-Math.max(from,now-350);
   while(ms>0){
     const dt=Math.min(ms,1000/30),step=dt*speed/1000;
     battle.move(actor,u.x*step,u.y*step,true);ms-=dt;
   }
 }
 actor.moving=!!(last.x||last.y);
 if(last.ax||last.ay){
   actor.aim=Math.atan2(last.ay,last.ax);
   actor.heading=actor.aim;
 }
 return actor;
}
function reconcile(m){
 const now=performance.now(),s=battle.state;
 if(!m.input||s.suspended||s.hero.hp<=0||!active||document.hidden){
   resetMovement();return;
 }
 ack=m.input;
 while(historyKeys.length&&historyKeys[0].seq<ack[0])historyKeys.shift();
 correction=null;
 if(!lastDraw||now-lastDraw.at>100)return;
 const input=historyKeys.at(-1);
 if(!input)return;
 const target=predicted(s.hero,now);
 const dx=lastDraw.x-target.x,dy=lastDraw.y-target.y;
 const gap=Math.hypot(dx,dy);
 if(gap>24||gap<.7)return;
 // While braking, ignore intermediate positions until the server has
 // processed the release. Never extend a held direction past key-up.
 if(!input.x&&!input.y){
   if(ack[0]<input.seq)correction={dx,dy,hold:true};
   return;
 }
 const d=(now-lastDraw.at)*battle.stats().speed/1000;
 correction={dx:dx+d*input.x,dy:dy+d*input.y,at:now};
}
function localHero(hero,now){
 // During a network stall, hold the last drawn position rather than replaying
 // an old server location or letting input move through an unseen obstacle.
 if(ack&&lastDraw&&hero.hp>0&&!paused&&!document.hidden&&now-receivedAt>350)
   return {...hero,x:lastDraw.x,y:lastDraw.y,moving:false};
 const h=predicted(hero,now);
 if(h!==hero&&correction){
   const k=correction.hold?1:Math.max(0,1-(now-correction.at)/70);
   const x=h.x+correction.dx*k,y=h.y+correction.dy*k;
   if(k&&battle.fits(x,y,true)){h.x=x;h.y=y;}
   if(!k)correction=null;
 }
 lastDraw={at:now,x:h.x,y:h.y};
 return h;
}
setInterval(()=>sendControls(),50);
window.addEventListener('keyup',()=>sendControls());
window.addEventListener('keydown',event=>{if(!event.repeat)sendControls();});
function releaseControls(){
 if(!online)return;
 keys.clear();resetMovement();sendControls();
}
window.addEventListener('blur',releaseControls);
document.addEventListener('visibilitychange',releaseControls);
tentArt($('tent').getContext('2d'),0,0);
$('trader').onclick=()=>{
 if(!active||!battle.trading())return;
 keys.clear();cancelTouch();$('receipt').textContent='물품당 한 번 구매 · 정비가 끝나면 출발합니다.';
 $('market').showModal();renderMarket();
};
$('closeMarket').onclick=()=>$('market').close();
$('shelves').onclick=event=>{
 const btn=event.target.closest('button');
 if(!btn||btn.disabled)return;
 const wave=Number(btn.dataset.wave),slot=Number(btn.dataset.slot);
 if(online){transmit('buy',{wave,slot});return;}
 $('receipt').textContent=battle.purchase(wave,slot);
 if(battle.state.market?.offers[slot]?.sold)$('market').close();
 save();update();
};
function companions(){
 const deck=$('pets');deck.replaceChildren();
 const owned=profile.pets||[];
 $('petQty').textContent=owned.length+' / 23 · '+(flock[profile.pet]?.name||'동행 없음');
 $('tenPets').disabled=profile.cores<3000;
 $('petRoll').disabled=profile.cores<300;
 for(const p of flock){
   const el=document.createElement('button'),icon=document.createElement('canvas');
   icon.width=36;icon.height=34;pixelPet(icon.getContext('2d'),p.id,18,18,0);
   el.append(icon,'★'.repeat(p.stars)+' '+p.name,document.createElement('br'),p.skill);
   el.disabled=!owned.includes(p.id);
   el.setAttribute('aria-pressed',String(profile.pet===p.id));
   el.onclick=()=>{if(profile.strong)delete profile.strong.pet;profile.pet=profile.pet===p.id?null:p.id;persist();companions()};
   deck.append(el);
 }
}
// Single-use extraction chamber. Only the end-stop commits the transaction.
const forge=$('forge'),lever=$('lever'),railTrack=$('railTrack');
let chamber=null,assemblyNo=0;
function hatchFrame(now){
 const c=chamber;if(!c||!forge.open)return;
 const g=$('hatch').getContext('2d'),t=now/1000;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const stars=c.result?.pet?.stars||0;
 const wait=stars===3?1.15:stars===2?.55:0;
 const age=c.result?(reduced?3:(now-c.start)/1000-wait):0;
 const open=Math.min(1,Math.max(0,(age-.32)*3));
 const color=c.result&&age>.3?c.result.color:'#62efd9';
 const rect=(x,y,w,h,a)=>{g.fillStyle=a;g.fillRect(Math.round(x),Math.round(y),w,h)};
 g.clearRect(0,0,160,88);
 for(let i=0;i<17;i++){
   const y=reduced?i*5:(90+i*13-t*(8+i%6))%88;
   rect((i*41)%159,(y+88)%88,1,2,'#38536a');
 }
 function ring(r,n,dir){
   for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n+(reduced?0:dir*t*.45);
    rect(79+r*Math.cos(a),41+r*Math.sin(a),2,i%3?1:3,i%3?'#457384':color);
   }
 }
 ring(38,36,1);ring(33,16,-1);
 for(let i=0;i<3;i++){
   rect(37+i*5,78-i*3,86-i*10,3,['#101521','#355273','#8096a5'][i]);
   rect(52+i*21,76,13,2,color);
 }
 const bounce=reduced?0:Math.sin(t*3)*1.5;
 for(const side of [-1,1]){
   g.save();g.translate(80,Math.round(42+bounce));g.scale(side,1);
   g.translate(Math.round(open*38),0);
   rect(0,-19,22,38,'#080e1d');rect(0,-23,17,46,'#080e1d');
   rect(1,-21,14,42,'#4b617a');rect(2,-17,18,34,'#23384d');
   rect(2,-20,12,3,'#d2ddec');rect(14,-17,4,4,'#8aa6b7');
   rect(1,-16,3,32,color);rect(6,-12,12,24,'#112438');
   for(let k=0;k<5;k++)rect(8,-9+k*4,8,2,k>=4-c.pull*5?color:'#41576c');
   rect(4,15,11,3,'#63788b');rect(0,-6,7,12,'#162033');
   rect(0,-3,4,6,'#ffe0a2');g.restore();
 }
 if(wait&&!reduced){
   if(age<.32){
     const k=1-(.32-age)/(.32+wait);
     for(let i=0;i<stars*10;i++){
       const a=i*2.4+t*1.9,r=50*(1-k)+4;
       rect(80+Math.cos(a)*r,42+Math.sin(a)*r,2,2,c.result.color);
     }
   }else if(!c.pulsed){
     c.pulsed=true;
     navigator.vibrate?.(stars===3?[80,55,100,55,170]:[45,35,75]);
   }
   if(stars===3&&open>0&&age<1.42){
     g.globalAlpha=Math.max(0,1-(age-.32)/1.1);
     for(let j=0;j<15;j++){
       const a=j*2.4+t*.35;g.save();g.translate(80,42);g.rotate(a);rect(8,-1,69,2,'#ffcf59');g.restore();
     }
     g.globalAlpha=1;
   }
 }
 if(open>0){
   if(!reduced&&age<1.65){
     const energy=c.result.level;
     for(let j=0;j<=energy;j++){
       const radius=(age-.32-j*.09)*70;
       if(radius<0||radius>68)continue;
       g.globalAlpha=(1-radius/68)*.85;
       ring(radius,54+j*12,j+1);
     }
     const z=age-.32;
     g.globalAlpha=Math.max(0,1-z*.8);
     for(let i=0;i<26+18*c.result.level;i++){
       const a=i*2.4,r=z*(33+i%49);
       rect(80+Math.cos(a)*r,42+Math.sin(a)*r+10*z*z,1+i%3,2,i%2?color:'#fff7d3');
     }
     g.globalAlpha=Math.max(0,1-z*3);
     rect(0,0,160,88,color);g.globalAlpha=1;
   }
   if(c.result.pet?.kit)drawKit(g,c.result.pet,80,42+bounce);else if(c.result.pet)pixelPet(g,c.result.pet.id,80,42+bounce,reduced?0:t);
   else $('chip').hidden=false;
   if(!c.shown&&open>.55){
     c.shown=true;
     if(c.lot)for(const v of c.lot){
       const card=document.createElement('div'),pic=document.createElement('canvas');
       pic.width=36;pic.height=34;if(v.pet.kit)drawKit(pic.getContext('2d'),v.pet,18,18);else pixelPet(pic.getContext('2d'),v.pet.id,18,18,0);
       card.append(pic,'★'.repeat(v.pet.stars),document.createElement('br'),v.pet.name,document.createElement('br'),v.duplicate?'+100':'신규');
       $('batch').append(card);
     }
     $('seal').textContent=c.result.name;
     $('reveal').textContent=c.result.desc;
     forge.style.setProperty('--shine',color);
     $('dismissForge').textContent='확인';
   }
 }
 if(!reduced||!c.id)c.raf=requestAnimationFrame(hatchFrame);
}
function setPull(n){
 chamber.pull=Math.min(1,Math.max(0,n));
 railTrack.style.setProperty('--pull',(100*chamber.pull)+'%');
 lever.style.left=chamber.pull*(railTrack.clientWidth-lever.offsetWidth)+'px';
}
function closeForge(){
 if(!chamber||winterBusy)return;
 cancelAnimationFrame(chamber.raf);
 chamber=null;forge.close();
}
function openForge(pet,count=1,kit=false){
 if(chamber)return;
 chamber={pet,count,kit,pull:0};$('batch').replaceChildren();
 keys.clear();
 forge.style.setProperty('--shine','#62efd9');
 $('chip').hidden=true;
 $('seal').textContent=pet?(count===10?'동료 10회 영입 · 3,000 코어':'동료 영입  ·  300 코어'):(online?'팀 공용 ':'')+'모듈 조립  ·  10,000 광물';
 if(kit)$('seal').textContent='성야의 장비 · '+count+'회 · '+(count*300)+' 코어';
 $('reveal').textContent='손잡이를 오른쪽 끝까지 밀거나 Enter'+(!pet&&online?' · 협동 전투는 계속됩니다':'');
 $('dismissForge').textContent='취소';
 railTrack.hidden=false;lever.disabled=false;
 forge.showModal();setPull(0);lever.focus();hatchFrame(performance.now());
}
function revealReward(result){
 if(!chamber)return;
 const c=chamber;c.start=performance.now();c.result=result;
 $('dismissForge').textContent='닫기';
 if(!result){$('seal').textContent='조립 중단';return;}
 if(!result.pet)$('chip').innerHTML=glyph(result.id);
 cancelAnimationFrame(c.raf);hatchFrame(c.start);
}
function moduleDone(id,msg){
 if(!id){$('reveal').textContent=msg;return revealReward(null);}
 const m=allGear[id],level='DCBAS'.indexOf(m.tier);
 revealReward({id,level,color:['#b5d4e3','#70efad','#a78cff','#ffca52'][level],name:m.tier+'  ·  '+m.name,desc:m.desc});
}
function unlockHatch(){
 const c=chamber;if(!c||c.id)return;
 c.id=++assemblyNo;lever.disabled=true;railTrack.hidden=true;
 $('dismissForge').textContent='닫기';$('reveal').textContent='개방 중…';
 if(c.kit){
   $('dismissForge').disabled=true;
   winterRun(c.count===1?'one':'ten').then(result=>{
     if(!result||chamber!==c){closeForge();return;}
     const lot=result.lot,{pet,duplicate}=lot.reduce((a,b)=>a.pet.stars>=b.pet.stars?a:b);
     if(c.count===10)c.lot=lot;
     const name=c.lot?'성야의 장비 10개':'★'.repeat(pet.stars)+' '+pet.name+(duplicate?' · +100코어':' · 신규');
     revealReward({pet,name,level:pet.stars,color:['','#72e7d6','#b799ff','#ffca52'][pet.stars],desc:c.lot?'중복 반환 '+lot.filter(v=>v.duplicate).length*100+' 코어':pet.skill});
   }).finally(()=>{$('dismissForge').disabled=false});
 }else if(c.pet){
   if(profile.cores<300*c.count)return closeForge();
   const before=profile.cores;
   const lot=Array.from({length:c.count},()=>recruit(profile));
   recordSpend(profile,'동료 영입 ×'+c.count,before-profile.cores,winterNow());
   const result=lot.reduce((a,v)=>a.pet.stars>=v.pet.stars?a:v);
   if(c.count>1)c.lot=lot;
   const {pet,duplicate}=result;
   persist();camp();
   const name=c.lot?'동료 10회 영입 완료':'★'.repeat(pet.stars)+' '+pet.name+(duplicate?' · 중복 +100코어':' · 새 동료');
   $('petResult').textContent=c.lot?'10명 영입 · 중복 반환 '+lot.filter(v=>v.duplicate).length*100+' 코어':name;
   revealReward({pet,name,level:pet.stars,color:['','#72e7d6','#b799ff','#ffca52'][pet.stars],desc:c.lot?$('petResult').textContent:pet.skill});
 }else if(online){
   $('reveal').textContent='팀 자원 확인 중…';
   transmit('module',{assembly:c.id});
 }else{
   const list=battle.state.rewards,n=list.length,msg=battle.fabricate();
   moduleDone(list.length>n?list.at(-1).id:null,msg);save();update();
 }
}
lever.onpointerdown=e=>{
 if(!chamber||chamber.pointer!=null||e.button!==0)return;
 chamber.pointer=e.pointerId;chamber.x=e.clientX;lever.setPointerCapture(e.pointerId);
};
lever.onpointermove=e=>{
 if(chamber?.pointer!==e.pointerId||chamber.id)return;
 setPull((e.clientX-chamber.x)/(railTrack.clientWidth-lever.offsetWidth));
 if(chamber.pull>=.96)unlockHatch();
};
lever.onlostpointercapture=e=>{
 if(chamber?.pointer===e.pointerId&&!chamber.id){chamber.pointer=null;setPull(0);}
};
lever.onclick=e=>{if(e.detail===0)unlockHatch();};
forge.oncancel=e=>{e.preventDefault();closeForge();};
$('dismissForge').onclick=closeForge;
$('tenPets').onclick=()=>openForge(true,10);
$('petRoll').onclick=()=>openForge(true);
$('fab').onclick=()=>{if(active&&battle.state.ore>=10000)openForge(false);};
function graph(s,view){
 const units=[s.hero,...s.others||[]].sort((a,b)=>(b.dealt||0)-(a.dealt||0));
 view.replaceChildren();
 for(const u of units){
   const row=document.createElement('div'),amount=Math.floor(u.dealt||0);
   row.textContent=(u.tag||'개척자')+'　'+amount.toLocaleString()+(s.rules.coop?' · 구조 '+(u.rescues||0)+' · 광물 '+Math.floor(u.oreUsed||0):'');
   row.style.setProperty('--pct',100*amount/Math.max(1,units[0].dealt||0)+'%');
   row.className='damageBar'+(u===s.hero?' mine':'');view.append(row);
 }
}
function afterAction(s,bonus){
 const win=s.status==='won';
 const ice=s.rules.region==='ice'&&!s.rules.superHard&&!s.rules.ultra;
 $('epilogue').textContent=!win?'':ice&&s.darkCleared?'얼어붙은 기억\n겨울바람에 문득 퍼센트커피의 향이 났다. 작년 겨울에도 이 자리에서 그 커피를 마셨다. 재작년에도. 그 전해에도.\n매년 같은 고아원에서 길을 잃고, 같은 밤을 버티고, 같은 목소리를 따라 돌아왔다는 걸 이번에야 깨달았다.\n준혁은 눈 위에 “내년에는 잊지 말자”라고 쓰고 퍼센트커피를 마시러 걸어갔다.':ice?'새벽의 귀환\n김준혁은 한국의 겨울을 홀로 이겨내고 마침내 집으로 돌아갔다. 문이 열리자 코코와 레오가 먼저 달려 나왔다.\n“그래, 나 왔어.”\n준혁은 따뜻한 퍼센트커피를 한 모금씩 마셨다. 두 녀석의 온기가 무릎에 번질 즈음, 그대로 잠이 들었다.':creditsAllowed(s)?'진엔딩  ·  왕의 귀환\n구산고 교문 앞에 이승준과 김강겸이 서 있었다. 김민혁이 종을 세 번 울리자 모두가 길을 열었다. 김준혁은 교단에 올라 고아의 왕으로 군림했다.':s.rules.beginner?'배드 엔딩  ·  빈집\n김준혁이 돌아온 집에는 아무도 없었다. 그날 밤, 그는 고아원 현관에 불을 켰다. 길을 잃은 아이들이 돌아올 곳을 지키며 훗날 원장이 되었다.':s.darkCleared?'다크룸  ·  마지막 불빛\n열 번째 균열이 무너졌다. 김준혁은 새벽빛 너머로 구산고의 종소리를 들었다. 왕의 문은 노말 변이 4단계부터 열린다.':'노말 엔딩  ·  딱 하나만 더\n집에 돌아온 김준혁은 릴스를 켰다. “딱 하나만 더.” 그렇게 세월을 다 보내고 아흔 살에 솔로로 생을 마감했다.';
 if(win&&s.rules.region==='ice')$('epilogue').textContent+='\n빙하 길잡이 · 빙하 전용 모듈 6종 해금';
 $('endReel').hidden=!win;
 const sigil=$('sigil');sigil.replaceChildren();
 const badge=document.createElement('canvas');badge.width=76;badge.height=44;
 const c=badge.getContext('2d');
 for(let y=0;y<6;y++)for(let x=0;x<7;x++){
   if(!['0110110','1111111','1111111','0111110','0011100','0001000'][y][x].includes('1'))continue;
   if(!win&&x===3-(y%2))continue;
   c.fillStyle=win?(y<3?'#ffe490':'#e99b3a'):(y<3?'#ff816e':'#bf3c53');
   c.fillRect(19+x*5+(win?0:x<3?-3:3),6+y*5,5,5);
 }
 sigil.append(badge);
 if(win)victoryShow(s);
 if(!win)for(let i=0;i<18;i++){
   const shard=document.createElement('i'),a=i*2.4;
   sigil.append(shard);
   shard.animate([{opacity:1,transform:'translate(0,0)'},{opacity:0,transform:'translate('+Math.cos(a)*94+'px,'+(Math.sin(a)*60+12)+'px)'}],{duration:720+i*17,fill:'forwards'});
 }
 $('outcome').textContent=win?(s.darkCleared?'밤의 끝 · 심연 정복':s.darkLost?'작전 승리 · 다크룸 후퇴':'작전 승리'):s.buildings.some(t=>t.type==='core'&&t.hp>0)?s.rules.coop?'전원 전사':'개척자 전사':'본진 함락';
 $('report').classList.toggle('victory',win);
 $('summaryRun').textContent=s.wave+'차 공세　'+(s.dark!=null?'다크룸 '+s.dark+'/10　':'')+Math.floor(s.time/60)+'분 '+Math.floor(s.time%60)+'초　'+s.kills+' 처치　+'+bonus+' 코어';
 if(hardReward(s))$('summaryRun').textContent+=s.rules.ultra?' (울트라 슈퍼 하드 +20,000 포함)':' (슈퍼 하드 +10,000 포함)';
 graph(s,$('finalGraph'));
 if(s.rules.coop){
   const top=[s.hero,...s.others].sort((a,b)=>(b.dealt||0)-(a.dealt||0))[0];
   $('summaryRun').textContent+=' · 피해 MVP '+top.tag;
 }
 $('report').showModal();
}
$('reportClose').onclick=()=>$('report').close();
$('damageToggle').onclick=()=>{$('liveGraph').hidden=!$('liveGraph').hidden;graph(battle.state,$('liveGraph'))};
let teamTimer;
function whisper(line){
 $('teamToast').textContent=line;clearTimeout(teamTimer);
 teamTimer=setTimeout(()=>$('teamToast').textContent='',4500);
}
const statsPanel=$('stats');
let grab;
function moveStats(x,y){
 const map=statsPanel.parentElement;
 statsPanel.style.left=Math.min(Math.max(0,x),Math.max(0,map.clientWidth-statsPanel.offsetWidth))+'px';
 statsPanel.style.top=Math.min(Math.max(0,y),Math.max(0,map.clientHeight-statsPanel.offsetHeight))+'px';
 statsPanel.style.bottom='auto';
}
statsPanel.onpointerdown=e=>{
 const r=statsPanel.getBoundingClientRect();grab=[e.clientX-r.x,e.clientY-r.y];statsPanel.setPointerCapture(e.pointerId);
};
statsPanel.onpointermove=e=>{
 if(!grab)return;
 const r=statsPanel.parentElement.getBoundingClientRect();moveStats(e.clientX-r.x-grab[0],e.clientY-r.y-grab[1]);
};
statsPanel.onlostpointercapture=()=>grab=null;
window.addEventListener('resize',()=>{if(active&&statsPanel.style.left)moveStats(statsPanel.offsetLeft,statsPanel.offsetTop)});
function flashHit(s){
 const h=s.hero;
 if(h.scare!=null&&h.scare!==battle.seenScare){
   battle.seenScare=h.scare;
   if(s.time-h.scare<.4&&$('scareSwitch').checked)foxRush();
 }
 if(h.hitAt!=null&&h.hitAt!==battle.lastHit){
   battle.lastHit=h.hitAt;
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
     field.animate([{transform:'translate(2px,-2px)'},{transform:'translate(-3px,1px)'},{transform:'translate(1px,1px)'},{transform:'none'}],{duration:145});
 }
}

// The server rechecks privileges on every management request.
{
 const panel=$('moderation'),notice=$('adminNotice'),commands=$('adminCommands');
 let rows=[],selected='',busy=false;
 function drawList(){
   $('people').replaceChildren();
   const filter=$('personSearch').value.trim().toLowerCase();
   for(const row of rows){
     if(!row.name.toLowerCase().includes(filter))continue;
     const el=document.createElement('button'),label=document.createElement('strong');
     label.textContent=row.name;markVisit(label,row.name);
     el.append(label,row.cores.toLocaleString()+' 코어',row.blocked?'정지':row.playing?'협동 접속':'');
     el.setAttribute('aria-pressed',String(selected===row.name));
     el.disabled=busy;
     el.onclick=()=>{selected=row.name;$('giftAmount').value='';notice.textContent='';drawList();};
     $('people').append(el);
   }
   const who=rows.find(x=>x.name===selected);
   commands.disabled=!who||busy;
   $('chosen').textContent=who?who.name+' · '+who.cores.toLocaleString()+' 코어':'계정을 선택하세요';
   commands.querySelector('[data-op=grant]').textContent=$('giftAmount').valueAsNumber<0?'코어 회수':'코어 지급';
   $('blockUser').textContent=who?.blocked?'정지 해제':'이용 정지';
   $('blockUser').dataset.op=who?.blocked?'unban':'ban';
   $('refreshPeople').disabled=busy;
 }
 async function refreshPeople(action,description){
   if(busy)return;
   const owner=account,target=selected,amount=$('giftAmount').valueAsNumber;
   if(action){
     if(action==='grant'&&(!Number.isSafeInteger(amount)||amount===0)){notice.textContent='0이 아닌 정수를 입력하세요.';return;}
     if(!confirm(target+' 계정에 '+(action==='grant'?Math.abs(amount).toLocaleString()+(amount<0?' 코어 회수':' 코어 지급'):description)+' 작업을 진행할까요?'))return;
   }
   busy=true;drawList();notice.textContent='서버 확인 중…';
   let done=false;
   try{
     if(action){
       await api('manage',{action,target,amount,request:crypto.randomUUID()});
       done=true;$('giftAmount').value='';
     }
     if(owner!==account)return;
     const result=await api('manage',{action:'list'});
     if(owner!==account||!panel.open)return;
     rows=result;
     notice.textContent=action?target+' · '+description+' 완료':'등록 계정 '+rows.length+'개';
   }catch(e){notice.textContent=(done?'적용 완료 · 목록 갱신 실패':e.message)+' · 다시 처리하기 전에 새로고침하세요.';}
   finally{busy=false;drawList();}
 }
 $('manage').onclick=()=>{selected='';rows=[];$('personSearch').value=$('giftAmount').value='';panel.showModal();refreshPeople();};
 $('exitAdmin').onclick=()=>panel.close();
 panel.onclose=()=>{rows=[];selected='';drawList();};
 $('refreshPeople').onclick=()=>refreshPeople();
 $('personSearch').oninput=drawList;
 $('signAmount').onclick=()=>{
   const num=$('giftAmount').valueAsNumber;
   if(Number.isSafeInteger(num))$('giftAmount').value=-num;
   $('giftAmount').oninput();$('giftAmount').focus();
 };
 $('giftAmount').oninput=()=>commands.querySelector('[data-op=grant]').textContent=$('giftAmount').valueAsNumber<0?'코어 회수':'코어 지급';
 for(const button of commands.querySelectorAll('button'))button.onclick=()=>refreshPeople(button.dataset.op,button.textContent);
}

function expeditionUI(s){
 if(!active||s.status!=='playing'){
   $('gateDialog').close();$('contract').close();return;
 }
 if(s.portal){
   if(!$('gateDialog').open){
     closeForge();keys.clear();
     for(const id of ['contract','market','comms','settings','guide'])$(id).close();
     const required=!!(s.rules.ultra||s.rules.superHard),gate=$('gateDialog');
     gate.querySelector('small').textContent=required?(s.rules.ultra?'울트라 슈퍼 하드':'슈퍼 하드')+'　/　최종 관문':'본편 승리　/　숨겨진 경로 발견';
     gate.querySelectorAll('p')[1].textContent=required?'10차까지 방어하면 +'+(s.rules.ultra?'20,000':'10,000')+' 코어. 여기서 패배하면 작전 실패입니다.':(s.rules.beginner?'김준혁용 · 진엔딩 없이 일반 결말로 진행합니다. ':'')+'실패해도 본편 승리는 유지됩니다.';
     if(s.throne?.troops!=null)gate.querySelectorAll('p')[1].textContent+=' 마법진 진입 전 기지와 병력 '+s.throne.troops+'기가 복원됩니다.';
     $('homeward').hidden=required;
     $('gateWait').textContent=required?'방장이 균열 진입을 준비하고 있습니다':'방장이 진입 여부를 결정합니다';
     $('gateButtons').hidden=online&&!host;$('gateWait').hidden=!online||host;
     $('gateDialog').showModal();if(!online)save();
   }
   return;
 }
 $('gateDialog').close();
 const focus=s.hero.pendingFocus,id=focus||s.hero.curse,entry=focus?modules[id]:curses[id],screen=$('contract');
 if(!entry||s.hero.hp<=0||(s.dark==null&&s.wave>=15&&s.wave<=18&&s.unresolved.length)){screen.close();delete screen.dataset.id;return;}
 if(screen.open||document.querySelector('dialog[open]'))return;
 keys.clear();screen.dataset.id=id;
 screen.querySelector('small').textContent=focus?'특수 무장　/　장착하시겠습니까?':'금지된 모듈　/　이번 작전 한정';
 $('takeCurse').textContent=focus?'교체 장착':'저주 수락';
 $('curseName').innerHTML=glyph(id)+entry.tier+' · '+entry.name;
 const [benefit,...cost]=entry.desc.split(' · ');
 const desc=$('curseDesc');
 desc.replaceChildren();
 for(const [label,value] of [['효과',benefit],['대가',cost.join(' · ')]]){
   const line=document.createElement('span');
   line.textContent=label+'　'+value;desc.append(line);
 }
 if(focus)desc.textContent=entry.desc+' 기존 모듈이 모두 사라집니다. 이번 작전은 전용 모듈만 5웨이브마다 1개 지급됩니다. 지금 장착하면 '+Math.floor(s.wave/5)+'개 지급 · 거절 시 기존 모듈 유지.';
 if(online)desc.append('팀 전투는 계속됩니다.');
 screen.showModal();
}
function gateChoice(enter){
 if(!enter&&(battle.state.rules.ultra||battle.state.rules.superHard))return;
 if(online)return transmit('gate',{enter});
 battle.chooseGate(enter);$('gateDialog').close();
 if(enter){save();update();}else finish();
}
$('gateDialog').oncancel=e=>e.preventDefault();
$('enterGate').onclick=()=>gateChoice(true);
$('homeward').onclick=()=>gateChoice(false);
function chooseRelic(yes){
 const id=$('contract').dataset.id;
 if(online)transmit('curse',{id,yes});
 else{battle.decideCurse(id,yes);$('contract').close();save();update();}
}
$('contract').oncancel=e=>{e.preventDefault();chooseRelic(false);};
$('skipCurse').onclick=()=>chooseRelic(false);
$('takeCurse').onclick=()=>chooseRelic(true);
for(const id of ['superHard','ultra'])$(id).onchange=()=>{
 if($(id).checked)$(id==='ultra'?'superHard':'ultra').checked=false;
 modeUI();
};
function crewUI(){
 const s=battle.state;
 $('helpRole').textContent=(s.dark!=null?'구조 비용 ◆ 5,000 광물 · ':'')+(aidRoles[s.hero.role]||'기본 구조')+' · 거리 '+(s.hero.role==='tracker'?4:2)+'칸 · 재사용 '+(s.hero.role==='captain'?35:60)+'초';
 $('crewInfo').replaceChildren();$('recipient').replaceChildren();$('giftItem').replaceChildren();
 for(const h of [s.hero,...s.others]){
   const el=document.createElement('p');
   el.textContent=h.tag+' · '+(h.hp?'생존':'구조 요청')+' · 광물 / 목재 / 합금 사용 '+['ore','wood','metal'].map(k=>Math.floor(h[k+'Used']||0)).join(' / ');
   $('crewInfo').append(el);
   if(h!==s.hero&&h.hp>0)$('recipient').add(new Option(h.tag,h.id));
 }
 for(const [id,n] of Object.entries(s.items))if(n&&modules[id]&&!['heart','reviveKit'].includes(id))$('giftItem').add(new Option(modules[id].name+' ×'+n,id));
 $('passItem').disabled=!$('recipient').value||!$('giftItem').value||s.hero.hp<=0;
}
$('rescueAlly').onclick=()=>{transmit('rescue');$('comms').close();};
$('passItem').onclick=()=>{
 const id=$('giftItem').value,to=Number($('recipient').value);
 if(!id||!confirm(modules[id].name+' 1개를 전달할까요?'))return;
 transmit('give',{id,to});$('comms').close();
};
for(const el of document.querySelectorAll('[data-signal]'))el.onclick=()=>{
 markedPing=el.dataset.signal;$('comms').close();notify(markedPing+' 위치를 전장에서 선택하세요');
};

$('scareSwitch').checked=localStorage.getItem('goa-fox')!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
$('scareSwitch').onchange=()=>localStorage.setItem('goa-fox',$('scareSwitch').checked?'on':'off');
let foxFrame;
function foxRush(){
 const screen=$('scare'),g=screen.getContext('2d'),start=performance.now();
 cancelAnimationFrame(foxFrame);screen.hidden=false;
 const box=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 const iron='#161420',coal='#06060e',brass='#c47437',lit='#ffbb62',rust='#74352a';
 function charge(now){
   const t=(now-start)/1000;
   if(t>=1||!active){screen.hidden=true;return;}
   box('#070713',0,0,160,100);
   for(let i=0;i<10;i++){
     const d=((i/10+t*.85)%1)**2;
     g.strokeStyle=i%2?'#362130':'#142033';g.strokeRect(80-125*d,49-75*d,250*d,150*d);
   }
   const jump=Math.min(1,t*2.3),size=.18+1.32*jump**3;
   g.save();g.translate(80+Math.sin(t*36)*3,46+Math.sin(t*33)*4);
   g.scale(size,size);g.rotate(.12*Math.sin(17*t));
   const jaw=Math.round(15*Math.min(1,Math.max(0,(t-.28)*7)));
   box(coal,-16,-14,32,38+jaw);box(rust,-13,14+jaw,26,6);
   for(const k of [-1,1]){
     g.save();g.scale(k,1);
     for(let i=0;i<24;i++){
       const x=27-Math.floor(i*.7);
       box(iron,x,-41+i,i*.68+3,2);
       if(i>2)box(i<8?lit:brass,x+1,-41+i,i*.61,2);
       if(i>8)box(rust,x+3,-41+i,i*.37,2);
     }
     box(coal,0,-21,22,27);box(iron,17,-16,9,25);box('#4d353b',21,-10,6,14);
     for(let i=0;i<6;i++){
       box(rust,15+i,-10+i*3,13-i,4);box(brass,17+i,-10+i*3,12-i,1);
     }
     box(rust,0,-23,14,16);box(brass,2,-21,16,11);box(lit,4,-21,10,2);
     for(let i=0;i<5;i++){
       box(brass,i*3+3,-11-i,5,6);
       box(lit,i*3+3,-11-i,4,1);
       box(coal,3+i*3,-6-i,5,10);
     }
     box('#113443',6,-8,12,8);box('#19758b',8,-9,8,10);box('#42e7ff',9,-8,6,8);
     box('#faffff',10,-7,3,5);box('#98ecff77',2,-5,32,1);
     box('#5e443e',5,4,13,7);box('#cdb494',3,4,11,5);
     box('#f7d8a4',4,4,7,2);
     for(let i=0;i<4;i++){
       const x=2+i*3;
       box('#af9986',x,10,2,3+i);box('#ffeecf',x,11,1,3+i);
       box('#ffdfb1',x+1,12+jaw-i,2,3+i);
     }
     box(brass,1,16+jaw,10,2);box(iron,17,-16,3,3);box(lit,18,-16,1,1);
     g.restore();
   }
   box(coal,-5,2,10,5);box('#686171',-4,2,6,1);box(iron,-2,6,4,2);
   for(let i=0;i<18;i++)box(iron,Math.floor(i*.28+Math.sin(i)),i-23,2,2);
   g.restore();
   for(let y=0;y<100;y+=3)box('#01021233',0,y,160,1);
   screen.style.opacity=String(Math.min(1,(1-t)*5));foxFrame=requestAnimationFrame(charge);
 }
 foxFrame=requestAnimationFrame(charge);
}
function victoryShow(s){
 const reel=$('endReel'),g=$('dawnSky').getContext('2d'),scroll=$('thanks');
 const credits=creditsAllowed(s);
 scroll.replaceChildren();reel.classList.toggle('abyss',!!s.darkCleared);
 const labels=credits?['심연을 봉인했습니다','플레이해주셔서 감사합니다','코어 동아리','2학년 2반','구산고 전체']: [s.darkCleared?'열 번째 균열이 닫혔다':'작전 승리'];
 for(const [i,name] of labels.entries()){
   const el=document.createElement('b');el.textContent=name;scroll.append(el);
   if(credits)el.animate([{opacity:0,transform:'translateY(30px)'},{opacity:1,offset:.22},{opacity:1,offset:.8},{opacity:0,transform:'translateY(-30px)'}],{duration:2900,delay:i*2900,fill:'both'});
 }
 const start=performance.now();
 function dawn(now){
   if(!$('report').open)return;
   const t=(now-start)/1000,night=s.darkCleared;
   const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w,h);};
   const sky=g.createLinearGradient(0,0,0,76);
   sky.addColorStop(0,night?'#120f38':'#10263e');sky.addColorStop(.68,night?'#a54991':'#ef8668');sky.addColorStop(1,'#ffc975');
   box(sky,0,0,220,78);
   const y=61-25*Math.min(1,t/2);
   for(let i=-22;i<=22;i++){
     const w=Math.sqrt(484-i*i)|0;box(i<-6?'#fff3cd':'#ffcd73',110-w,y+i,w*2,1);
     if(night&&Math.abs(i)<18){const q=Math.sqrt(324-i*i)|0;box('#22163c',110-q,y+i,q*2,1);}
   }
   for(let j=0;j<3;j++)for(let i=0;i<220;i+=2){
     const h=8+j*6+Math.sin(i*.075+j)*5+Math.cos(i*.18)*2;
     box(['#120f26','#362449','#633455'][j],i,78-h,2,h+2);
   }
   for(const k of [-1,1])for(let j=0;j<3;j++){
     const x=107+k*(69+12*j);box('#100f23',x,36+j*5,8,35);box('#100f23',x+2,20+j*7,3,21);box('#ffbc68',x+2,36+j*5,3,2);
   }
   for(let i=0;i<(night?90:40);i++){
     const angle=i*2.4,r=(i*7+t*27)%130;
     box(i%2?'#ffed9e':'#ffb472',110+Math.cos(angle)*r,y+Math.sin(angle)*r*.7,1+i%2,1);
   }
   if(t<16&&!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(dawn);
 }
 requestAnimationFrame(dawn);
}

// Winter lobby. The account server commits claims and inventory with the save revision.
let winterBusy=false,calendarShift=0;
const winterNow=()=>Date.now()+calendarShift;
function drawKit(g,kit,x,y){
 const masks=[
 ['0180','03c0','07e0','0ff0','1998','318c','6186','c183','8181','8181','4282','2404','1808','0810','0420','03c0'],
 ['0180','03c0','07e0','0ff0','1ff8','1ff8','1ff8','1ff8','3ffc','7ffe','ffff','0180','03c0','0180'],
 ['3fc0','3fc0','1f80','1f80','1f80','1f80','1fc0','1fe0','1ff8','3ffc','3ffe','3ffe','3ffe','0000'],
 ['0000','0000','0000','0000','7c3e','c3c3','8181','8181','8181','4282','3c7c'],
 ['000e','003e','007e','00fc','01f8','03fc','07e0','0ff0','1fc0','1f80','1e00','3800','2000','4000'],
 ['0660','0ff0','1ff0','1ff6','1ffe','3ffc','3ff8','3ff0','1fe0','0fc0','0fc0','1fe0','1fe0'],
 ['07c0','0fe0','1ff0','3ff8','7ffc','67fc','c7fc','83fe','03fe','07ff','07ff','07ff']
 ];
 const symbols=[
 '0180 03c0 07e0 0ff0 1998 318c 6186 c183 8181 0180 03c0 07e0 0180 03c0',
 '0180 1998 3ffc 3ffc 67e6 7bd6 799e 799e 67e6 3ffc 3ffc 1998 0180',
 '6300 7f00 3f80 1fe0 1ff0 7ff8 3ffc 1008 1ffc 3ffe 6003 7fff 3ffe',
 '007c 00fc 01fc 03fc 07fc 0ff8 1ff0 3fe0 7fc0 3f80 1f00 0e00 1b00 3180',
 '000e 003e 00fe 01fc 03fc 07f8 0ff0 1fe0 3fc0 3780 6f00 5c00 3800 4000',
 '0180 03c0 03c0 03c0 03c0 03c0 03c0 03c0 1ff8 3ffc 0180 0180 03c0 03c0',
 '1008 324c a245 b24d 7ffe 2244 324c 1998 0ff0 07e0 03c0 0180 0180',
 '03c0 0ff0 1ff8 3fbc 39fc 33fc 3ffc 3ffc 1ff8 0ff0 03c0 0ff0 1ff8',
 '03c0 07e0 07e0 0ff0 0ff0 1ff8 1ff8 1ff8 3ffc 3e7c 7e7e 7c3e 781e',
 '700e f81f cc33 c3c3 ffff 7ffe 3ffc 0660 0c30 1818 381c 700e',
 '0180 03c0 8181 c3c3 e7e7 ffff ffff 7ffe 7bde 7ffe 7ffe 3ffc 3ffc',
 '0180 03c0 07e0 0ff0 1ff8 1ff8 0ff0 0660 07e0 0180 0180 0180 0180 0180 0180',
 '700e ffff ffff 6ff6 3ffc 381c 3bdc 1ff8 0ff0 1ff8 366c 2244 2244',
 '0180 0990 0ff0 7ffe 1ff8 0ff0 1998 0180 0300 0600 0c00 1800 3000 6000',
 '8001 c003 e007 f00f f99f 7ffe 3ffc 1ff8 7ffe 3ffc 1ff8 0ff0 0660 0240'
 ];
 symbols.push('0180 03c0 8991 c993 ffff 7ffe 399c 3ffc 3ffc 1818 0810','8001 c003 e187 f3cf fbdf 7ffe 3ffc 1998 0ff0 03c0 0180');
 const mask=kit.id<7?masks[kit.id]:symbols[kit.id-7].split(' '),color=['#ee765e','#ffd45a','#76ddec','#b894ff','#9be4c1'][kit.id%5];
 g.save();g.translate(Math.round(x)-8,Math.round(y)-7);
 for(let i=0;i<mask.length;i++)for(let j=0;j<16;j++)if(parseInt(mask[i],16)&(32768>>j)){
   g.fillStyle=i<2||i===mask.length-2?'#fff4d4':j>9?'#664269':color;g.fillRect(j,i,1,1);
 }
 for(let i=0;i<kit.stars;i++){
   const a=8+5*i-2.5*(kit.stars-1);
   g.fillStyle='#ffe89a';g.fillRect(a-1,-4,3,1);g.fillRect(a,-5,1,3);
 }
 g.restore();
}
let secondGear=false;
function gearSlots(host,redraw){
 if(!profile.dual)secondGear=false;
 host.replaceChildren();host.className='benchTabs';
 for(const i of [false,true]){
   const locked=i&&!profile.dual,id=profile[i?'winter2':'winter'];
   const label=locked?'Ⅱ 영구 해금 · 10,000 ◆':(i?'Ⅱ ':'Ⅰ ')+(winterKit[id]?.name||'비어 있음');
   const btn=deskNode(host,'button',label,async()=>{
     if(locked){
       if(profile.cores<10000)return alert('10,000코어가 필요해요. 보유 '+profile.cores.toLocaleString()+' ◆');
       if(!confirm('10,000코어를 사용해 두 번째 장비 칸을 영구 해금할까요?'))return;
       const res=await winterRun({action:'dual'});
       if(!res)return alert($('winterStatus').textContent);
     }
     secondGear=i;redraw();
   });
   btn.disabled=winterBusy;btn.setAttribute('aria-pressed',String(secondGear===i));
 }
}
function winterUI(){
 const now=winterNow(),day=koreaDay(now),done=profile.attended>=day,n=profile.stamps||0;
 const count=n===7&&!done?0:n,owned=profile.winterOwned||[],live=winterOpen(now);
 $('winterFunds').textContent='◆ '+profile.cores.toLocaleString()+' 코어　·　'+(account?.name||'이 기기에 저장');
 $('stamps').replaceChildren();
 for(let j=1;j<=7;j++){
   const d=document.createElement('div');
   d.className=j<=count?'signed':j===count+1&&!done?'today':'';
   d.textContent=j+'일차\n+'+(j===7?150:50)+'\n'+(j<=count?'완료':d.className==='today'?'오늘':'·');
   $('stamps').append(d);
 }
 $('claimDay').disabled=done||winterBusy;
 $('claimDay').textContent=done?'오늘 출석 완료':'출석하기 · +'+(count===6?150:50)+' 코어';
 $('winterClose').disabled=winterBusy;
 $('kitOne').disabled=winterBusy||!live||profile.cores<300;
 $('kitTen').disabled=winterBusy||!live||profile.cores<3000;
 gearSlots($('gearSlots'),winterUI);
 const slot=secondGear?'winter2':'winter',other=secondGear?'winter':'winter2';
 $('wearing').textContent=(live?'':'픽업 종료 · ')+owned.length+'/24　장착 중 · '+(winterKit[profile[slot]]?.name||'없음')+'　|　칸 선택 후 장착 · 다음 새 작전부터 적용';
 $('wardrobe').replaceChildren();
 for(const g of winterKit){
   const el=document.createElement('button'),pic=document.createElement('canvas'),skill=document.createElement('small');
   pic.width=36;pic.height=32;drawKit(pic.getContext('2d'),g,18,17);
   skill.textContent=g.skill;
   el.disabled=winterBusy||!owned.includes(g.id)||profile[other]===g.id;
   el.setAttribute('aria-pressed',String(profile[slot]===g.id));
   el.append(pic,'★'.repeat(g.stars)+' '+g.name,skill,profile[other]===g.id?'다른 칸 장착 중':!owned.includes(g.id)?'미보유':profile[slot]===g.id?'해제':'장착');
   el.onclick=()=>{
     if(account&&loadingCloud)return;
     wearGear(profile,g.id,profile[slot]===g.id&&profile.strong?.[secondGear?'gear2':'gear']==='gear-'+g.id,secondGear);
     persist();winterUI();
   };
   $('wardrobe').append(el);
 }
}
async function winterRun(op){
 if(winterBusy)return;
 winterBusy=true;winterUI();$('winterStatus').textContent='저장 중…';
 try{
   let result;
   if(account){
     if(loadingCloud||account.expired)throw Error('계정 동기화 후 다시 시도하세요');
     if(pendingSlot&&!uploading)await upload();
     for(let i=0;uploading&&i<100;i++)await new Promise(resolve=>setTimeout(resolve,100));
     if(loadingCloud||pendingSlot||uploading)throw Error('저장 동기화 후 다시 시도하세요');
     result=await api('winter',{op,rev:revision});
     calendarShift=result.now-Date.now();
     profile=result.profile;revision=result.rev;
     localStorage.setItem(saveKey,JSON.stringify({version:1,profile,state:saved}));
   }else{
     const current=JSON.parse(localStorage.getItem(saveKey))?.profile;
     if(current&&typeof op==='object'&&op.action==='dual'&&(current.cores!==profile.cores||current.dual!==profile.dual))throw Error('다른 창에서 기록이 변경됐어요. 새로고침하세요.');
     if(current&&current.attended!==profile.attended)throw Error('다른 창의 출석 기록이 있습니다. 새로고침하세요');
     result=winterAction(profile,op,winterNow());
     if(result.error)throw Error(result.error);
     persist();
   }
   $('winterStatus').textContent=result.reward?'지급 완료 · +'+result.reward+' 코어':'장비 보관함에 반영했습니다';
   return result;
 }catch(e){$('winterStatus').textContent=e.message;}
 finally{winterBusy=false;winterUI();}
}
function winterShow(daily){
 $('winterTitle').textContent=daily?'7일 출석 수첩':'고아 장비 · 겨울 보관함';
 $('dailyPage').hidden=!daily;$('kitPage').hidden=daily;$('winterStatus').textContent='';
 winterUI();$('winterBox').showModal();$('winterBox').scrollTop=0;
 if(account)api('wake').then(r=>{if(r.now){calendarShift=r.now-Date.now();if($('winterBox').open)winterUI()}}).catch(()=>{});
}
$('daily').onclick=()=>winterShow(true);
$('kitOpen').onclick=()=>winterShow(false);
$('winterClose').onclick=()=>$('winterBox').close();
$('winterBox').oncancel=e=>{if(winterBusy)e.preventDefault()};
$('claimDay').onclick=()=>winterRun('claim');
$('kitOne').onclick=()=>openForge(true,1,true);
$('kitTen').onclick=()=>openForge(true,10,true);
let lastDay=koreaDay(winterNow());
setInterval(()=>{const day=koreaDay(winterNow());if(day!==lastDay){lastDay=day;if($('winterBox').open)winterUI()}},5000);

// Six original pixel scenes. Draw at native resolution, scale only in CSS.
const winterPages=[
 ['체험학습','김준혁은 고아원 체험 활동을 하러 아침 버스에 올랐다.\n돌아올 때도 이 버스를 타면 되겠지. 준혁은 창가에 손가락으로 제 이름을 썼다.'],
 ['눈길에 남은 것','아이들과 눈사람을 만들던 중 빨간 목도리가 담장 너머로 날아갔다.\n“잠깐만, 내가 주워 올게!”'],
 ['없어진 정류장','목도리를 들고 되돌아오니 발자국은 눈에 덮였고 고아원도 버스도 보이지 않았다.\n준혁이 같은 길을 세 번째 돌았을 때, 낡은 확성기가 울렸다.'],
 ['낡은 명찰','초소에서 주운 명찰 뒷면에 익숙한 글씨가 있었다.\n김준혁. 체험 학생이라는 스티커를 떼자 그 아래로 두 글자가 드러났다. 원생.\n“잠깐, 그럼 내가… 고아였다고?”'],
 ['첫 번째 밤','대답 대신 철문이 쿵, 하고 찌그러졌다. 준혁은 버스 정류장 표지판을 뽑아 문을 막고 포탑의 손잡이를 당겼다.\n마지막 괴물이 쓰러지자, 꺼진 줄 알았던 무전기가 울렸다.'],
 ['돌아갈 길','“준혁아, 집으로 와야지.”\n준혁은 한참 동안 무전기를 쥐고 있었다. 목소리가 들려온 곳은 가장 먼 붉은 기지 너머였다.\n“가고 있어. 커피 식기 전에 갈게.”']
];
let winterPage=0;
function renderTale(){
 const n=winterPage,c=$('scene').getContext('2d'),night=n===3||n===4;
 const rect=(x,y,w,h,a)=>{c.fillStyle=a;c.fillRect(Math.floor(x),Math.floor(y),w,h)};
 const ink='#131c36',snow=night?'#839bbc':'#f2f6ff',red='#ec4543',gold='#ffcc6c';
 const sky=[['#6696bf','#f9dca4'],['#6babc9','#e5edf5'],['#596488','#ec9582'],['#151d47','#905478'],['#111636','#435581'],['#70558a','#ffc986']][n];
 const grad=c.createLinearGradient(0,0,0,80);grad.addColorStop(0,sky[0]);grad.addColorStop(1,sky[1]);rect(0,0,256,112,grad);
 for(let i=-11;i<=11;i++){const w=Math.floor(Math.sqrt(122-i*i));rect((night?52:190)-w,29+i,w*2,1,night?'#e5ebff':'#fff1c1')}
 for(let layer=0;layer<3;layer++)for(let x=0;x<256;x+=2){
   const y=49+layer*11+Math.sin(x*.05+layer+n)*9+Math.sin(x*.13+layer)*5;
   rect(x,y,2,85-y,(night?['#403865','#302c51','#202443']:['#9b89a9','#616d94','#384a70'])[layer]);
 }
 function pine(x,y,h){
   rect(x-1,y-h,3,h,ink);
   for(let j=0;j<3;j++)for(let k=0;k<h*.4;k+=2){
     const r=Math.floor(k*.53);
     rect(x-r,y-h+j*h*.24+k,2*r+2,2,k<4?snow:j===2?ink:'#234365');
   }
 }
 for(let i=0;i<28;i++)pine((i*61+7*n)%256,82,16+(i*7)%21);
 rect(0,80,256,32,night?'#586d99':'#bacbe0');
 for(let i=0;i<256;i+=2)rect(i,83+Math.sin(i*.07)*3,2,40,snow);
 for(let i=0;i<54;i++)rect(i*41%256,85+i*17%27,3+i%7,1,night?'#abbfd5':'#d5ddec');
 function house(x,y,w,h){
   rect(x,y-h,w,h,ink);rect(x+3,y-h+2,w-6,h-2,'#5b4051');
   for(let k=0;k<13;k++)rect(x-4+k,y-h-k,w+8-2*k,1,k>8?snow:'#993e45');
   for(let j=0;j<2;j++)for(let i=0;i<w-14;i+=14){
     rect(x+6+i,y-h+6+j*13,9,10,ink);rect(x+7+i,y-h+7+j*13,7,7,gold);rect(x+10+i,y-h+7+j*13,1,7,'#ac6543');
   }
   rect(x+w/2-6,y-16,13,16,ink);rect(x+w/2-3,y-14,7,14,'#9c6855');rect(x+w/2+1,y-7,2,1,gold);
 }
 function kid(x,y){
   rect(x-9,y,20,2,'#566783');rect(x-5,y-8,4,8,ink);rect(x+1,y-8,4,8,ink);
   rect(x-6,y-15,12,11,ink);rect(x-5,y-14,10,8,'#e69634');rect(x-3,y-14,4,8,gold);
   rect(x-6,y-24,12,10,ink);rect(x-4,y-22,10,7,'#ffd1a0');rect(x-5,y-25,9,5,ink);rect(x+3,y-20,1,3,ink);
   rect(x-7,y-24,13,3,'#447395');rect(x-5,y-27,8,3,'#315783');rect(x-1,y-29,3,3,snow);
   if(n>=2&&n<5){rect(x-6,y-16,12,3,red);rect(x-14,y-15,9,3,red);rect(x-20,y-17,7,3,red)}
 }
 if(n<2)house(n?21:148,84,82,43);
 if(!n){
   rect(13,59,81,34,ink);rect(15,61,77,27,'#edad42');rect(17,63,73,11,'#2b425e');
   for(let i=17;i<90;i+=12)rect(i,63,2,12,gold);
   rect(15,79,77,3,'#a74939');rect(88,84,6,4,'#fffabb');
   for(let x of [23,72]){rect(x,86,13,12,ink);rect(x+4,89,5,6,'#8a9fbb')}
 }else if(n===1){
   for(let j=0;j<2;j++){rect(128+j*3,82-j*12,20-6*j,13,'#91adcd');rect(129+j*3,80-j*12,18-6*j,12,'#fff')}
   rect(136,72,2,2,ink);rect(141,72,2,2,ink);rect(139,75,6,2,'#ff832a');
   for(let j=0;j<8;j++){rect(181+j*10,68,4,20,'#63434f');rect(180+j*10,66,6,3,snow)}
   rect(182,77,74,4,'#503849');
   for(let j=0;j<10;j++)rect(200+j*3,47+4*Math.sin(j*.65),4,4,red);
 }else if(n===2){
   rect(178,31,4,59,ink);rect(166,39,29,9,ink);rect(172,40,17,3,'#ca8258');
   for(let i=0;i<10;i++)rect(171-i,26-i,1,7+2*i,'#35304b');
   for(let i=0;i<6;i++)rect(55+i*11,98+(i%2)*3,5,2,'#7186aa');
 }else{
   if(n===5){
     for(let i=0;i<5;i++){let h=21+(2-Math.abs(i-2))*10;rect(157+i*12,75-h,11,h,'#572e49');rect(160+i*12,76-h,5,8,red)}
     rect(184,16,2,21,ink);rect(186,16,14,8,red);
   }
   house(12,88,60,34);
   for(let i=0;i<6;i++){rect(121+i*13,69,12,22,ink);rect(123+i*13,72,7,17,'#66728b');rect(121+i*13,69,12,3,snow)}
   rect(145,55,18,14,ink);rect(151,52,25,5,'#677592');rect(147,57,11,6,'#3cadbb');
   if(n===4){for(let j=0;j<4;j++)rect(177+j*19,54+j*2,9,2,gold)}
   if(n===5){rect(83,22,3,66,ink);for(let j=0;j<14;j++)rect(86+j*2,22+Math.sin(j*.5)*2,2,11,red)}
   else for(let i=0;i<4;i++){const x=205+i*13,y=70+(i%2)*10;rect(x,y,12,15,ink);rect(x+1,y+4,4,2,red);rect(x+7,y+4,4,2,red)}
 }
 kid([112,163,127,91,109,100][n],99);
 for(let i=0;i<65;i++)rect((i*77+n*9)%256,(i*i+7*i+13*n)%102,1,i%3?1:2,'#ffffffbf');
 $('sceneName').textContent=winterPages[n][0];$('narration').textContent=winterPages[n][1];
 $('pageNum').textContent=(n+1)+' / '+winterPages.length;
 $('storyBack').disabled=n===0;$('storyNext').textContent=n===5?'로비로':'다음 ▶';
}
$('tale').onclick=()=>{winterPage=0;renderTale();$('storybook').showModal()};
$('storyClose').onclick=()=>$('storybook').close();
$('storyNext').onclick=()=>{if(winterPage===5)return $('storybook').close();winterPage++;renderTale()};
$('storyBack').onclick=()=>{if(winterPage>0)winterPage--;renderTale()};

// Field desk. Only text nodes are used for remote names and trade listings.
const foesBook={
 raider:'약탈병|단발 사격',runner:'돌격병|방향을 고정한 뒤 돌진',heavy:'중장갑병|근접 원형 탄막',caster:'술사|세 갈래 산탄',sniperBot:'저격병|긴 직선 광선',siegebot:'공성병|방벽을 노리는 광선',medusa:'메두사|원형 탄막',stalker:'추적자|빠른 돌진',forker:'갈래술사|분열탄',gyro:'회전포|나선 사격',echoBot:'메아리|시간차 탄막',
 cleaner:'청소부|15~18차에 침투. 생산 시설 파괴 시 각 자원 1% 약탈',boneThrow:'투골병|뼈를 멀리 던진다',boneBlade:'해골 검사|근접 공격',rotRush:'돌진 좀비|직선 돌격 후 쓰러져도 소생',rotSpit:'구토 좀비|녹색 산탄 발사 후 사망 시 소생',remains:'좀비 시체|4초 안에 부수면 소생 저지',
 outpost:'전초기지|20차에 파괴된 일부가 망자의 기지로 재건',enemycore:'붉은 본진|접근 시 수호자가 깨어난다'
};
const moveNames={dash:'돌진',beam:'광선',ring:'원형탄',fan:'산탄',spiral:'나선탄',fork:'분열탄',blink:'순간이동',swarm:'증원'};
for(const [id,[name,,pattern]] of Object.entries(monarchs)){
 foesBook[id]=name+'|'+[...new Set(pattern.split(' '))].map(k=>moveNames[k]||k).join(' · ')+({abyss:' · 2초 회전 광선',dawn:' · 속광 기둥',flux:' · 변신과 연속 짓밟기',eclipse:' · 광역 낙인'}[id]||'');
}
foesBook.eclipse='대식의 황제|거대 혈사포 · 근위대 소환 · 분열탄 · 교차 나선';
foesBook.umbra='적월 산양|사방 회전 혈사포 · 응축 분열탄 · 격자 사격';
function rememberRun(s){
 const journal=profile.journal??={};
 for(const id in s.items)if(allGear[id])journal[id]=true;
 for(const group of [s.enemies,s.bases])for(const u of group)journal['@'+(u.boss||u.type)]=true;
}
function deskNode(parent,tag,label,action){
 const el=document.createElement(tag);if(label)el.textContent=label;
 if(action)el.onclick=action;parent.append(el);return el;
}
function openDesk(title){
 const body=$('deskBody');body.replaceChildren();$('deskTitle').textContent=title;
 if(!$('desk').open)$('desk').showModal();return body;
}
$('deskClose').onclick=()=>$('desk').close();
$('stagePick').onclick=()=>{
 const d=openDesk((easyMode?'김준혁용':'노말')+' · 변이 선택');
 deskNode(d,'p','최고 개방 단계에서 이겨야 다음 단계가 열립니다. 협동은 참여자 중 가장 낮은 선택 단계를 적용합니다.');
 const top=levelCap33(easyMode);
 for(let i=0;i<=top;i++){
   const b=deskNode(d,'button',(i+1)+'단계'+(i>=4?' · 저주 2':i>=2?' · 저주 1':''),()=>{
     profile[easyMode?'easyPick':'normalPick']=i;modeUI();persist();$('desk').close();
   });b.setAttribute('aria-pressed',String(pickLevel()===i));
 }
};
function journalView(foes=false){
 const d=openDesk('전장 도감');
 if(saved)rememberRun(saved);
 const bag=profile.journal||{},rows=Object.entries(foes?foesBook:allGear);
 for(const [i,label] of ['모듈 · 저주','적 · 보스'].entries()){
   const btn=deskNode(d,'button',label,()=>journalView(!!i));btn.setAttribute('aria-pressed',String(!!i===foes));
 }
 const query=deskNode(d,'input');query.placeholder='이름이나 효과 검색';
 const info=deskNode(d,'p'),list=deskNode(d,'div');list.className='pagesGrid';
 const known=id=>!!bag[(foes?'@':'')+id];
 rows.sort(([a],[b])=>Number(known(b))-Number(known(a)));
 info.textContent=rows.filter(([id])=>known(id)).length+' / '+rows.length+' 기록 · 업데이트 이후 '+(foes?'출현':'획득')+' 기준';
 query.oninput=()=>{
   list.replaceChildren();
   for(const [id,entry] of rows){
     const [name,desc]=foes?entry.split('|'):[entry.name,entry.desc];
     if(!(name+desc).includes(query.value.trim()))continue;
     const card=deskNode(list,'article');card.className=known(id)?'known':'';
     if(!foes)itemCard(card,id);
     else {deskNode(card,'strong',name);deskNode(card,'p',desc);}
     deskNode(card,'small',known(id)?'◆ 기록됨':'미기록');
   }
 };query.oninput();
}
$('journal').onclick=()=>journalView();
$('laboratory').onclick=async()=>{
 try{
   if(active||online||!account?.admin||account.expired)return;
   const owner=account,reply=await api('lab');
   if(owner!==account||!reply.allowed||active||online)return;
   begin(null,null,true);const b=battle,spot=b.planSpot('core');
   if(spot)b.build('core',spot.x,spot.y);
   b.state.ore=b.state.wood=b.state.metal=90000;b.state.next=1e8;
   ui.place=null;$('labControl').click();
 }catch(e){$('intro').textContent=e.message}
};
$('labControl').onclick=()=>{
 if(!active||online||!battle.state.rules.lab)return;
 const practice=battle.state.rules.practice;
 if(!practice&&(!account?.admin||account.expired))return;
 keys.clear();const d=openDesk(practice?'훈련장 · 무적 연습':'실험실 · 저장과 보상 없음');
 if(practice){
   deskNode(d,'p','소환 가능한 보스 '+Object.keys(monarchs).filter(k=>trainingBook32()['@'+k]).length+'종 · 훈련 기록과 보상은 저장되지 않습니다.');
   deskNode(d,'button','훈련 모듈 비우기',()=>{
     const s=battle.state;battle.clearPractice();s.items={};s.rewards=[];battle.shots=[];
     for(const k of ['focus','pendingFocus','curse','lastRift','pool32','cursor','heartBonus'])delete s.hero[k];
     s.hero.hp=s.hero.maxHp=100;$('desk').close();notify('훈련 장비 초기화');
   });
   deskNode(d,'button','훈련 표적 설치',()=>{
     const s=battle.state;
     if(s.arena)battle.clearPractice();
     if(battle.spawn({x:s.hero.x+64,y:s.hero.y},'enemies','heavy')){
       Object.assign(s.enemies.at(-1),{dummy:true,hp:1000000,maxHp:1000000});$('desk').close();
     }
   });
 }
 for(const [label,list] of [['모듈',allGear],['보스',monarchs]]){
   const line=deskNode(d,'p'),sel=deskNode(line,'select');
   if(list===allGear){
     const tier=deskNode(line,'select');line.prepend(tier);
     for(const k of ['D','C','B','A','S'])tier.add(new Option(k+' 티어',k));
     const cards=deskNode(d,'div');cards.className='practiceCards';
     sel.hidden=true;
     const search=deskNode(line,'input');search.placeholder='모듈 이름·효과 검색';search.type='search';search.oninput=()=>tier.onchange();
     tier.onchange=()=>{
       cards.replaceChildren();
       sel.replaceChildren();
       for(const [id,v] of Object.entries(list))if(v.tier===tier.value&&(v.name+v.desc).includes(search.value.trim())){
         sel.add(new Option(v.name,id));
         const card=deskNode(cards,'button',null,()=>{
           sel.value=id;line.querySelector('button').click();
         });
         card.dataset.grade=v.tier;
         card.innerHTML=glyph(id);
         deskNode(card,'b',v.name);deskNode(card,'small',v.desc);
         if(v.tree&&v.tree!==battle.state.hero.focus||battle.state.hero.focus&&v.tree!==battle.state.hero.focus){
           card.disabled=true;deskNode(card,'small',v.tree?'해당 무장 필요':'전용 무장 사용 중');
         }
       }
     };
     tier.onchange();
   }else for(const [id,v] of Object.entries(list))if(!practice||list!==monarchs||trainingBook32()['@'+id])sel.add(new Option(v.name||v[0],id));
   if(!sel.length){line.textContent='해금된 보스가 없습니다.';continue;}
   const summonButton=deskNode(line,'button',label+' 소환',()=>{
     const s=battle.state;
     if(practice&&list===monarchs&&!trainingBook32()['@'+sel.value])return;
     if(s.arena)battle.clearPractice();
     if(list===allGear)battle.takeItem({id:sel.value,reason:'실험실'});
     else {
       const spot=[6,-6,5,-5,4,-4].map(n=>({x:s.hero.x+32*n,y:s.hero.y})).find(v=>battle.passable(v.x>>5,v.y>>5));
       if(!spot||!battle.spawn(spot,'enemies','heavy')){deskNode(d,'p','넓은 곳으로 이동하세요');return;}
       const u=s.enemies.at(-1);
       crownBoss(s,u,['flux','riders','umbra','eclipse','omega','winterStar'].includes(sel.value),sel.value);u.speed=68;
     }
     $('desk').close();
   });
   if(list===allGear){summonButton.hidden=true;deskNode(line,'span',' 카드를 눌러 획득');}
 }
 if(practice){
   deskNode(d,'button','훈련 무장 초기화',()=>{
     const s=battle.state;delete s.hero.focus;delete s.hero.pendingFocus;delete s.hero.focusCount;
     s.items={};s.rewards=[];battle.clearPractice();$('labControl').click();
   });
   deskNode(d,'h3','투기장 · 청팀 vs 홍팀');
   deskNode(d,'p','팀별 최대 100기 · 기록된 보스만 선택 가능 · 투기장 전용 자동 전투');
   const teams=[[],[]],rows=deskNode(d,'div');rows.className='teamRows';
   for(const side of [0,1]){
     const box=deskNode(rows,'section');
     deskNode(box,'b',side?'홍팀':'청팀');
     const sel=deskNode(box,'select');
     for(const [id,name] of Object.entries({raider:'약탈자',heavy:'중갑병',runner:'질주자',caster:'술사',sniperBot:'저격봇',gyro:'회전병',boneBlade:'해골 검사',boneThrow:'뼈 투척병',siegebot:'공성병',medusa:'메두사',stalker:'추적자',forker:'갈래술사',echoBot:'메아리',cleaner:'청소부',rotRush:'돌진 좀비',rotSpit:'구토 좀비'}))sel.add(new Option(name,id));
     for(const [id,v] of Object.entries(monarchs))if(trainingBook32()['@'+id])sel.add(new Option('★ '+v[0],id));
     sel.selectedIndex=side;
     const qty=deskNode(box,'input');qty.type='number';qty.min=1;qty.max=100;qty.value=1;qty.style.width='76px';
     const table=deskNode(box,'div');
     const render=()=>{
       table.replaceChildren();
       teams[side].forEach(({name,count},i)=>deskNode(table,'button',name+' × '+count+'  ✕',()=>{teams[side].splice(i,1);render();}));
     };
     deskNode(box,'button','편성 추가',()=>{
       const count=+qty.value;
       if(!qty.reportValidity()||!count||teams[side].reduce((n,v)=>n+v.count,count)>100){note.textContent='팀별 1~100기를 입력하세요.';return;}
       teams[side].push({id:sel.value,count,name:sel.selectedOptions[0].text});render();note.textContent='';
     });
   }
   const note=deskNode(d,'p','양쪽에 적을 추가하고 대전을 시작하세요.');
   deskNode(d,'button','대전 시작',()=>{
     if(battle.startArena(...teams,null,trainingBook32()))$('desk').close();
     else note.textContent='두 팀의 편성과 소환 공간을 확인하세요.';
   });
 }
 deskNode(d,'button',practice?'대전 종료 · 적과 탄막 초기화':'적과 탄막 초기화',()=>{
   if(practice)battle.clearPractice();else{battle.state.enemies=[];battle.state.bolts=[];}
   $('desk').close();
 });
};
const mosaic=document.createElement('canvas'),scrambled=new Map();
let nextBabel=0;
function restoreWords(){
 for(const [node,[old,changed]] of scrambled)if(node.nodeValue===changed)node.nodeValue=old;
 scrambled.clear();
}
const battleLexicon={
 '광물':['Ore','鉱石','Mineral'],'목재':['Wood','木材','Madera'],'합금':['Alloy','合金','Aleación'],'건설':['Build','建設','Construir'],'병력':['Units','部隊','Tropas'],'정비':['Rest','整備','Pausa'],'연구':['Research','研究','Estudio'],'공세':['Wave','攻勢','Oleada'],'기지':['Base','基地','Base'],'체력':['Life','体力','Vida'],'수리':['Repair','修理','Reparar'],'일시정지':['Pause','一時停止','Pausa'],'메뉴':['Menu','メニュー','Menú'],'공격':['Attack','攻撃','Atacar'],'방벽':['Wall','防壁','Muro'],'포탑':['Tower','砲塔','Torre'],'채굴기':['Mine','鉱山','Mina'],'제재소':['Mill','製材所','Aserradero'],'제련소':['Forge','精錬所','Forja'],'강화':['Upgrade','強化','Mejorar'],'방어':['Defense','防衛','Defensa'],'취소':['Cancel','取消','Cancelar'],'초':['s','秒','s'],'생산':['Train','生産','Crear'],'철거':['Remove','撤去','Quitar'],'병영':['Barracks','兵舎','Cuartel'],'전투':['Combat','戦闘','Combate'],'사거리':['Range','射程','Alcance'],'다음':['Next','次','Siguiente'],'경제':['Economy','経済','Economía'],'대기':['Wait','待機','Espera'],'이동':['Move','移動','Mover']
};
const lexPattern=new RegExp(Object.keys(battleLexicon).join('|'),'g');
function pillScreen(s){
 if(s.effectsUntil.pixel>s.time){
   const c=mosaic.getContext('2d');mosaic.width=Math.ceil(field.width/5);mosaic.height=Math.ceil(field.height/5);
   c.drawImage(field,0,0,mosaic.width,mosaic.height);
   ctx.save();ctx.resetTransform();ctx.imageSmoothingEnabled=false;
   ctx.drawImage(mosaic,0,0,field.width,field.height);ctx.restore();
 }
 if(!(s.effectsUntil.babel>s.time)){restoreWords();return;}
 if(performance.now()<nextBabel)return;
 nextBabel=performance.now()+300;restoreWords();
 const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walk.nextNode()){
   const n=walk.currentNode,raw=n.nodeValue;
   if(!/[가-힣]/.test(raw)||!n.parentElement.closest('header,main,#touch')||n.parentElement.closest('#desk,#overlay,dialog,#radio,script,style,[hidden]'))continue;
   const v=raw.replace(lexPattern,k=>battleLexicon[k][Math.floor(Math.random()*3)]);
   if(raw!==v){scrambled.set(n,[raw,v]);n.nodeValue=v;}
 }
}

let marketBusy=false;
$('desk').addEventListener('cancel',e=>{if(marketBusy||winterBusy)e.preventDefault()});
$('exchange').onclick=()=>tradeDesk();
async function tradeDesk(action='list',args={},purchase=null){
 if(marketBusy||active)return;
 const owner=account,d=openDesk('개척자 거래소');
 if(!owner||owner.expired||owner.admin){
   deskNode(d,'p','일반 계정으로 로그인한 뒤 이용할 수 있습니다. 관리자와 손님은 거래할 수 없습니다.');return;
 }
 const status=deskNode(d,'p','보관함과 거래 내역 확인 중…');
 marketBusy=$('deskClose').disabled=true;
 try{
   for(let n=0;n<100&&uploading;n++)await new Promise(f=>setTimeout(f,100));
   if(pendingSlot)await upload();
   if(loadingCloud||uploading||pendingSlot||owner!==account)throw Error('저장 동기화 후 다시 시도하세요.');
   const res=await api('exchange',{action,rev:revision,...args});
   if(owner!==account)return;
   revision=res.rev;profile=res.profile;
   localStorage.setItem(saveKey,JSON.stringify({version:1,profile,state:saved}));
   localStorage.removeItem(saveKey+'-pending');
   if(action==='buy'&&purchase){
     const stock=(purchase.kind==='pet'?flock:winterKit)[purchase.item];
     recordSpend(profile,'거래소 · '+stock.name,Number(purchase.price),winterNow());persist();
   }
   status.textContent='◆ '+profile.cores.toLocaleString()+' 코어　·　'+(action==='list'?'최근 150건 이내':'거래 반영 완료');
   deskNode(d,'button','새로고침',()=>tradeDesk());
   const stock=(kind,i)=>{const v=(kind==='pet'?flock:winterKit)[i];return (kind==='pet'?'펫 ':'장비 ')+'★'.repeat(v.stars)+' '+v.name};
   deskNode(d,'h3','내 보관함');
   const inventory=deskNode(d,'div');inventory.className='cargo';
   const form=deskNode(d,'div');form.className='saleRow';
   const sel=deskNode(form,'select');
   for(const [kind,ids,wear] of [['pet',profile.pets,profile.pet],['gear',profile.winterOwned,profile.winter]]){
     for(const i of [...(ids||[])].sort((a,b)=>b-a)){
       const token=kind+'-'+i,v=(kind==='pet'?flock:winterKit)[i];
       if(!v)continue;
       const bound=v.exclusive||kind==='pet'&&profile.evolved?.[i]||profile.smith?.[token];
       if(i!==wear&&!bound)sel.add(new Option(stock(kind,i),token));
       const card=deskNode(inventory,'button',null,()=>{sel.value=token;sel.onchange()});
       card.dataset.token=token;card.dataset.rarity=v.stars;card.disabled=(i===wear||kind==='gear'&&i===profile.winter2)||!!bound;card.title=v.skill;
       const pic=deskNode(card,'canvas');pic.width=36;pic.height=34;
       if(kind==='pet')pixelPet(pic.getContext('2d'),i,18,18,0);else drawKit(pic.getContext('2d'),v,18,17);
       deskNode(card,'b','★'.repeat(v.stars));deskNode(card,'span',v.name);
       deskNode(card,'small',(i===wear||kind==='gear'&&i===profile.winter2)?'장착 중':bound?'귀속':kind==='pet'?'펫':'장비');
     }
   }
   if(!inventory.children.length)deskNode(inventory,'span','보관함이 비어 있습니다.');
   sel.onchange=()=>{for(const card of inventory.querySelectorAll('button'))card.setAttribute('aria-pressed',String(card.dataset.token===sel.value))};sel.onchange();
   const price=deskNode(form,'input');price.type='number';price.min=1;price.max=1000000;price.placeholder='가격 · 코어';
   deskNode(form,'button','판매 등록',()=>{
     const [kind,num]=sel.value.split('-'),amount=Number(price.value);
     if(!kind||!Number.isInteger(amount)||amount<1||amount>1e6){status.textContent='물건과 가격(1~1,000,000)을 확인하세요';return;}
     if(confirm(stock(kind,+num)+' 판매 등록 · '+amount+' 코어로 등록할까요?'))tradeDesk('sell',{kind,item:+num,price:amount});
   }).disabled=!sel.length;
   deskNode(d,'p','장착 해제한 펫·장비만 판매할 수 있습니다. 등록 시 거래소가 보관하며 판매 후 정산을 눌러 코어를 받습니다. 취소 시 이미 같은 물건이 있으면 1/2/3성 순으로 30/75/150코어를 받습니다.');
   deskNode(d,'h3','거래 목록');
   if(!res.rows.length)deskNode(d,'p','아직 등록된 물건이 없습니다.');
   for(const row of res.rows){
     const mine=row.seller===owner.name,line=deskNode(d,'div');line.className='listing';
     const item=(row.kind==='pet'?flock:winterKit)[row.item];
     line.dataset.rarity=item.stars;relicImage(line,item);
     const title=stock(row.kind,row.item)+' · '+row.price.toLocaleString()+' 코어';
     const box=deskNode(line,'div');
     deskNode(box,'b',stock(row.kind,row.item));deskNode(box,'small',item.skill);
     markVisit(deskNode(box,'small',row.seller+(mine?' · 내 매물':'')),row.seller);
     deskNode(line,'strong','◆ '+row.price.toLocaleString());
     const label=mine?row.sold?'정산':'등록 취소':'구매';
     deskNode(line,'button',label,()=>{if(confirm(title+' · '+label+'할까요?'))tradeDesk(mine?'take':'buy',{id:row.id},row);});
   }
 }catch(e){status.textContent=e.message;deskNode(d,'button','목록 다시 확인',()=>tradeDesk());}
 finally{marketBusy=$('deskClose').disabled=false;}
}

// Lobby panels share one account transaction at a time.
function countErrands(s){
 if(s.rules.trial||s.rules.lab||!s.built)return;
 trackWeek(profile,s,winterNow());
 const q=questBoard(profile,koreaDay(winterNow()));
 for(const i of q.ids){
   const [stat,goal]=errands[i];
   if(q.best[stat]>=goal)continue;
   const value=stat==='army'?s.friends.length:['mine','wall','gun'].includes(stat)?
     s.buildings.filter(b=>b.hp>0&&(stat==='gun'?b.type!=='core'&&buildings[b.type]?.gun:b.type===stat)).length:s[stat];
   q.best[stat]=Math.max(q.best[stat]||0,Math.min(goal,Math.floor(value||0)));
 }
}
function relicImage(node,item){
 const art=deskNode(node,'canvas');art.width=38;art.height=36;
 if(item.kit)drawKit(art.getContext('2d'),item,19,19);
 else pixelPet(art.getContext('2d'),item.id,19,18,0);
 return art;
}
function atelierDesk(title){
 const d=openDesk(title);
 const head=deskNode(d,'div','◆ '+profile.cores.toLocaleString()+' 코어');head.className='workHead';
 return d;
}
async function commitDesk(op,render){
 if(marketBusy||winterBusy||active)return;
 const root=$('deskBody');marketBusy=$('deskClose').disabled=root.inert=true;
 try{
   const result=await winterRun(op);
   if(!result){deskNode(root,'p',$('winterStatus').textContent);return;}
   render();
   const message=op.action==='voucher'?result.label:op.action==='farm'?(result.started?'농장 개장':'수확 +'+result.reward):op.action==='station'?result.label+' · 반영 완료':result.power?(op.perfect?'정밀 타격':'강화 완료')+' · ×'+(result.power/100).toFixed(2):result.reward?'의뢰 완료 · +'+result.reward+' 코어':'구매 완료 · 대장간에서 장착하세요';
   root.querySelector('.workHead').textContent=message+'　◆ '+profile.cores.toLocaleString();
 }finally{marketBusy=$('deskClose').disabled=root.inert=false}
}
function questPanel(weekly=false){
 const d=atelierDesk('작전 의뢰'),w=weekLog(profile,winterNow()),q=questBoard(profile,koreaDay(winterNow()));
 const tabs=deskNode(d,'div');tabs.className='benchTabs';
 for(const [label,mode] of [['일일 의뢰',false],['주간 의뢰 · 1,500 ◆',true]]){
   deskNode(tabs,'button',label,()=>questPanel(mode)).setAttribute('aria-pressed',String(weekly===mode));
 }
 if(weekly){
   const end=new Date(((w.week+1)*7+4)*86400000);
   const paid=weekGoals.reduce((sum,v,i)=>sum+(w.taken.includes(i)?v[4]:0),0);
   deskNode(d,'p','여러 판 누적 · 협동은 팀 기록 · '+(end.getUTCMonth()+1)+'월 '+end.getUTCDate()+'일 월요일 0시 초기화 (한국 시간)');
   deskNode(d,'strong','이번 주 수령　◆ '+paid.toLocaleString()+' / 1,500');
   weekGoals.forEach(([stat,goal,title,name,amount],id)=>{
     const n=Math.min(goal,w[stat]),done=w.taken.includes(id),ready=n>=goal;
     const card=deskNode(d,'section');card.className='taskCard weeklyTask';card.dataset.state=done?'done':ready?'ready':'open';
     const info=deskNode(card,'div');deskNode(info,'strong',title);deskNode(info,'small',name+'　'+n+' / '+goal+(stat==='time'?'초':''));
     const bar=deskNode(card,'progress');bar.max=goal;bar.value=n;
     deskNode(card,'button',done?'수령 완료':'◆ '+amount+' 수령',()=>commitDesk({action:'claimWeek',week:w.week,id},()=>questPanel(true))).disabled=done||!ready;
   });
   return;
 }
 deskNode(d,'p','한국 시간 자정 갱신 · 오늘 한 판에서 달성한 최고 기록 · 협동은 팀 기준');
 for(const id of q.ids){
   const [stat,goal,name,amount]=errands[id],n=q.best[stat]||0,done=q.taken.includes(id);
   const card=deskNode(d,'section');card.className='taskCard';
   deskNode(card,'strong',name+'　'+n+' / '+goal);
   const bar=deskNode(card,'progress');bar.max=goal;bar.value=n;
   deskNode(card,'button',done?'수령 완료':'◆ '+amount+' 수령',()=>commitDesk({action:'claimTask',day:q.day,id},questPanel)).disabled=done||n<goal;
 }
}
function debutShop(){
 const d=atelierDesk('개척 상점');shopTabs(d,'pack');
 deskNode(d,'p','확정 지급 · 각 1회 구매 · 계정 귀속 · 장비 한 칸, 펫 한 칸');
 for(const kind of ['pet','gear']){
   const card=deskNode(d,'section');card.className='offerCard';
   deskNode(card,'b',kind==='pet'?'SSR　월식룡의 귀환':'SSR　황혼과 새벽 장비팩');
   const ids=shopPacks[kind];
   for(const id of ids){
     const g=(kind==='pet'?flock:winterKit)[id],row=deskNode(card,'div');
     relicImage(row,g);deskNode(row,'span',g.name+'　·　'+g.skill);
   }
   const sold=ids.some(id=>(kind==='pet'?profile.pets:profile.winterOwned)?.includes(id));
   deskNode(card,'button',sold?'구매 완료':'◆ 15,990　구매',()=>{
     if(confirm((kind==='pet'?'월식룡':'장비 2종')+' · 15,990 코어로 구매할까요?'))commitDesk({action:'buyPack',kind},debutShop);
   }).disabled=sold||profile.cores<15990;
 }
 deskNode(d,'button','대장간으로',()=>benchPanel());
}
function benchPanel(kind='pet',id,enhanced=false){
 const d=atelierDesk('보관함 · 대장간');forgeTabs(d,'forge');
 const tabs=deskNode(d,'div');tabs.className='benchTabs';
 for(const k of ['pet','gear'])deskNode(tabs,'button',k==='pet'?'펫':'장비',()=>benchPanel(k)).setAttribute('aria-pressed',String(k===kind));
 if(kind==='gear')gearSlots(deskNode(d,'div'),()=>benchPanel(kind,id,enhanced));
 const ids=kind==='pet'?profile.pets:profile.winterOwned;
 if(!ids?.length){deskNode(d,'p','보관 중인 '+(kind==='pet'?'펫':'장비')+'이 없습니다.');return;}
 id??=ids[0];
 const entry=benchInfo(profile,kind,id);if(!entry)return;
 const {key,item,level,power,cost}=entry;
 const extra=kind==='gear'&&secondGear,slot=extra?'winter2':entry.slot,boost=extra?'gear2':kind;
 const other=kind==='gear'?profile[extra?'winter':'winter2']:null;
 const grid=deskNode(d,'div');grid.className='cargo';
 for(const n of ids){
   const it=benchInfo(profile,kind,n);if(!it)continue;
   for(const plus of it.level?[false,true]:[false]){
     const card=deskNode(grid,'button',null,()=>benchPanel(kind,n,plus));
     card.dataset.rarity=it.item.stars;card.setAttribute('aria-pressed',String(id===n&&enhanced===plus));
     relicImage(card,it.item);deskNode(card,'span',it.item.name);
     const using=profile[slot]===n&&(profile.strong?.[boost]===it.key)===plus;
     deskNode(card,'b',(plus?'+'+it.level:'원본')+(using?' · 장착':''));
   }
 }
 const using=profile[slot]===id&&(profile.strong?.[boost]===key)===enhanced;
 const stage=deskNode(d,'section');stage.className='smithStage';
 deskNode(stage,'strong','★'.repeat(item.stars)+' '+item.name+'　×'+(enhanced?power/100:1).toFixed(2));
 deskNode(stage,'p',item.skill);
 if(other===id)deskNode(stage,'p','다른 칸에 장착 중');else deskNode(stage,'button',using?'장착 해제':'장착',()=>{
   if(kind==='gear')wearGear(profile,id,enhanced,extra);else{profile[slot]=using?null:id;(profile.strong??={})[kind]=enhanced&&!using?key:null;}
   persist();benchPanel(kind,id,enhanced);
 });
 if(!enhanced&&level){deskNode(stage,'button','강화본 +'+level+' 보기',()=>benchPanel(kind,id,true));return;}
 if(level>=4){deskNode(stage,'b','　최대 강화 +4');return;}
 deskNode(stage,'p','+'+level+' → +'+(level+1)+'　확정 +20%p · 금색 구간 +25%p　|　최대 ×2.00');
 deskNode(stage,'small','원본 유지 · 강화본 자동 장착 · 강화한 종류는 거래 불가');
 const line=deskNode(stage,'div');line.className='strikeBox';
 const hammer=deskNode(line,'i');hammer.className='hammer';
 const track=deskNode(line,'div');track.className='heat';const pointer=deskNode(track,'i');
 const sweep=pointer.animate([{left:'0%'},{left:'98%'}],{duration:1100,iterations:Infinity,direction:'alternate'});
 const hit=deskNode(line,'button','망치질　◆ '+cost.toLocaleString(),async()=>{
   if(hit.disabled||marketBusy||winterBusy)return;
   sweep.pause();const x=pointer.getBoundingClientRect(),bounds=track.getBoundingClientRect();
   const perfect=Math.abs(x.left+x.width/2-bounds.left-bounds.width/2)<=bounds.width*.085;
   marketBusy=$('deskClose').disabled=d.inert=hit.disabled=true;
   hammer.animate([{transform:'rotate(-48deg)'},{transform:'rotate(24deg) translateY(8px)',offset:.45},{transform:'rotate(0deg)'}],420);
   setTimeout(()=>{navigator.vibrate?.(40);for(let i=0;i<12;i++){
     const spark=deskNode(line,'em');spark.animate([{opacity:1},{transform:'translate('+(i-6)*14+'px,'+(-20-i%5*10)+'px)',opacity:0}],340).onfinish=()=>spark.remove();
   }},175);
   await new Promise(f=>setTimeout(f,490));marketBusy=$('deskClose').disabled=d.inert=false;
   await commitDesk({action:'strike',kind,id,level,perfect,second:extra},()=>benchPanel(kind,id,true));
   if(hit.isConnected){hit.disabled=false;sweep.play();}
 });
 hit.disabled=profile.cores<cost;
}
$('workshop').onclick=()=>benchPanel();
$('quests').onclick=()=>questPanel();
$('launchShop').onclick=()=>debutShop();
for(const [id,pixels] of Object.entries({
 daily:'427effa581917e',kitOpen:'245a7eff187e7e',tale:'0066ffdbdbff66',workshop:'3c7efe1c183060',
 quests:'183c7e5a667e3c',launchShop:'24995a3c7e3c18',laboratory:'3c181824427e3c',
 learn:'7e5a5a5a7e1800',loginEntry:'1e02227e22021e',signupEntry:'183c18107a0f02',start:'40607078706040',camp:'183c7edb18183c',tutorial:'3c420c18180018',resume:'66666666666666',
 scores:'187e7e7edbdbdb',coop:'24662400fefe66',rank:'183c3c187e7eff'
})){
 const btn=$(id);if(!btn)continue;
 const url='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 7" shape-rendering="crispEdges"><path fill="'+(id==='launchShop'||id==='start'?'#ae4b27':'#80e6d9')+'" d="'+Array.from({length:56},(_,i)=>parseInt(pixels.slice((i>>3)*2,(i>>3)*2+2),16)&(128>>(i%8))?'M'+i%8+' '+(i>>3)+'h1v1h-1Z':'').join('')+'"/></svg>');
 btn.classList.add('badgeIcon');btn.style.setProperty('--badge','url("'+url+'")');
}

function playDuration(ms=0){
 const n=Math.floor(ms/1000);
 return (n>=3600?Math.floor(n/3600)+'시간 ':'')+Math.floor(n/60)%60+'분 '+n%60+'초';
}
function renderRecord(){
 const d=$('recordBody');d.replaceChildren();
 if(loadingCloud&&!account?.expired){deskNode(d,'p','계정 동기화 중…');deskNode(d,'button','다시 확인',renderRecord);return;}
 const p=profile,hero=deskNode(d,'section');hero.className='pilot';
 const icon=deskNode(hero,'div');icon.innerHTML=portrait(p.role,1,p.skin);
 const name=deskNode(hero,'div');
 deskNode(name,'strong',account?.name||'손님');
 deskNode(name,'small',(classes[p.role]?.[0]||'개척자')+' · '+(!account?'이 기기에 저장':account.expired?'다시 로그인 필요':pendingSlot||uploading?'동기화 중':'온라인 계정'));
 deskNode(hero,'b','◆ '+p.cores.toLocaleString());
 const grid=deskNode(d,'div');grid.className='profileGrid';
 function field(label,value){
   const tile=deskNode(grid,'div');deskNode(tile,'small',label);deskNode(tile,'strong',value);
 }
 field('플레이타임',playDuration((p.soloMs||0)+(p.coopMs||0)));
 field('누적 사용 코어','◆ '+(p.spentTotal||0).toLocaleString());
 field('개인전',playDuration(p.soloMs));field('협동전',playDuration(p.coopMs));
 field('노말 · 최고 해금','변이 '+(p.clears+1));field('김준혁용 · 최고 해금','변이 '+((p.easyClears||0)+1));
 field('장비 '+(p.winterOwned?.length||0)+'종',[p.winter,p.winter2].map(id=>winterKit[id]?.name).filter(Boolean).join(' · ')||'미장착');
 field('펫 '+(p.pets?.length||0)+'종',flock[p.pet]?.name||'미장착');
 deskNode(d,'h3','코어 사용 내역');
 deskNode(d,'small','업데이트 이후 기록 · 최근 100건 · 한국 시간 · 중복 반환분을 뺀 실제 사용액');
 const list=deskNode(d,'div');list.className='coreLedger';
 if(!p.spendLog?.length)deskNode(list,'p','아직 사용 내역이 없습니다.');
 for(const log of p.spendLog||[]){
   const row=deskNode(list,'div'),detail=deskNode(row,'div'),amount=deskNode(row,'div');
   deskNode(detail,'b',log.label);deskNode(detail,'small',new Date(log.at+32400000).toISOString().slice(0,16).replace('T',' '));
   deskNode(amount,'b','−'+log.cost.toLocaleString()+' ◆');deskNode(amount,'small','잔액 '+log.left.toLocaleString());
 }
 deskNode(d,'small','플레이타임은 업데이트 이후부터 집계합니다. 로비·일시정지·실험실·백그라운드 시간은 제외됩니다.');
};

// The opaque ticket stays in this tab, never in a profile, room roster or URL.
const returnKey='goa-coop-seat-v1';
let retryAt=0,retryStarted=0,attempts=0;
function storeSeat(){
 try{
   if(seat)sessionStorage.setItem(returnKey,JSON.stringify(seat));
   else sessionStorage.removeItem(returnKey);
 }catch{}
}
function stopRetry(){
 recovering=false;attempts=0;retryAt=0;
 $('restore').close();
}
function forgetSeat(){
 seat=null;storeSeat();stopRetry();$('returnGame').hidden=true;
}
function lostConnection(ws,event){
 if(socket!==ws)return;
 socket=null;
 if(!seat||event.code===4001||event.code===4002){
   failure(event.code===4002?'다른 탭에서 협동전에 복귀했습니다.':'방이 닫혔거나 연결이 종료됐습니다.');return;
 }
 if(!recovering)resumeGame();
 else retryAt=Date.now()+Math.min(4000,700*attempts);
}
function resumeGame(){
 if(!seat||recovering||socket)return;
 if(seat.name!==(account?.name||'')||account?.expired){
   $('intro').textContent='협동전을 시작한 계정으로 로그인하세요.';return;
 }
 if(!seat.until){seat.until=Date.now()+60000;storeSeat();}
 recovering=true;keys.clear();cancelTouch();resetMovement();
 if(online)paused=true;
 $('restore').showModal();retryTick();
}
function retryTick(){
 if(!seat||!seat.until)return;
 const now=Date.now(),left=Math.ceil((seat.until-now)/1000);
 if(left<=0){
   if(recovering)failure('협동전 재접속 시간이 지났습니다.');
   else{forgetSeat();$('intro').textContent='협동전 복귀 시간이 지났습니다.';}
   return;
 }
 if(!recovering){
   $('returnGame').hidden=false;$('returnGame').textContent='협동전 재접속 · '+left+'초';
   return;
 }
 $('retryText').textContent='방 '+seat.code+' · '+left+'초 남음'+(loadingCloud?' · 계정 동기화 중':'');
 if(loadingCloud||now<retryAt)return;
 if(socket){
   if(now-retryStarted<6500)return;
   const stale=socket;socket=null;stale.close();
 }
 retryStarted=now;attempts++;
 const ws=socket=new WebSocket(API_ORIGIN.replace(/^http/,'ws')+'/coop');
 ws.onopen=()=>{
   if(socket===ws&&seat)transmit('resume',{relative:true,code:seat.code,ticket:seat.ticket,token:account?.session});
 };
 ws.onmessage=e=>{if(socket===ws)receive(JSON.parse(e.data));};
 ws.onclose=e=>lostConnection(ws,e);
}
$('retryNow').onclick=()=>{retryAt=0;if(!socket)retryTick();};
$('giveUp').onclick=()=>failure('재접속을 취소했습니다.');
$('restore').oncancel=e=>e.preventDefault();
$('stayHere').onclick=()=>$('leaveChoice').close();
$('quitRoom').onclick=()=>goLobby();
$('takeBreak').onclick=()=>{goLobby(true);retryTick();};
$('returnGame').onclick=resumeGame;
try{seat=JSON.parse(sessionStorage.getItem(returnKey));}catch{}
if(seat){
 if(seat.until)retryTick();
 else if(seat.name===(account?.name||''))resumeGame();
 else forgetSeat();
}
setInterval(()=>{
 retryTick();
 // A half-open mobile connection can outlive the browser's network change.
 if(online&&seat&&!recovering&&socket&&receivedAt&&performance.now()-receivedAt>9000&&!document.hidden){
   const stale=socket;socket=null;stale.close();resumeGame();
 }
},500);
window.addEventListener('online',()=>{retryAt=0;retryTick();});

function decorateCamp(){
 const theme=profile?.station?.theme;
 $('sunset').style.filter=({polar:'hue-rotate(155deg) brightness(.62)',frost:'hue-rotate(188deg)',mint:'hue-rotate(114deg)',dusk:'saturate(1.7)'})[theme]||'hue-rotate(164deg) saturate(.68) brightness(.89)';
 $('overlay').dataset.season=theme||'';
}
function trainingBook32(){
 return account?.admin&&!account.expired&&account.name==='관리자1'?Object.fromEntries(Object.keys(monarchs).map(k=>['@'+k,true])):profile.journal||{};
}
$('practice').onclick=()=>{
 if(active||online)return;
 begin(null,null,true);
 const b=battle,s=b.state;
 s.rules.practice=true;s.bases=[];s.enemies=[];s.throne=null;s.next=1e8;s.deadline=1e8;
 b.map.fill(0);b.grid();b.reveal();terrain=terrainArt(b.map);
 const spot=b.planSpot('core');if(spot)b.build('core',spot.x,spot.y);
 s.ore=s.wood=s.metal=90000;s.next=1e8;ui.place=null;
 notify('훈련장 · 소환 버튼으로 연습 상대 선택');$('labControl').click();
};
$('guild').onclick=()=>clanBoard();
async function clanBoard(action='list',extra={}){
 const d=openDesk('길드 · 24인');
 if(!account||account.expired)return deskNode(d,'p','로그인 후 이용할 수 있습니다.');
 const msg=deskNode(d,'p','명단 확인 중…');
 try{
   const a=await api('clan',{action,...extra});
   if(!msg.isConnected)return;
   msg.textContent='초록불은 접속 중 · 길드장은 가입 순서대로 승계됩니다.';
   deskNode(d,'button','새로고침',()=>clanBoard());
   if(a.mine){
     deskNode(d,'h3',a.mine+'　'+a.members.length+'/24');
     a.members.forEach((name,i)=>{
       const row=deskNode(d,'div',(i?'':'★ 길드장 · ')+name);row.className='taskCard';markVisit(row,name);
       if(i&&a.members[0]===account.name)deskNode(row,'button','내보내기',()=>{if(confirm(name+' 님을 내보낼까요?'))clanBoard('kick',{target:name});});
     });
     deskNode(d,'button','길드 탈퇴',()=>{if(confirm('탈퇴할까요? 길드장은 다음 가입자에게 승계됩니다.'))clanBoard('leave');});
   }else{
     const input=deskNode(d,'input');input.maxLength=12;input.placeholder='길드명 · 2~12자';
     deskNode(d,'button','창설',()=>clanBoard('create',{tag:input.value.trim()}));
     deskNode(d,'button','이름으로 가입',()=>clanBoard('join',{tag:input.value.trim()}));
     for(const row of a.listing)deskNode(d,'button',row.clan+' · '+row.size+'/24',()=>clanBoard('join',{tag:row.clan})).disabled=row.size>=24;
   }
 }catch(e){msg.textContent=e.message;deskNode(d,'button','목록으로',()=>clanBoard());}
}
$('town').onclick=()=>townPanel();
function townPanel(group='farm',pet=profile.pet??profile.pets?.[0]){
 decorateCamp();
 const smith=['trait','job'].includes(group);
 const d=atelierDesk(group==='farm'?'별빛 목장':smith?'대장간':'개척 상점');
 if(group!=='farm')(smith?forgeTabs:shopTabs)(d,group);
 const update=op=>commitDesk(op,()=>townPanel(group,pet));
 if(group==='farm'){
   const f=profile.pasture,canvas=deskNode(d,'canvas');canvas.width=360;canvas.height=94;canvas.className='valley';
   const ctx=canvas.getContext('2d'),n=Math.min(7,1+Math.floor((f?.total||0)/500));
   const line=deskNode(d,'div'),bar=deskNode(d,'progress');bar.max=3500;bar.style.width='100%';
   const collect=deskNode(d,'button',f?'코어 수확':'무료 개장',()=>update({action:'farm'}));
   deskNode(d,'p','하루 500코어 · 접속하지 않아도 최대 3,500코어까지 쌓입니다. 500코어를 수확할 때마다 목장에 새 친구가 찾아옵니다. 최대 7마리까지 살아요.');
   function animate(t){
     if(!canvas.isConnected||!$('desk').open)return;
     const now=winterNow(),amt=pasture(profile,now);
     line.textContent='◆ '+amt.toLocaleString()+' / 3,500　·　누적 수확 '+(f?.total||0).toLocaleString();
     collect.disabled=!!f&&!amt;bar.value=amt;
     const box=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
     box('#172042',0,0,360,94);box('#fff6b9',304,8,18,18);box('#172042',300,5,16,16);
     for(let i=0;i<40;i++){box('#ffd9b6',i*137%360,i*33%41,1,1);box('#215960',i*9,29+i*29%12,10,20);}
     box('#397862',0,46,360,48);box('#d49963',0,44,360,3);
     for(let i=0;i<24;i++){box('#ffd18f',i*16,40,4,13);box('#79bc76',i*43%360,56+i*19%37,4,2);}
     for(let i=0;i<(f?n:0);i++)pixelPet(ctx,[1,3,0,5,8,12,17][i],180+150*Math.sin(t/4800+i*6.28/n),63+15*Math.cos(t/4800+i*6.28/n),t/1000+i);
     setTimeout(()=>requestAnimationFrame(animate),70);
   }
   animate(0);return;
 }
 if(group==='trait'){
   if(!profile.pets?.length)return deskNode(d,'p','보유한 펫이 없습니다.');
   if(!profile.pets.includes(pet))pet=profile.pets[0];
   const sel=deskNode(d,'select');for(const i of profile.pets)sel.add(new Option(flock[i].name,i));sel.value=pet;sel.onchange=()=>townPanel(group,+sel.value);
   deskNode(d,'p','진화하면 공격력 +15% · 거래 불가 · 펫별 특성 1개 적용');
   if(!profile.evolved?.[pet])return deskNode(d,'button','진화 · ◆ 900',()=>{if(confirm('진화하면 거래할 수 없습니다. 진행할까요?'))update({action:'station',group:'evolve',pet});}).disabled=profile.cores<900;
 }
 const slot=group==='trait'?'pet'+pet:group;
 deskNode(d,'p','항목별 하나만 장착 · 전투 효과는 새 작전부터 적용');
 for(const id of Object.keys(upgrades[group])){
   if(id==='noel'&&!profile.stationOwned?.includes('weapon/noel'))continue;
   const [name,price,desc,color]=upgrades[group][id],owned=profile.stationOwned?.includes(slot+'/'+id),selected=profile.station?.[slot]===id;
   const row=deskNode(d,'div');row.className='taskCard';
   row.classList.add('stationCard');row.style.setProperty('--gem',color||'#ffe0a1');const title=deskNode(row,'b',name);if(id==='aurora')title.className='haloNick';deskNode(row,'span',desc);
   const btn=deskNode(row,'button',selected?'장착 해제':owned?'장착':'구매 · ◆ '+price.toLocaleString(),()=>{
     if(owned||confirm(name+' · '+price.toLocaleString()+'코어로 구매하고 장착할까요?'))update({action:'station',group,pet,id,buy:!owned});
   });
   btn.disabled=!owned&&profile.cores<price;btn.setAttribute('aria-pressed',String(selected));
 }
}

function markVisit(el,name){
 el.dataset.visitor=name;setPresence(el);
}
function setPresence(el){
 const present=visitors.has(el.dataset.visitor);
 el.classList.toggle('visiting',present);
 el.setAttribute('data-status',present?'온라인':'오프라인');
 if(el.classList.contains('rankPlayer'))el.title=present?'온라인':'오프라인';
}
async function heartbeat(){
 if($('isle33').open||document.hidden||idleFor()>=600000||(online||active)&&!$('ranking').open)return;
 const owner=account,request=++presenceRequest;
 if((!owner||owner.expired)&&!$('ranking').open)return;
 let names=[];
 try{names=(await api('presence',{},!!owner?.expired)).online||[];}catch{}
 if(account!==owner||request!==presenceRequest)return;
 visitors=new Set(names);
 for(const el of document.querySelectorAll('[data-visitor]'))setPresence(el);
}
heartbeat();setInterval(heartbeat,60000);
function stationTabs(d,current,labels){
 const row=deskNode(d,'div');row.className='benchTabs stationTabs';
 for(const [k,label] of Object.entries(labels))deskNode(row,'button',label,()=>k==='pack'?debutShop():k==='forge'?benchPanel():townPanel(k)).setAttribute('aria-pressed',String(k===current));
}
function shopTabs(d,k){
 stationTabs(d,k,{pack:'3.0 특가',weapon:'전용무기',theme:'로비 테마',badge:'닉네임 · 칭호'});
 if(profile.snowTickets>0){
   const row=deskNode(d,'div','눈꽃 공용권 × '+profile.snowTickets);
   for(const kind of ['pet','gear'])deskNode(row,'button',(kind==='pet'?'펫':'장비')+' 1장 사용',()=>commitDesk({action:'voucher',kind},debutShop));
 }
}
function forgeTabs(d,k){stationTabs(d,k,{forge:'보관 · 강화',trait:'펫 진화 · 특성',job:'전직'});}
function snowDay(){
 const d=atelierDesk('성야의 선물　·　12.31까지');
 const now=winterNow(),today=profile.festivalDay>=koreaDay(now);
 const bell=deskNode(d,'div');bell.className='noelCard';
 const icon=deskNode(bell,'canvas');icon.width=icon.height=16;
 const pen=icon.getContext('2d');
 ['.......gg.......','......gyyg......','...rr.g..g.rr...','..rrrgrrrrgrrr..','...rrrggggrrr...','.....gywwyg.....','....gywwyyyg....','....gywyyyyg....','....gyyyyyyg....','...gyyyyoyyyg...','...gyyyoooyyg...','..gyyyyyyyyyyg..','.gwwyyyyyyyyyyg.','.gggggggggggggg.','......goog......','.......gg.......'].forEach((row,y)=>[...row].forEach((k,x)=>{if(k!=='.'){pen.fillStyle=({g:'#9c5929',y:'#ffcf48',o:'#ef8927',w:'#fffac2',r:'#ff3958'})[k];pen.fillRect(x,y,1,1);}}));
 const info=deskNode(bell,'div');deskNode(info,'b','성야의 종　·　한정 전용무기　1%');
 deskNode(info,'div','C급 서리꽃　/　6회 사격마다 빙결탄 8발 · 발당 공격력 65%');
 deskNode(info,'small','동결 0.85초 · 보스 피해 +50% · 빙결 회로와 조합 시 12발 · 상점에서 장착');
 const panel=deskNode(d,'div');panel.className='festivalPanel';
 const mount=deskNode(panel,'section');mount.className='snowMount';const ring=deskNode(mount,'div');ring.className='snowWheel';
 const legend=deskNode(panel,'div');
 const colors=['#286464','#a05473','#345b97','#8466b8','#a64056','#ad682e','#eaca61'];
 festivalPrizes.forEach((v,i)=>{
   const n=deskNode(ring,'b',String(i+1));n.style.transform='rotate('+((i+.5)*360/7)+'deg) translateY(-77px)';
   const l=deskNode(legend,'div');l.style.borderLeft='5px solid '+colors[i];
   deskNode(l,'span',(i+1)+'　'+v);deskNode(l,'strong',festivalOdds[i]+'%');
 });
 ring.style.background='conic-gradient('+colors.map((c,i)=>c+' '+i*360/7+'deg '+(i+1)*360/7+'deg').join(',')+')';
 const point=i=>ring.style.transform='rotate('+(1800-(i+.5)*360/7)+'deg)';
 if(today)point(profile.festivalPrize);
 const msg=deskNode(d,'h3',today?'오늘 수령 · '+festivalPrizes[profile.festivalPrize]:'한국 시간 자정 갱신 · 하루 한 번 무료');
 const btn=deskNode(d,'button',today?'수령 완료':'무료 출석 룰렛',async()=>{
   if(winterBusy||marketBusy)return;
   marketBusy=btn.disabled=$('deskClose').disabled=true;
   try{
     const result=await winterRun({action:'festival'});
     if(!result){msg.textContent=$('winterStatus').textContent;btn.disabled=false;return;}
     ring.style.transition='transform 3s cubic-bezier(.13,.68,.16,1)';point(result.index);
     msg.textContent='선물을 열고 있어요…';await new Promise(r=>setTimeout(r,3050));
     msg.textContent='획득 · '+result.label;btn.textContent='수령 완료';
     d.querySelector('.workHead').textContent='◆ '+profile.cores.toLocaleString()+' 코어';
   }finally{marketBusy=$('deskClose').disabled=false;}
 });
 btn.disabled=today||!winterOpen(now);
 deskNode(d,'p','칸 크기는 동일하며 표시된 확률로 지급됩니다. 공용권은 상점에서 사용하세요. 중복 펫·장비는 100코어, 중복 한정 무기는 2,026코어로 지급됩니다.');

}
$('xmasDay').onclick=snowDay;
$('xmasDay').hidden=!winterOpen(winterNow());

let guardBusy=false,guardPaused=false;
async function guardPanel(op='status',id){
 if(guardBusy||!account?.admin)return;
 guardBusy=true;$('guardPause').disabled=true;
 try{
   const v=await api('shield',{op,id});
   guardPaused=v.remaining>0;
   $('guardStats').dataset.hot=v.alert?'yes':'no';
   $('guardStats').textContent=(v.alert?'트래픽 급증 감지 · ':'')+'현재 1분 구간 '+v.calls+'건 · 제한 '+v.denied+'건 · 송신 약 '+Math.round(v.bytes/1024)+' KB · 소켓 '+v.live+'개'+(guardPaused?' · 점검 '+v.remaining+'초 남음':'');
   $('guardPause').textContent=guardPaused?'점검 해제':'긴급 점검 15분';
   $('guardPause').disabled=false;
   const rows=$('guardRows');rows.replaceChildren();
   for(const peer of v.rows){
     const row=deskNode(rows,'div');
     deskNode(row,'span',peer.id+' · '+peer.calls+'건 / '+peer.live+'접속');
     if(peer.self){deskNode(row,'small','현재 네트워크');continue;}
     deskNode(row,'button',peer.seconds?'해제 '+peer.seconds+'초':'10분 차단',()=>{
       if(peer.seconds||confirm('같은 네트워크의 다른 사용자도 영향을 받습니다. 이 접속을 10분간 제한할까요?'))guardPanel(peer.seconds?'allow':'block',peer.id);
     });
   }
 }catch(e){$('guardStats').textContent=e.message;}
 finally{guardBusy=false;}
}
$('shieldBox').ontoggle=()=>{if($('shieldBox').open)guardPanel()};
$('guardRefresh').onclick=()=>guardPanel();
$('guardPause').onclick=()=>{
 if(guardPaused||confirm('15분 동안 새 온라인 접속과 일반 API를 제한합니다. 기존 전투와 저장은 유지합니다.'))guardPanel(guardPaused?'open':'pause');
};

function harvest33(farm,plot,now){
 const week=Math.floor((koreaDay(now)-4)/7);
 if(week>farm.week){farm.week=week;farm.total=0;}
 if(!plot||now<plot.ready)return 0;
 const gain=Math.min(20000-farm.total,[50,100,300][plot.kind]);
 farm.total+=gain;return gain;
}
$('island33').onclick=()=>{
 if(active||online||loadingCloud)return;
 const modal=$('isle33'),canvas=$('sand33'),c=canvas.getContext('2d'),owner=profile;
 const farm=profile.island33??={week:-1,total:0,plots:Array(12).fill(null)};
 const abort=new AbortController(),held=new Set(),signal=abort.signal;
 const pos=i=>[92+i%4*45,65+Math.floor(i/4)*38];
 let x=160,y=157,dest=9,last=0,near=-1;
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x|0,y|0,w,h)};
 function act(){
   if(owner!==profile||near<0||!modal.open)return;
   const now=winterNow(),p=farm.plots[near];harvest33(farm,null,now);
   if(farm.total>=20000)return;
   if(!p){const r=Math.random();farm.plots[near]={kind:r<.7?0:r<.9?1:2,ready:now+180000};}
   else{
     const gain=harvest33(farm,p,now);if(!gain)return;
     profile.cores+=gain;farm.plots[near]=null;
   }
   persist();
 }
 $('grow33').onclick=act;
 canvas.onpointerdown=e=>{
   const r=canvas.getBoundingClientRect(),px=(e.clientX-r.left)*320/r.width,py=(e.clientY-r.top)*185/r.height;
   dest=Array.from({length:12},(_,i)=>i).sort((a,b)=>Math.hypot(pos(a)[0]-px,pos(a)[1]-py)-Math.hypot(pos(b)[0]-px,pos(b)[1]-py))[0];
 };
 window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if('wasd'.includes(k)){held.add(k);dest=-1;}if(k==='e'&&!e.repeat)act()},{signal});
 window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()),{signal});
 modal.addEventListener('close',()=>{abort.abort();canvas.onpointerdown=$('grow33').onclick=null;},{once:true});
 modal.showModal();
 function frame33(t){
   if(signal.aborted||!modal.open)return;
   if(profile!==owner){modal.close();return}
   requestAnimationFrame(frame33);if(t-last<32)return;
   const dt=Math.min(.08,(t-last)/1000);last=t;
   const now=winterNow();harvest33(farm,null,now);
   let dx=+held.has('d')-held.has('a'),dy=+held.has('s')-held.has('w');
   if(dest>=0){dx=pos(dest)[0]-x;dy=pos(dest)[1]+9-y;}
   const k=dest>=0?Math.min(1,dt*120/(Math.hypot(dx,dy)||1)):dt*100;
   x=Math.max(67,Math.min(253,x+dx*k));y=Math.max(51,Math.min(162,y+dy*k));
   rect('#17628b',0,0,320,185);
   for(let i=0;i<48;i++)rect('#3e94ad',(i*79+t*.012)%320,i*47%185,8,2);
   for(let j=-19;j<=19;j++){const w=Math.floor(Math.sqrt(400-j*j)*7);rect('#83ddd1',160-w-7,95+j*4,w*2+14,4);rect('#efcf87',160-w,95+j*4,w*2,4);rect('#6dba71',160-w+14,95+j*4,w*2-28,4);}
   function tree33(a,b){
     rect('#97543b',a-2,b-26,5,27);rect('#efab53',a,b-26,2,26);
     for(let i=-3;i<=3;i++){rect('#195c50',a+i*5-4,b-31+i*i,9,5);rect('#43ae62',a+i*4-3,b-35+i*i,8,5);}
     rect('#72452e',a+2,b-25,6,5);
   }
   tree33(51,96);tree33(274,103);tree33(71,52);
   near=-1;
   farm.plots.forEach((p,i)=>{
     const [a,b]=pos(i),ready=p&&p.ready<=now;
     const on=Math.hypot(x-a,y-b-9)<17;if(on)near=i;
     rect(on?'#ffef93':'#458753',a-20,b-12,40,26);rect('#744534',a-18,b-10,36,21);
     for(let j=-1;j<=1;j++)rect('#ac7040',a-16,b+j*6,32,3);
     if(!p)return;
     if(!ready){rect('#ace170',a-2,b-5,4,8);rect('#65c644',a-6,b-5,5,4);rect('#ffedab',a-16,b+8,32*(1-(p.ready-now)/180000),2);}
     else if(p.kind===2)tree33(a,b+3);
     else if(p.kind===1)for(let j=-1;j<=1;j++)for(let l=0;l<4+j;l++)rect('#abde61',a+j*7,b-l*6,5,5);
     else{rect('#216d48',a-11,b-11,23,14);rect('#39864d',a-7,b-16,15,10);for(let j=-1;j<=1;j++)rect('#ff5951',a+6*j,b-8+j*3,4,4);}
   });
   rect('#245044',x-7,y-2,15,4);rect('#20283d',x-6,y-18,13,19);rect('#e27932',x-5,y-10,11,8);rect('#ffda81',x-7,y-21,15,10);rect('#183549',x-5,y-18,11,5);rect('#95f8ff',x-4,y-17,7,2);
   const p=farm.plots[near],wait=p?Math.max(0,Math.ceil((p.ready-now)/1000)):0;
   $('grow33').disabled=near<0||wait>0||farm.total>=20000;
   $('grow33').textContent=p?'수확':'심기';
   $('yield33').textContent='이번 주 '+farm.total.toLocaleString()+' / 20,000 코어';
   $('plot33').textContent=farm.total>=20000?'이번 주 수확 완료':near<0?'밭으로 이동 중':(near+1)+'번 밭 · '+(p?['★ 커피콩','★★ 대나무','★★★ 야자수'][p.kind]+(wait?' · '+wait+'초':' · 수확 가능'):'씨앗을 심으세요');
 }
 requestAnimationFrame(frame33);
};
