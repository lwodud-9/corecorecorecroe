export const size = 32;
export let width = 48;
export let height = 32;
export const buildings = {
  core:{name:'본진',cost:100,hp:480,range:145,key:'1'},
  wall:{name:'방벽',cost:5,wood:5,hp:190,key:'2'},
  turret:{name:'기관포탑',cost:55,metal:15,hp:150,range:155,key:'3'},
  mine:{name:'채굴기',cost:40,wood:10,hp:110,range:100,key:'4'},
  barracks:{name:'병영',cost:80,wood:25,metal:10,hp:175,key:'5'},
  mill:{name:'제재소',cost:40,hp:115,key:'6'},
  forge:{name:'제련소',cost:65,wood:15,hp:135,key:'7'}
};
export const resources={ore:'광물',wood:'목재',metal:'합금'};
export function costLabel(def){
  return Object.entries(resources).filter(([id])=>def[id==='ore'?'cost':id])
    .map(([id,label])=>label+' '+def[id==='ore'?'cost':id]).join(' · ');
}
export const combos=[
  ['연쇄 분열','chain','split','분열탄이 세 번째 적에게 전류를 전달'],
  ['서리 폭풍','frost','chain','전류에 맞은 적도 2초간 둔화'],
  ['쇄빙','frost','hammer','둔화된 적에게 피해 50% 증가'],
  ['쌍성 공명','echo','lens','추가 탄환의 피해 30% 증가'],
  ['잔광','pulse','heart','개척자가 10회 적중할 때마다 반 칸 회복'],
  ['야전 의무대','medic','twin','보병 회복 속도 2배'],
  ['무인 공장','gear','reactor','보병 생산 속도 추가 50%'],
  ['고철 순환','scrap','drill','적 처치 시 합금 1 추가'],
  ['철의 숲','timber','alloy','방벽 초당 내구도 6 추가 회복'],
  ['망루','scope','coil','포탑 사거리 30 추가'],
  ['순풍','boots','feather','이동 중 개척자 연사 속도 40% 추가']
];
export const modules = {
  hammer:{tier:'C',name:'파쇄추',desc:'개척자 피해 +8.'},
  heart:{tier:'B',name:'두 번째 심장',desc:'최대 하트와 현재 하트 +2칸. 기계 심장 포함 12칸 한도.'},
  lens:{tier:'C',name:'수정 렌즈',desc:'개척자 사거리 +75.'},
  feather:{tier:'D',name:'바람깃',desc:'탄속 +30%.'},
  medic:{tier:'B',name:'붉은 붕대',desc:'보병이 매초 체력 2 회복.'},
  gear:{tier:'C',name:'황동 태엽',desc:'병영 생산 속도 +35%.'},
  scrap:{tier:'D',name:'청동 주머니',desc:'적 처치마다 광물 +2.'},
  scope:{tier:'C',name:'밤눈',desc:'포탑 사거리 +25.'},
  coil:{tier:'B',name:'과전류',desc:'포탑 연사 속도 +30%.'},
  prism:{tier:'A',name:'유리 혜성',desc:'개척자 탄환이 적을 한 번 더 관통.'},
  heartwood:{tier:'D',name:'나이테',desc:'본진 근처 5초마다 반 칸 추가 회복.'},
  crown:{tier:'A',name:'잿빛 왕관',desc:'모든 아군 공격 피해 +25%.'},
  boots:{tier:'D',name:'질주 부츠',desc:'개척자 이동 속도 +15%.'},
  magnet:{tier:'D',name:'수거 자석',desc:'자원 상자에서 얻는 양 +50%.'},
  timber:{tier:'D',name:'톱니 벨트',desc:'제재소 생산량 +40%.'},
  reactor:{tier:'C',name:'압축로',desc:'제련소 합금 생산량 +50%.'},
  drill:{tier:'C',name:'심층 굴착기',desc:'채굴기 광물 생산량 +35%.'},
  pulse:{tier:'C',name:'박동 전지',desc:'개척자 연사 속도 +35%.'},
  frost:{tier:'B',name:'빙결 회로',desc:'2초간 둔화. 일반 적 40%, 중간 보스 20%, 30차·최종 보스 10%.'},
  echo:{tier:'A',name:'쌍둥이 별',desc:'개척자가 사격할 때마다 좌우로 탄환 두 개를 추가합니다.'},
  split:{tier:'B',name:'분열 회로',desc:'적중한 적 주변의 다른 적에게 분열탄을 보내 원래 피해의 55%를 줍니다.',combo:'초전도체와 함께 사용하면 분열탄이 세 번째 적에게 전기를 전달합니다.'},
  chain:{tier:'B',name:'초전도체',desc:'적중한 적 주변의 다른 적 하나에게 원래 피해의 40%를 전기로 전달 · 감전 1.5초간 초당 4 피해.',combo:'분열 회로와 함께 사용하면 분열탄에서 이어진 전기가 세 번째 적에게 원래 피해의 25%를 줍니다.'},
  twin:{tier:'A',name:'복제 모듈',desc:'병영에서 보병 생산을 마칠 때 추가 광물 없이 보병 한 기가 더 나옵니다.'},
  alloy:{tier:'A',name:'생체 합금',desc:'손상된 모든 아군 건물이 매초 내구도 3을 회복합니다. 전투 중에도 작동합니다.'}
};
export const tiles={crevasse:6,plain:0, water:1, rock:2, forest:3, ore:4, ruins:5};
export const index=(x,y)=>x+y*width;
export const inMap=(x,y)=>x>=0&&y>=0&&x<width&&y<height;
export function terrainAt(map,x,y){return inMap(x,y)?map[index(x,y)]:tiles.rock;}
export function generateMap(){
  const map=[];
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    let tile=0;
    if((x>=22&&x<=24&&y<11)||(x>=23&&x<=25&&y>=20)) tile=1;
    if((x<3&&y<8)||(x>43&&y>24)||(x>=14&&x<=17&&y>=12&&y<=15)||(x>=33&&x<=37&&y>=17&&y<=19)) tile=2;
    if((x>=3&&x<=8&&y>=22&&y<=26)||(x>=28&&x<=31&&y>=4&&y<=7)||(x>=36&&x<=40&&y>=22&&y<=26)||(x>=10&&x<=12&&y>=5&&y<=8)) tile=(x+y)%4===0?0:3;
    if([[11,15],[15,20],[7,10],[19,17],[28,15],[35,9],[39,20]].some(([a,b])=>Math.abs(x-a)+Math.abs(y-b)<=1)) tile=4;
    if([[12,18],[18,9],[31,21],[39,13]].some(([a,b])=>Math.abs(x-a)+Math.abs(y-b)<=1)) tile=5;
    map.push(tile);
  }
  return map;
}

export const troops={
  soldier:{name:'보병',price:30,time:6,stats:[58,13,80,98],delay:.53},
  guard:{name:'방패병',price:45,time:8,stats:[175,20,67,39],delay:.66},
  scout:{name:'척후병',price:35,time:5,stats:[42,8,124,78],delay:.31},
  ranger:{name:'명사수',price:70,time:11,stats:[46,40,59,184],delay:1.2}
};
export function dimensions(cols){
  width=cols;
  height=cols*2/3;
}
export function wildMap(rng=Math.random){
  const map=Array(width*height).fill(0);
  const random=n=>Math.floor(rng()*n);
  for(let k=0;k<width*height/36;k++){
    const x=random(width),y=random(height),tile=1+random(3);
    const radius=1+random(3);
    for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
      if(inMap(x+i,y+j)&&i*i+j*j<=radius*radius)map[index(x+i,y+j)]=tile;
    }
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    if(x%10<2||y%10<2||Math.hypot(x-9,y-16)<6)map[index(x,y)]=0;
  }
  for(let n=0;n<width;n++){
    const x=random(width-2)+1,y=random(height-2)+1;
    map[index(x,y)]=n%4?4:5;
  }
  for(const x of [10,11,12])map[index(x,15)]=4;
  return map;
}
export function wallPath(from,to){
  const steps=Math.max(Math.abs(to.x-from.x),Math.abs(to.y-from.y),1);
  const cells=[];
  for(let i=0;i<=steps;i++){
    const x=Math.round(from.x+(to.x-from.x)*i/steps);
    const y=Math.round(from.y+(to.y-from.y)*i/steps);
    if(!cells.length||cells.at(-1).x!==x||cells.at(-1).y!==y)cells.push({x,y});
  }
  return cells;
}

export const expansion={
 furnaceJet:['B','화염방사기','부채꼴 연속 화염. 연료 4초 사용 후 2초 재장전. 장착 시 화염 전용으로 전환.','081a3a7e5e3c18'],
 steelEdge:['B','근접 검','공속 −50% · 베기 거리 −40% · 대상당 최대 700 피해. 장착 시 검 전용으로 전환.','03060c58902840'],
 loom:['B','무지개 베틀','나선으로 교차하는 색실 탄 2발. 파동과 만나면 4발.','81422418244281'],
 sickle:['A','달을 베는 낫','2회마다 다중 관통 초승달. 귀환 장치와 결합하면 매번 발사.','1c3060c060301c'],
 relay:['B','궤도 송신기','세 번째 공격마다 가장 가까운 표적에 광선. 연쇄 시 두 번째 표적도 조준.','1866a55a18183c'],
 fuse:['B','도화선','매 4번째 사격에 소이탄 3발. 폭발 모듈이 있으면 5발.','0810267e7e7e3c'],
 orbit:['B','유랑 위성','좌우 회전 포대에서 번갈아 발사. 위성 보유 시 동시 발사.','3c42811981423c'],
 duet:['C','쌍둥이 별','2회마다 양옆에 평행탄. 복제 사격과 만나면 상시 발동.','66662400246666'],
 quasar:['A','붉은 성운','6회마다 부채꼴 광선 3줄. 레이저로 5줄까지 확장.','102854fe542810'],
 prismBomb:['A','유리 핵','3회마다 적중 시 7조각으로 깨지는 탄. 파편이 있으면 12조각.','18bd5a3c5abd18'],
 rivet:['C','못 주머니','다섯 발마다 전방에 짧은 산탄 7발. 렌즈 장착 시 사거리 2배.','92542810285492'],
 tide:['B','역류','3회마다 후방에 2발 발사. 유도 장착 시 곧장 표적으로 회전.','7c820e102040fe'],
 skip:['C','물수제비','추가탄이 벽에 3번 반사. 도탄 장착 시 크기가 커짐.','0204885020807e'],
 quakeShot:['A','진동추','5회마다 근거리 충격파. 중력 장착 시 범위 증가.','24185abd5a1824'],
 wick:['D','잔불','네 발마다 대각선 불씨. 화염과 만나면 매번 발사.','08182c543c1824'],
 spindle:['B','방적기','7회마다 시간차로 뻗는 12갈래 소용돌이. 연사 장착 시 4회.','32498552894926'],
 ricochetX:['B','초전도 못','짝수 공격의 관통탄이 적중 시 보조 광선을 방출. 감전 시 피해 2배.','183c7e18341830'],
 snowbell:['C','서리꽃','6회마다 8방향 빙결탄. 0.85초 동결, 보스에게는 피해 +50%.','92447cb67c4492'],
 eclipseRay:['A','흑점','7회마다 적의 위치에서 십자 광선. 거대탄으로 굵기 증가.','183c66c3663c18'],
 compass:['C','방위침','3회마다 네 방향을 동시 사격. 십자와 만나면 사선도 발사.','18245abd5a2418'],
 tooth:['D','송곳니','3회마다 빠른 추가탄. 바늘과 조합 시 관통 5회.','7e7e5a5a422424'],
 raincoat:['B','먹구름','5회마다 전방에 5발 연속 낙하. 조종 장치로 9발.','0c327eff004a92'],
 sunwheel:['A','일식의 바퀴','사격 5회마다 두 겹의 회전 탄막을 방출.','5a24db81db245a'],
 pin:['C','쐐기','가까운 적에게 탄환 피해 +45%.','183c3c18180808'],
 phalanx:['B','방진','사격 3회마다 평행한 관통탄 5개 발사.','aa55aa55aa55aa'],
 lure:['B','반딧불','가까운 적 하나를 향해 보조탄 발사.','42813c5a3c8142'],
 petals:['B','낙화','4회마다 뒤늦게 퍼지는 꽃잎탄 7개.','3c42bd99bd423c'],
 iris:['A','홍채','8회마다 주변을 네 갈래 광선으로 훑습니다.','003c4299817e00'],
 auger:['B','청동 드릴','전초기지와 적 본진에 가하는 피해 +40%.','7e24183c180818'],
 saw:['C','톱날','체력 80% 이상인 적에게 첫 타격 피해 +50%.','542ab57eac542a'],
 drum:['C','천둥 북','7회마다 반경 100에 55 충격 피해.','3c7e4242427e3c'],
 needleRain:['B','여우비','6회마다 가장 가까운 적에게 5연발.','92244992244992'],
 reverse:['C','북극성','후방으로 긴 관통 광선을 3회마다 발사.','183c7e18183c24'],
 cadence:['D','다섯째 박자','다섯 번째 기본탄의 위력과 크기 3배.','102040fe040810'],
 embershot:['C','연탄','느린 점화탄을 추가 발사.','083c7e5a7e3c08'],
 icepick:['B','고드름','둔화된 적을 타격하면 탄환 피해 +60%.','7e3c3c18181010'],
 scissor:['B','재단 가위','정면을 가로지르는 두 줄의 관통탄.','665a2418244281'],
 nestegg:['C','부화장','공세마다 본진에 무료 보병 1기 배치.','183c4266423c00'],
 bark:['D','통나무 갑옷','아군 방벽이 받는 피해 25% 감소.','7e4a524a524a7e'],
 plating:['B','은빛 외장','방벽 외 시설이 받는 피해 20% 감소.','ff81bd99994224'],
 spring:['C','온천수','공세마다 하트 1.5칸 회복.','22448811224488'],
 kilnwood:['D','솔방울','목재 상자를 주우면 합금 8 추가.','18243c5a7e7e18'],
 bloom:['C','목장','병력 생산 시 주변 아군 병력 체력 18 회복.','2418997e181818'],
 shardsmith:['B','조각 대장장이','적 10기 처치마다 합금 6 획득.','3c42245a422418'],
 signal:['D','연막 깃발','구조물 수리량 +55.','3c3e3810204040'],
 salt:['B','소금 결정','약품이나 기어 사용 시 4초 무적.','183c5a997e3c00'],
 spruce:['C','전나무','공세마다 목재 22 보급.','183c187e18ff18'],
 siegekit:['C','공성 도구','병력이 적 기지에 가하는 피해 +60%.','81ff4224183c18'],
 tune:['C','조율기','사격 중인 포탑이 5발마다 내구도 15 회복.','441144ff441144'],
 reviveKit:['A','비상 전원','치명상에서 본진으로 귀환해 체력 50%로 부활. 1회 소모.','3c42a599a5423c'],
 talon:['B','갈퀴','포탑이 돌진병과 저격병에게 피해 +75%.','81422442428100'],
 mulch:['D','거름망','적 5기 처치마다 목재 6 획득.','7e24423c241818'],

};
export const arsenal={
 compassGun:['C','나침반 총열','6번째 사격마다 네 방향으로 관통탄을 쏩니다.','102844fe442810'],
 twinArc:['B','갈매기 날개','4번째 사격마다 양옆으로 휘는 쌍탄을 발사합니다.','82442810102844'],
 kilnShot:['C','불씨 주머니','5번째 사격마다 적을 태우는 대형 탄환을 추가합니다.','1028183c7c7e38'],
 fogHorn:['D','안개 나팔','7번째 사격마다 둔화탄 3발을 쏩니다.','02061e7e1e0602'],
 glassBolt:['D','유리 바늘','3번째 사격마다 빠른 관통침 1발을 쏩니다.','020408102040c0'],
 rearLamp:['D','후미등','사격할 때마다 뒤로 위력 35%의 탄환을 추가합니다.','0040607e604000'],
 emberWheel:['A','화염 수차','10번째 사격마다 8방향으로 휘는 화염탄을 발사합니다.','384c9a36926438'],
 linePulse:['B','수평선','5번째 사격마다 좌우로 직각 관통 광선을 쏩니다.','101054fe541010'],
 coldBell:['C','빙하 추','8번째 사격마다 빙결탄을 발사합니다.','10385454107c10'],
 stoneSkip:['D','물수제비','4번째 사격마다 두 번 튕기는 탄환을 쏩니다.','82442810287cca'],
 breachRay:['B','성문 절단기','7번째 사격마다 전방으로 긴 광선을 발사합니다.','8084423e1c0800'],
 starSeed:['C','별의 씨앗','6번째 사격마다 적중 시 파편이 퍼지는 탄환을 발사합니다.','105438fe385410'],
 ...expansion,
 haloShot:['A','해시계','사격마다 6방향으로 퍼지는 작은 별탄.','3c4281bd81423c'],
 fork:['B','갈매기 날개','좌우로 벌어졌다 모이는 탄환 2발.','00422418814224'],
 cannonball:['B','석양의 추','3회마다 느리고 거대한 관통탄 발사.','00386c7c381808'],
 lace:['C','베틀','사격할 때 번갈아 좌우에서 대각선 사격.','81422418182442'],
 coinShot:['C','채굴 탄피','개척자 탄환 명중 시 25% 확률로 광물 4 획득.','3c427a425e423c'],
 kiln:['B','용광로 심장','5회마다 5갈래 불꽃탄으로 적을 태움.','08281c367e5a18'],
 mirrorShot:['C','수면 반사','뒤쪽 양 갈래로 파란 탄환을 발사.','08142a49007e00'],
 duel:['C','쌍포신','정면에 두 줄의 평행탄 추가.','24246666002424'],
 spear:['B','황금 작살','2회마다 사거리 2배의 관통 작살 추가.','061e0e10204080'],
 metronome:['D','엇박자','3회마다 0.25초 후 2배 피해의 후속탄.','183c181824427e'],
 trap:['C','얼음 가루','네 번째 사격에 둔화 산탄 3개 추가.','24663c7e3c6624'],
 helix:['A','극광','나선형 관통탄 두 줄을 발사.','42241824182442'],
 counter:['B','복수의 별','개척자가 피격되면 8방향 반격. 재사용 2초.','5a247e18187e24'],
 thrift:['D','작업 일지','시설을 지을 때 광물 비용 10% 환급. 최대 50%.','7e425a425a427e'],
 convoy:['C','수송 열차','매 공세 시작 시 광물 75와 합금 12를 추가 공급.','007c54547e0024'],
 linkgun:['B','동기화 장치','포탑이 4번째 사격마다 2배 피해.','66425a185a4266'],
 squad:['C','출정 나팔','병영에서 생산된 병력과 기존 병력의 공격력 +25%.','02060e7e0e0602'],
 nest:['A','파편 둥지','개척자 탄환에 맞은 적에서 4방향 파편 발생.','81423c18182481'],
 comet:['C','푸른 꼬리','6회마다 세 방향으로 장거리 광선 발사.','03070c18306040'],
 reserve:['D','예비 탄창','체력이 절반 이하일 때 연사 +70%.','3c24247e5a5a7e'],

 laser:['A','새벽 절단기','사격 시 모든 적을 관통하는 즉발 광선을 함께 발사. 중첩당 광선 피해 65%.','0040037eff4200'],
 guide:['B','나침반','날아가는 탄환을 방향키로 조종. 중첩 시 회전 가속.','18243cdb182418'],
 seeker:['A','추적 나방','탄환이 가까운 적을 추적. 중첩 시 회전 가속.','81425a3c5a4224'],
 giant:['C','초거성','탄환 반경 +4, 피해 +5.','183c7eff7e3c18'],
 back:['D','후방 거울','뒤로 피해 80% 추가 사격.','10247eff7e2410'],
 cross:['B','분기 철도','좌우 직각으로 65% 탄환 발사.','185a3cff3c5a18'],
 nova:['A','백야','네 번째 사격마다 12방향으로 65% 탄막 발사.','994224db244299'],
 burst:['B','연발 래칫','최대 두 발까지 0.09초 간격의 후속탄 추가.','000049db924900'],
 wavegun:['C','파동 발진기','두 개의 굽이치는 보조탄을 발사.','00324c00324c00'],
 ember:['C','불씨','적을 3초간 불태워 초당 6 피해.','081c163e7e6c38'],
 toxin:['C','녹슨 송곳','적을 5초간 부식시켜 초당 4 피해.','3c425aa57e2418'],
 blast:['B','폭발 리벳','적중 지점 반경 50에 45% 추가 범위 피해.','2442187e184224'],
 bounce:['C','고무 탄두','지형에서 한 번 반사되고 잔여 거리가 늘어남.','001122447e4000'],
 returner:['B','갈고리달','최대 거리에서 돌아오며 다시 타격.','1c20604062241c'],
 satellite:['A','위성 편대','발사할 때 회전하는 위성에서도 평행 사격.','1e214599a1827c'],
 sniper:['B','철갑 말뚝','120 거리 이상 날아간 탄환 피해 +80%.','1800187e181818'],
 drillbit:['C','나선촉','관통 +1, 관통한 적마다 피해 +30%.','7e183c18181808'],
 lucky:['D','금빛 동전','탄환마다 20% 확률로 두 배 피해.','3c4299a599423c'],
 fan:['B','부채꼴 탄창','매번 짧은 산탄 4발을 40% 위력으로 발사.','00815a24181818'],
 flare:['C','구조 신호','여섯 번째 사격마다 3배 크기와 피해의 포탄 발사.','183c7e18182442'],
 static:['D','정전기','정지 사격 중 피해 +45%.','00183c7e001818'],
 sprint:['D','주행 발전기','이동 사격 중 55% 위력의 평행탄 추가.','00482412482400'],
 finish:['C','붉은 표식','체력 35% 이하인 적에게 탄환 피해 +80%.','427e5a245a7e42'],
 gravity:['B','특이점','일반 적을 0.35초 동안 속박. 보스 면역.','3c42819981423c'],
 vortex:['B','회전 코일','사격할 때마다 방향이 회전하는 2발 추가.','3c428d95b1423c'],
 needle:['D','은바늘','탄속 +25%, 사거리 +40, 피해 +3.','01020408102040']
};
for(const [key,[tier,name,desc]] of Object.entries(arsenal))modules[key]={tier,name,desc};
combos.push(
 ['태양풍','laser','giant','광선 폭 2배'],
 ['유성우','nova','burst','방사 주기 4회 → 3회'],
 ['산성 폭풍','toxin','ember','부식과 화상이 겹치면 지속 피해 2배'],
 ['산탄 제어','fan','guide','산탄 사거리 2배'],
 ['천체 궤도','vortex','satellite','회전탄 2발 추가'],
 ['반사광','laser','bounce','반대 방향으로 광선 추가'],
 ['차원 균열','blast','gravity','폭발 반경 +30'],
 ['저격수','sniper','needle','장거리 보너스 기준 60으로 감소'],
 ['과부하','static','pulse','정지 사격 시 연사 +50%'],
 ['추격전','seeker','sprint','추적 범위 2배']
);

Object.assign(buildings,{
 clearLand:{name:'개간 키트',cost:500,key:'K',range:0,tool:true,hint:'광물 500 · 바위, 크레바스나 숲을 눌러 주변 3×3칸 개간 · 1회용'},
 heartPlant:{name:'심장 조립소',unique:true,cost:250,wood:70,metal:35,hp:185,range:0,key:'J',hint:'팀당 한 채 · 설치 후 5~10웨이브마다 전원 기계 심장 +1 · 강화 시 내구도 증가'},
 clinic:{name:'의무소',unique:true,cost:120,wood:30,metal:15,hp:165,range:125,key:'C',hint:'팀당 한 채 · 주변 개척자 1명 하트 1칸 회복 · 30초마다, 강화 시 5초 단축'},
 mortar:{name:'박격포',cost:110,metal:20,hp:145,range:225,key:'8',gun:[56,1.85],hint:'반경 55에 폭발 피해'},
 icegun:{name:'빙결탑',cost:75,metal:12,hp:135,range:148,key:'9',gun:[12,.85],hint:'주변 적을 2.5초 둔화'},
 tesla:{name:'전격탑',cost:105,metal:22,hp:145,range:140,key:'0',gun:[27,.86],hint:'근처 적 3기까지 연쇄 감전'},
 rail:{name:'궤도포',cost:135,metal:30,hp:130,range:195,key:'-',gun:[47,2.6],hint:'첫 표적 뒤 최대 2기 관통 · 관통 피해 45%'},
 workshop:{name:'수리소',cost:95,wood:20,hp:140,range:115,key:'=',hint:'주변 시설 1곳을 매초 12 수리 · 팀당 최대 4개'},
 beacon:{name:'중계탑',cost:85,wood:20,hp:120,range:125,key:'V',hint:'주변 포탑 연사 +25% · 최고 단계만 적용'},
 depot:{name:'보급소',cost:75,wood:20,hp:150,range:128,key:'B',hint:'주변 병력 공격력 +30% · 최고 단계만 적용'}
});
buildings.core.gun=[12,.68];
buildings.turret.gun=[22,.45];
buildings.turret.hint='단일 표적 연속 사격';
Object.assign(buildings.mine,{cost:45,wood:10,hint:'기본 평지 +0.55/초 · 광맥 +1.1/초'});
buildings.wall.hint='드래그로 연속 배치 · 개척자 통과 가능';
buildings.barracks.hint='7종 훈련 · 우클릭으로 집결지 지정';
buildings.mill.hint='기본 목재 +0.65/초';
buildings.forge.hint='합금 +0.48/초';
buildings.core.hint='광물 +0.8/초 · 주변 개척자 회복';
Object.assign(troops,{
 doctor:{name:'의무병',price:55,time:7,stats:[65,6,84,110],delay:.85,hint:'자기 우선 · 병력 4초당 5 · 개척자 8초당 0.1칸 누적 · 6회 후 본진 충전'},
 bomber:{name:'척탄병',price:65,time:9,stats:[85,31,63,126],delay:1.3,hint:'반경 47 폭발'},
 lancer:{name:'공성병',price:90,time:12,stats:[145,27,59,100],delay:.92,hint:'적 건물 피해 3배'}
});
troops.guard.hint='받는 피해 35% 감소';
troops.scout.hint='광물 상자 자동 회수';
troops.soldier.hint='저비용 연속 사격';
troops.ranger.hint='장거리 저격';
combos.push(
 ['광산 도시','coinShot','drill','광물 획득 확률 50%'],
 ['점화탄','kiln','ember','불꽃탄 주기 5회 → 3회'],
 ['쌍극성','helix','fork','나선탄 위력 2배'],
 ['비상 포대','reserve','counter','반격 재사용 1초'],
 ['유성 궤도','comet','laser','세 갈래 광선 주기 6회 → 4회'],
 ['증원 작전','convoy','squad','공세마다 목재 30 추가']
);
export const aidRoles={
 warden:'구조 후 동료 무적 5초',chemist:'동료를 체력 ⅔로 구조',
 tracker:'4칸 이내 구조',captain:'구조 재사용 35초',
 builder:'구조 시 가장 가까운 손상 건물 내구도 +100'
};
export const classes={
 weaver:['직조사',120,'색실 쌍탄으로 시작 · 교차 사격 특화'],
 reaper:['월광 사냥꾼',190,'관통 낫으로 시작 · 체력이 절반 이하면 매번 낫 발사'],
 oracle:['관측자',170,'송신기 장착 · 정지 중 자동 조준 주기 단축'],
 pyro:['화공',135,'도화선 장착 · 소이탄을 두 배 자주 발사'],
 nomad:['방랑자',145,'회전 포대 장착 · 이동 중 좌우 동시 사격'],
 wardenX:['쌍성 기사',155,'평행탄 장착 · 5회마다 양쪽 추가 광선'],
 
 hero:['개척자',0,'첫 제재소 무료 · 목재 상자 수량 2배'],
 warden:['수호자',100,'하트 7.5칸 · 본진에서 체력 100%로 1회 부활'],
 tracker:['추적자',140,'사거리 +90 · 가장 가까운 적에게 추가 사격'],
 chemist:['약제사',120,'공세마다 알약 +1 · 알약 사용 시 가속과 연사 효과 동시 발동'],
 builder:['기계공',150,'포탑 연사 +25% · 포탑 내구도 매초 2 회복'],
 captain:['사령관',170,'본진 완성 시 방패병과 보병 합류 · 훈련 속도 +50%p']
};
export const training={soldier:[0,0],guard:[5,5],scout:[5,0],ranger:[10,3],doctor:[6,2],bomber:[0,7],lancer:[10,10]};
export const frontCount=clears=>4+Math.min(4,clears);
combos.push(['영구 동토','icepick','frost','둔화된 적에게 추가 피해 2배'],
 ['벌채반','mulch','spruce','목재 회수량 2배'],['포위망','auger','siegekit','병력의 기지 피해 추가 +60%'],
 ['향유','salt','spring','소모품 무적 시간 +3초'],['비상 소집','nestegg','squad','공세 보병 대신 방패병 배치'],
 ['이중성','iris','laser','홍채 광선이 8방향으로 발사']);

combos.push(...[
 ['색실 폭풍','loom','wavegun','나선탄 4발'],['삭월','sickle','returner','매번 관통 낫 발사'],['낙뢰망','relay','chain','두 적에게 광선'],['화약고','fuse','blast','화염탄 5발'],
 ['쌍궤도','orbit','satellite','회전 포대 동시 발사'],['겹별','duet','echo','매번 평행탄'],['홍련','quasar','laser','광선 5줄'],['산산조각','prismBomb','nest','유리 핵 파편 12개'],
 ['장총열','rivet','lens','산탄 사거리 2배'],['역방향 추적','tide','seeker','후방 탄 고속 유도'],['돌팔매','skip','bounce','도탄 크기 증가'],['지각 붕괴','quakeShot','gravity','충격파 범위 증가'],
 ['산불','wick','ember','매번 불씨 발사'],['급류','spindle','pulse','회전탄 주기 단축'],['뇌관','ricochetX','chain','광선 피해 2배'],['겨울 정원','snowbell','frost','빙결탄 12방향'],
 ['개기일식','eclipseRay','giant','굵은 십자 광선'],['팔방진','compass','cross','8방향 발사'],['상어 이빨','tooth','needle','관통 5회'],['소나기','raincoat','guide','9발 낙하']
]);

// Weapons use the same item pool, icon masks and save keys as ordinary modules.
export const relics={
 novaLance:['A','심홍 축전포','사격을 0.9초 유지하면 관통 광선 6연타. 계속 누르면 재충전. 다중 사격과 연동.','42663c18ff183c'],
 siegeDial:['B','낙뢰 좌표기','사격 방향으로 조준점을 옮기고 떼면 0.45초 뒤 폭발. 재사용 0.75초.','81423c5a3c4281'],
 ionKite:['A','이온 연','사격 방향으로 전기 구체를 조종. 구체와 나를 잇는 전선이 0.21초마다 피해를 줍니다.','182442bd422418'],
 doubleShot:['C','듀얼샷','기본 공격 2줄. 다른 다중 사격과 함께 쓰면 발사선 +1.','24246666662424'],
 tripleShot:['B','트리플샷','기본 공격 3줄. 다른 다중 사격과 함께 쓰면 발사선 +2.','18995a5a5a1818'],
 quadShot:['A','쿼드라샷','기본 공격 4줄. 다른 다중 사격과 함께 쓰면 발사선 +3.','aaeeeeaa444428'],
 ruby:['A','홍련포','적을 꿰뚫는 붉은 광선. 다중 사격의 모든 발사선에 적용.','08183cff3c1808'],
 razor:['B','귀환 단검','기본탄이 적을 관통하고 돌아오는 칼날로 변합니다.','0103070e5c3834'],
 pilot:['A','유체 조종기','방향키나 오른쪽 패드로 접촉 피해를 주는 구체를 직접 이동. 놓으면 위치 유지.','3c42819981423c'],
 bombshell:['B','화산탄','기본탄이 충돌 지점이나 사거리 끝에서 폭발합니다.','0a04387e5a7e3c'],
 mark:['B','유성 조준경','방향키나 오른쪽 패드로 조준점을 이동해 사격. 화산탄과 결합 시 지점 폭격.','18185aff5a1818']
};
for(const [id,def] of Object.entries(relics)){
 const [tier,name,desc]=def;
 arsenal[id]=expansion[id]=def;
 modules[id]={tier,name,desc};
}
export const loadouts=[
 ['polaris31','북극성의 맹세',['iceFork','dawnBell','auroraRing'],'사격 8회마다 조준 방향으로 서리 유도탄 3발'],
 ['nine','구성진',['doubleShot','tripleShot','quadShot'],'사격 9회마다 9방향 관통탄'],
 ['lotus','적련검무',['ruby','razor','pilot'],'사격 4회마다 조종점에서 회전 칼날 8개 방출'],
 ['salvo','낙성 포대',['bombshell','mark','blast'],'세 번째 사격마다 조준점 주변에 추가 폭격 4회'],
 ['swarm','군집 여왕',['satellite','seeker','nest'],'2회마다 추적 벌떼 3기 출격'],
 ['winter','극야',['frost','chain','gravity'],'5회마다 주변 적 1.2초 동결 · 보스는 충격 피해 +50%'],
 ['sun','태양로',['laser','giant','quasar'],'6회마다 8방향 관통 광선']
];
export const equipped=(items,ids)=>ids.every(id=>items[id]>0);
combos.push(
 ['홍련검우','ruby','razor','발사선마다 칼날 3연발'],
 ['금환일식','pilot','ruby','조종 구체가 주기적으로 타격하는 붉은 고리로 변화'],
 ['유성 폭격','mark','bombshell','조준점에 지형을 넘는 시차 폭격'],
 ['쌍홍선','doubleShot','ruby','광선 1줄 추가'],
 ['삼홍선','tripleShot','ruby','광선 2줄 추가'],
 ['사홍선','quadShot','ruby','광선 3줄 추가'],
 ['쌍검','doubleShot','razor','귀환 단검 1줄 추가'],
 ['삼엽날','tripleShot','razor','귀환 단검 2줄 추가'],
 ['사방검','quadShot','razor','귀환 단검 3줄 추가'],
 ['칼날 위성','pilot','razor','조종 구체 주변 칼날 회전 및 타격 반경 증가'],
 ['용암 분출','bombshell','ruby','폭발 지점에서 십자 광선'],
 ['산개 폭탄','bombshell','nest','폭발 시 파편 6개'],
 ['열압력탄','bombshell','blast','폭발 반경 42 → 68'],
 ['집속탄','bombshell','quadShot','포격 3줄 추가'],
 ['귀환 가속','razor','returner','칼날 귀환 피해 2배'],
 ['팽창 핵','pilot','giant','조종 구체 타격 반경 +16'],
 ['집광 렌즈','ruby','giant','홍련포 두께 2배'],
 ['정밀 관측','mark','lens','조준점 이동 속도 40% 증가']
);
combos.push(
 ['패주','drum','nova','천둥 북 충격을 받은 일반 적이 1.6초간 도망칩니다.'],
 ['도깨비불','lure','orbit','5회마다 반딧불 보조탄이 일반 적을 2.4초간 매혹해 동료를 공격시킵니다.'],
 ['단층 파열','hammer','quakeShot','진동추 충격파가 일반 적을 1초간 기절시킵니다.'],
 ['녹슨 장갑','toxin','auger','탄환에 맞으면 4초간 방어력이 감소해 후속 직접 피해가 20% 증가합니다.'],
 ['녹무','toxin','blast','폭발 리벳의 주변 피해도 5초간 부식을 퍼뜨립니다.'],
 ['월광 중계','satellite','laser','위성 편대가 공격력 55%의 관통 광선을 추가 발사합니다.'],
 ['불사조','ember','returner','돌아오는 탄환이 불타며 귀환 피해가 50% 증가합니다.'],
 ['눈꽃 파편','snowbell','split','서리꽃 명중 시 빙결 파편 두 개가 양옆으로 갈라집니다.']
);
for(const [id,tier,name,desc,icon] of [
 ['husk','D','솔방울 탄창','4회마다 뒤로 도탄 2발','18243c5a7e3c18'],
 ['silt','D','비늘 가루','6회마다 감속탄 3발','00814224182442'],
 ['dusk','D','초저녁','5회마다 양옆으로 느린 회전칼','38448282924438'],
 ['tern','C','갈매기 편대','4회마다 좌우에서 교차하는 관통탄','81422418244281'],
 ['cometTail','C','혜성 꼬리','3회마다 화염탄이 시간차로 3발 발사','03070e1c385020'],
 ['plum','C','매화탄','8회마다 휘어지는 꽃잎탄 5발','183cdb7e243c24'],
 ['mirrorIce','B','빙정 거울','6회마다 빙결탄을 전후좌우로 발사','18245a815a2418'],
 ['flareGun','B','신호탄','5회마다 전방 130 지점에 폭격','103810107c3810'],
 ['bladeHalo','A','윤회 바퀴','4회마다 되돌아오는 칼날 8개','7e81a599a5817e'],
 ['polaris','A','북극성','6회마다 6방향 관통 광선','185a3cff3c5a18']
]){
 arsenal[id]=expansion[id]=[tier,name,desc,icon];modules[id]={tier,name,desc};
}

// Optional relics never enter the automatic drops or paid assembly pool.
export const curses=Object.fromEntries([
 ['riftEye','D','깨진 초점','4번째 사격마다 관통탄 5발 추가 · 사거리 −25%','183c7edb7e3c18'],
 ['tilt','D','나사 풀린 총열','연사 +50% · 조준이 좌우로 흔들림','060c1932664c18'],
 ['milkFog','C','백색 포말','연사 4배 · 위력 32%, 불규칙한 산탄','183c7e5a7e663c'],
 ['orbitSaw','C','목 없는 위성','회전 칼날 두 발 추가 · 이동속도 −20%','183e65db53fc18'],
 ['duskCrown','B','침묵의 왕관','공격력 2배 · 연사 −30%','81423c7e5a7e3c'],
 ['shortSun','B','꺼져가는 항성','탄환 반경 +5, 공격력 +80% · 사거리 −40%','4218bd7ebd1842'],
 ['redOath','A','붉은 맹약','공격력 3배 · 피격 피해 2배','66ffdb7e3c1818'],
 ['lastLight','A','마지막 등대','매 3번째 사격에 관통 광선 8개 · 이동속도 −30%','183c5a18ff183c']
].map(([id,tier,name,desc,icon])=>[id,{tier,name,desc,icon}]));

// Each entry pairs a seven-row pixel stamp with its firing rule in volley().
export const breachGear=[
 ['wickPin','D','심지못','3회마다 짧고 빠른 불꽃못 1발','0c183c18181830'],
 ['shuttle','D','북실','짝수 사격마다 좌우 번갈아 관통탄 1발','10482412092408'],
 ['brakeLamp','D','급제동등','정지 중 4회마다 뒤로 감속탄 3발','667e4218244281'],
 ['reedPipe','D','갈대피리','5회마다 빠른 탄과 느린 탄을 같은 방향으로 발사','02162a527e4200'],
 ['seam','C','봉합선','4회마다 양옆에서 중앙으로 꿰뚫는 바늘 4발','81422499244281'],
 ['firewalk','C','불길 발자국','이동 중 3회마다 뒤로 소이탄 2발','2466922424183c'],
 ['hourglassGun','C','모래폭포','6회마다 부채꼴로 시간차 감속탄 7발','7e663c183c5a7e'],
 ['pinWheel','C','바람개비 창','5회마다 회전하는 십자 관통창 4발','0e4c687e163270'],
 ['hailFront','B','진눈깨비','5회마다 빙결탄 2발 뒤에 폭발탄 1발','5a3c7e00244812'],
 ['sunDialGun','B','해시계','3회마다 시계 방향으로 회전하는 양방향 광선','183c529192423c'],
 ['beaconRain','B','융단 신호기','7회마다 전방으로 연속 폭격 3회','10284410284410'],
 ['petalStorm','A','유리 정원','6회마다 적중하면 파편으로 터지는 꽃잎 6발','245a8124815a24'],
 ['coalMoon','D','먹빛 달','3회마다 튕기는 검은 달 1발 · 서리 장착 시 빙결','3c6080c0e2733e'],
 ['veilGun','C','장막의 실','4회마다 갈라졌다 모이는 불꽃 궤적 4줄','81425a24245a81'],
 ['sinkBell','C','침몰종','6회마다 8방향 감속파 · 불씨 장착 시 점화 및 위력 +50%','183c424266ff18'],
 ['riftLance','B','균열 작살','4회마다 관통 광선과 되돌아오는 칼날 2개','183c5a18995a18'],
 ['eclipseGun','A','일식의 눈','5회마다 전방에서 안쪽으로 수렴하는 관통탄 10발','3c4281bd81423c'],
 ['gateAsh','A','열 번째 문','8회마다 5방향 폭발탄과 5방향 빙결탄을 교차 발사','7e425a5a427e99']
];
for(const [i,[id,tier,name,desc,icon]] of breachGear.entries()){
 arsenal[id]=expansion[id]=[tier,name,desc,icon];
 modules[id]={tier,name,desc,abyss:i>=12};
}
export const abyssGear=breachGear.filter(([id])=>modules[id].abyss);
export const signatures={spire47:{tier:'B',name:'빙하의 첨탑',icon:'18185a5a7eff7e',desc:'빙하 길잡이 전용 · 적중 0.22초 뒤 반경 60에 피해 36 · 일반 적 빙결 0.6초, 보스 피해 54 · 재사용 2.6초'},amberSlug:{tier:'C',name:'중량탄',desc:'탄환 피해 +50% · 사격 속도 −25%',icon:'183c3c7e7e3c18'},riftMaker:{tier:'B',name:'균열 생성기',icon:'183c66db663c18',desc:'심연 개척자 전용 · 반경 44 내 최대 6명에게 7 피해 × 4회 · 일반 적 현재 체력 10% 추가 피해 · 재사용 5초'}};
classes.pioneer=['심연 개척자',0,'균열 생성기 하나로 시작 · 적중 지점에 피해 균열 생성'];
export function awardBreach(profile,s){
 if(s.status!=='won'||!(s.trueEnd||s.darkCleared)||s.dark!==10||s.rules.trial||profile.owned.includes('pioneer'))return false;
 profile.owned=[...profile.owned,'pioneer'];
 return true;
}
combos.push(['검은 서리','coalMoon','frost','먹빛 달이 적을 빙결시킵니다.'],['잔불의 종','sinkBell','ember','침몰종의 감속파가 점화하고 위력이 50% 증가합니다.']);

// The preview and the stat calculation use the same multipliers.
const pactLabels={damage:'공격력',rate:'연사',range:'사거리',velocity:'탄속',speed:'이동속도'};
export const pacts=[
 ['rustNail','D','휘어진 대못','3회마다 적 4명을 관통하는 못','083e1c181c0c06',{velocity:.85}],
 ['widowThread','D','과부의 실패','짝수 사격마다 좌우로 굽이치는 실탄','7e243c183c247e',{damage:.9}],
 ['blindSpot','D','등 뒤의 눈','후방으로 빙결탄 추가','004238c7384200',{range:.85}],
 ['ashPipe','D','재떨이','4회마다 짧은 화염 산탄 5발','042810007e663c',{rate:.9}],
 ['bentCoin','D','반쪽짜리 동전','3회마다 4번 튕기는 쌍탄','3c424c4854423c',{speed:.92}],
 ['tinToe','D','양철 구두','', '303030347e427e',{speed:1.27,velocity:.75}],
 ['longFuse','D','젖은 화약','', '1028043c52663c',{range:1.5,rate:.8}],
 ['saltGlass','D','소금 유리','', '7e6246321c180c',{velocity:1.65,damage:.87}],
 ['forkTongue','C','갈라진 혀','사격마다 양쪽에서 휘어 들어오는 독니 2발','814224185a2424',{damage:.78}],
 ['chainedHand','C','수갑 찬 손','2회마다 양옆으로 귀환 칼날','24429966429966',{speed:.85}],
 ['graveMoth','C','무덤나방','4회마다 가장 가까운 적을 향해 매혹탄 3발','8142a57e5a9981',{rate:.85}],
 ['coldWake','C','얼음 장례','이동 사격 2회마다 뒤에 시한 폭탄 설치','18423c5a24667e',{range:.8}],
 ['tollGate','C','통행세','5회마다 좌우에서 쏟아지는 평행 광선 4줄','7e425a5a5a4281',{damage:.8}],
 ['spoolGun','C','녹슨 태엽','4회마다 시간차로 회전하는 전기탄 6발','1c225d514d221c',{velocity:.7}],
 ['dryWell','C','마른 우물','','7e42427e665a42',{damage:1.65,velocity:.65}],
 ['heavyBoot','C','납으로 된 신발','','606060707c7e55',{rate:1.65,speed:.78}],
 ['stillLung','B','멎은 숨','정지 사격마다 전방 관통 광선','18425a5a5a6600',{damage:.76}],
 ['wolfHour','B','늑대의 시간','이동 사격마다 유도 칼날 2개','81c3665a3c1808',{rate:.75}],
 ['lostEcho','B','빈 방의 메아리','이전 사격 위치에서 직전 방향으로 폭발탄','7c445c545e027e',{range:.74}],
 ['blackSnow','B','검은 눈보라','5회마다 12방향 빙결탄을 나선형으로 발사','183c5a995a3c18',{speed:.8}],
 ['stingClock','B','열세 시','13회마다 3중 원형 탄막 39발','3c42519145423c',{damage:.75}],
 ['splinterSun','B','부서진 태양','3회마다 파편을 뿜는 거대 불덩이','81243cdb3c2481',{rate:.77}],
 ['emptyMag','B','빈 탄창','','7e424a424a423c',{rate:2.25,damage:.6}],
 ['redTide','A','홍수의 서약','3회마다 전방을 휩쓰는 붉은 광선 7줄','081c3e7f55aa55',{rate:.68}],
 ['whiteGrave','A','백색 묘지','6회마다 가까운 적 최대 5곳에 시차 폭격','183c187e1818ff',{speed:.75}],
 ['mirrorCourt','A','거울 재판','짝수 사격마다 전방에서 역방향 관통탄 7발','7e425a66665a7e',{damage:.66}],
 ['thornSaint','A','가시 성자','4회마다 돌아오는 파편 칼날 6개','99245aa55a2499',{range:.65}],
 ['stormDebt','A','폭풍의 빚','4회마다 최대 5개 적을 향해 번개 광선','0e1c387c183060',{damage:.72}],
 ['openJaw','A','끝없는 식욕','사격마다 근거리 폭발탄 3발','c3a581005a423c',{range:.55}],
 ['blackHeart','A','검은 맥박','체력 절반 이하에서 공격력 3배','0066dbbd663c18',{rate:.75}]
];
for(const [id,tier,name,effect,icon,stats] of pacts){
 const labels=Object.entries(stats).map(([k,x])=>pactLabels[k]+(x>1?' +':' −')+Math.round(Math.abs(x-1)*100)+'%');
 const benefit=effect||labels.shift();
 curses[id]={tier,name,icon,stats,desc:benefit+' · '+labels.join(', ')};
}
export function pactStats(m,h,stats){
 for(const [id,,,,,mods] of pacts)if(m[id])for(const key in mods)stats[key]*=mods[key];
 if(m.blackHeart&&h.hp<=h.maxHp*.5)stats.damage*=3;
 return stats;
}

export const citadelTiles=20;
export const bossScale=players=>[1,2,3.2,4.5][(players||1)-1]||1;
export const bossTempo=players=>[1.15,1.2,1.25,1.3][(players||1)-1]||1.15;
export const marchWave=rules=>rules?.endless?Infinity:rules?.ultra?30:40;
export const bossInterval=rules=>rules.ultra?5:7;
export function healthFloor(u,time){
 if(u.gateUntil>time||u.wind?.type==='vanish')return u.hp;
 if(u.stage===1)return u.maxHp*.5;
 return u.boss==='flux'&&u.stage===2&&!u.lastStand?u.maxHp*.1:0;
}
export const mutationPressure=rules=>[0,0,0,15,25,35][Math.min(5,rules.clears||0)]||0;
export const bossHealth=rules=>(1+mutationPressure(rules)/100)*bossScale(rules.players)*(rules.ultra?2:rules.beginner?.70:1);
export const creditsAllowed=s=>!!s.trueEnd&&!s.rules.beginner&&(s.rules.clears||0)>=3;
export function hardReward(s){
 if(s.status!=='won'||s.rules.trial||s.rules.beginner)return 0;
 if(s.rules.ultra)return s.darkCleared&&s.dark===10?20000:0;
 return s.rules.superHard&&s.darkCleared&&s.dark===10&&s.afterMask?10000:0;
}

for(const [key,tier,name,desc,icon] of [
 ['rustSeed','D','녹슨 씨앗','세 발마다 작게 튕기는 탄환 한 발','083c7e3c181c08'],
 ['tailFin','D','꼬리 지느러미','이동하면서 두 번 쏠 때마다 후방으로 냉각탄','42665a3c180818'],
 ['bitCrush','D','점멸 핀','5회마다 전방으로 가느다란 관통 광선','040c1e3c783010'],
 ['mintFuse','C','박하 도화선','4회마다 양옆에서 중앙을 향해 화염탄 사격','4281245a241818'],
 ['sunLoop','C','태양 고리','6회마다 여섯 방향으로 도탄 발사','183c42db423c18'],
 ['amberJaw','C','호박 송곳니','정지 사격 3회 주기로 거대 관통탄','81c3e766243c18'],
 ['ghostRail','B','유령 철로','4회마다 좌우 평행 광선 발사','66663cff3c6666'],
 ['polarFan','B','북풍 부채','5회마다 부채꼴로 냉각 관통탄 7발','5492aa7c381008'],
 ['meteorVeil','B','홍련의 장막','7회마다 전방에 일렬로 화염탄 9발','18247eff665a24'],
 ['coronaArc','A','개기일식','4회마다 회전하는 8방향 광선','5a24c399c3245a'],
 ['jadeBloom','A','비취 개화','5회마다 16방향 냉각 도탄','18995aff5a9918'],
 ['novaJaw','A','초신성 파쇄기','3회마다 불타는 대형 관통탄 세 발','42a5db7e3c6618']
]){
 arsenal[key]=expansion[key]=[tier,name,desc,icon];modules[key]={tier,name,desc};
}

export const focusTrees={
 steelEdge:{
  edgeTip:['유리 칼끝','거리 40px 밖 베기 피해 +30%','01020408502040'],
  edgeHone:['연마석','베기 피해 +35%','081020407e3c18'],
  edgeGrip:['경량 손잡이','베기 속도 +25%','060c1830603018'],
  edgeReach:['연장 칼날','베기 거리 +16px','03060c18306040'],
  edgeFan:['회전 검무','베기 각도 +30°','7e814224181818'],
  edgeBoot:['검객의 보법','이동속도 +12%','18183c3c666600']
 },
 furnaceJet:{
  jetCore:['백열 심지','거리 64px 안쪽 분사 피해 +25%','183c5a667e3c18'],
  jetHeat:['고압 연소','화염 피해 +28%','081c143e7e7e3c'],
  jetTank:['보조 연료통','연속 분사 +1초','183c667e7e7e3c'],
  jetCool:['급속 냉각','재장전 시간 ×0.8','245a3cff3c5a24'],
  jetReach:['장거리 노즐','분사 거리 +28px','40207e7f7e2040'],
  jetFan:['확산 밸브','분사 각도 +20°','81422418183c3c']
 }
};
for(const [tree,entries] of Object.entries(focusTrees))for(const [id,[name,desc,icon]] of Object.entries(entries)){
 signatures[id]={tier:'C',tree,name,desc:modules[tree].name+' 전용 · '+desc,icon};
}

classes.drifter=['빙하 길잡이',180,'이동속도 +8% · B급 빙하의 첨탑으로 시작'];
for(const [id,tier,name,desc,icon] of [
 ['iceFork','C','빙결 갈래','4회마다 감속 관통탄 두 발 · 서리와 결합 시 3회마다','8142241818183c'],
 ['dawnBell','B','새벽 종소리','6회마다 회전하는 십자 광선 · 빙결 갈래와 결합 시 대각선 추가','185a3cff3c5a18'],
 ['auroraRing','A','극야의 고리','7회마다 얼음 파편 10발 · 새벽 종소리와 결합 시 두 번 반사','3c4299a599423c']
]){arsenal[id]=expansion[id]=[tier,name,desc,icon];modules[id]={tier,name,desc};}
combos.push(['결빙선','iceFork','frost','갈래 발동 간격 3회'],['북극광','iceFork','dawnBell','대각선 광선 추가'],['잔광','auroraRing','dawnBell','얼음 파편 2회 반사']);
for(const id of ['medic','talon','linkgun','coil','alloy','twin','gear','scope','reactor','drill','timber','heartwood','scrap','magnet']){
 modules[id].support=true;
 if(['A','B'].includes(modules[id].tier))modules[id].tier='C';
 if(arsenal[id])arsenal[id][0]=modules[id].tier;
}
export const winterMods=[
 ['badTube','D','불완전한 총열','매 3회 비스듬한 탄환'],
 ['caseSnow','D','깨진 탄피','매 5회 파편을 터뜨리는 탄환'],
 ['backFlow','C','역류탄','매 4회 돌아오는 관통탄'],
 ['powder32','C','화약 심장','직접 사격으로 일반 적 처치 시 주변 폭발'],
 ['mag32','C','자석탄','매 3회 추적탄'],
 ['saw32','B','절단 톱니','매 3회 휘어지는 톱날 두 개'],
 ['ghost32','B','유령 포신','짝수 사격 시 직전 방향으로 지연 사격'],
 ['gravity32','B','중력 우물','매 5회 적중점으로 일반 적을 당기는 탄환'],
 ['sky32','A','궤도 붕괴','매 4회 위성탄이 좌우로 감기는 삼중탄'],
 ['void32','A','심연의 입','매 5회 흡입 후 지연 폭발'],
 ['horn32','A','종말의 나팔','매 6회 장거리 관통 광선'],
 ['loop32','A','무한 회랑','매 4회 전방에서 교차하는 관통탄 4발'],
 ['hook32','D','갈고리','짝수 사격마다 휘어지는 탄환'],
 ['pin32','D','시침핀','매 4회 가느다란 관통탄'],
 ['toast32','D','불씨 주머니','매 5회 후방 점화탄'],
 ['spark32','C','전선 뭉치','매 4회 적중 시 추가 광선'],
 ['steps32','C','덧신','이동 중 매 3회 측면 사격'],
 ['rail32','B','복선 철도','매 4회 평행 광선 두 줄'],
 ['sat32','C','유성 꼬리','매 5회 시간차 3연발'],
 ['brush32','B','부채붓','매 5회 독성 부채탄 5발'],
 ['skip32','C','징검돌','매 3회 3단 반사탄'],
 ['cross32','B','북두칠성','매 7회 회전하는 일곱 갈래 추적탄'],
 ['ink32','D','먹물통','매 4회 감속탄'],
 ['clock32','B','자정의 종','매 6회 네 방향 관통 톱날'],
 ['perma32','B','영구동토','매 5회 적중 지점에 2초 감속 지대'],
 ['fang32','C','빙하의 송곳니','매 4회 전방 연속 얼음 가시 3개'],
 ['white32','A','백야','매 6회 부채꼴 광선 5줄'],
 ['snow32','C','설원의 심장','직접 사격으로 일반 적 처치 시 얼음 파편 발사'],
 ['pole32','B','극점','매 4회 탄도 양옆으로 휘감기는 서리탄'],
 ['zero32','A','절대영도','8회 충전 후 대형 냉각 광선']
];
winterMods.forEach(([id,tier,name,desc],i)=>{
 const icon=[24,66,36,126,90,60,24].map((v,k)=>(v^((i+1)<<(k%3))).toString(16).padStart(2,'0')).join('');
 const ice=i>=24;
 if(ice)desc='빙하 해금 · '+desc;
 arsenal[id]=expansion[id]=[tier,name,desc,icon];modules[id]={tier,name,desc,ice};
});
for(const [id,tier,name,desc,icon] of [
 ['fizz42','A','폭주 탄산','연사 6배 · 공격력 20% · 탄도가 조금씩 흔들립니다.','2442183c247e7e'],
 ['cocoa42','A','흑당 응축기','사격을 누르고 놓아 발사 · 완충 시 위력 8배의 대형 관통탄.','183c665a66423c'],
 ['zip42','B','지퍼 탄띠','3회마다 두 줄의 교차탄이 표적을 꿰뚫습니다.','81422418244281'],
 ['comet42','B','후발 혜성','4회마다 작은 선행탄 뒤로 폭발탄이 따라갑니다.','01030e1c387870'],
 ['spore42','B','유리 민들레','5회마다 적중 지점에서 흩어지는 유도 씨앗 3발.','245a3c18185838'],
 ['sting42','A','검은 성게','6회마다 전방에 관통 가시 9발을 시간차 발사.','105438fe385410']
]){
 arsenal[id]=expansion[id]=[tier,name,desc,icon];modules[id]={tier,name,desc};
}
// Old inventory keys remain valid, but these no longer drop.
for(const id of ['magnet','kilnwood','mulch','shardsmith','scrap'])modules[id].retired41=true;
for(const [id,name,desc,icon] of [
 ['pike41','전격 송곳','3회마다 직선으로 위력 170% 탄 발사 · 관통 3회, 적중 시 추가 전격','03070e3c183060'],
 ['scout41','매복 드론','3회마다 위력 85% 유도탄 2발을 시차 발사','81425a3c5a4281'],
 ['cleave41','반월 쌍검','4회마다 위력 125%의 휘어지는 관통 칼날 2개','81422418244281'],
 ['shatter41','산호 포탄','4회마다 위력 140% 포탄 · 적중하면 7조각 이상으로 분열','18245a7e5a2418'],
 ['rail41','백금 총열','5회마다 전방에 사거리 1.4배, 위력 240%의 관통 광선','03070f1e3c78c0']
]){
 arsenal[id]=expansion[id]=['B',name,desc,icon];modules[id]={tier:'B',name,desc};
}
// Apply grades before generating the A-tier attack bonus description.
for(const id of ['nova','sunwheel','haloShot','jadeBloom','polaris']){
 modules[id].tier=arsenal[id][0]='B';
}
for(const [id,tier,name,desc,icon] of [
 ['spear39','A','성벽 관통포','3회마다 전방으로 사거리 1.5배, 위력 380%의 관통 광선','0103070e1c3870'],
 ['hunter39','A','매의 표식','4회마다 적을 추적하는 145% 탄 4발을 연속 발사','8142245a241818'],
 ['drill39','A','심판의 말뚝','2회마다 위력 180% 관통탄 발사 · 보스에게 2배 피해','18183c7e18183c'],
 ['twin39','A','쌍성 포신','매번 조준 방향 양옆에 위력 70%의 평행 관통탄 2발','6666ffff666624'],
 ['needle39','B','길잡이 바늘','2회마다 적을 따라 휘어지는 130% 유도탄','0305192141817e'],
 ['frost39','B','서리 올빼미','4회마다 적을 둔화하는 110% 유도탄 2발','81425a3c187e18'],
 ['hound39','B','사냥개의 이빨','5회마다 적을 추적하며 관통하는 90% 탄 3발','8181c366242418']
]){
 arsenal[id]=expansion[id]=[tier,name,desc,icon];
 modules[id]={tier,name,desc};
}
for(const [key,item] of Object.entries(modules))if(item.tier==='A'){
 item.desc+=' · 공격력 +2% (A 일반 모듈 합계 최대 8%)';
 if(arsenal[key])arsenal[key][2]=item.desc;
}
for(const item of Object.values(curses))item.desc+=' · 공격력 +3% (저주 합계 최대 12%)';

for(const [id,tier,name,desc,icon] of [
 ['fin34','D','꼬리날개','이동 중 탄속 +35%','81422418181818'],
 ['coil34','D','잔류 전하','정지 중 사거리 +35','3c42995a24183c'],
 ['step34','C','활주 회로','이동 중 연사 속도 +18%','20427e3c7e4204'],
 ['scope34','C','거리계','사거리 +55 · 탄속 +15%','183c5aff5a3c18'],
 ['rift34','B','균열탄','이동 중 공격력 +25%','7e461c3818627e'],
 ['lock34','B','말뚝 고정쇠','정지 중 연사 속도 +32%','183c187e18183c'],
 ['red34','A','적색 경보','체력 절반 이하에서 이동 속도 +25% · 공격력 +40%','183c7edbff1818'],
 ['zero34','A','무중력 탄창','탄속 +65% · 사거리 +90','3c42a599a5423c'],
 ['dual34','S','이중 시계','이동 중 연사 속도 +60% · 정지 중 공격력 +70%','7e663c183c667e'],
 ['echo34','S','유리 심장','체력 절반 초과 시 공격력 +55% · 그 외에는 연사 속도 +80%','66ffdbff7e3c18'],
 ['aim33','B','유리 조준경','전장의 빈 곳을 누른 채 마우스나 터치로 조준·연사. 건설과 부대 선택 우선','185a3cff3c5a18'],
 ['wisp33','C','우윳빛 유령','플레이어 옆에서 가까운 적에게 작은 관통탄 발사','3c7edbff7e5a42'],
 ['dew33','C','물방울 꼬리','이동한 자리에 서리 웅덩이를 남겨 적을 둔화','08183c7e665a3c'],
 ['mask33','B','변덕쟁이 가면','4초마다 추적탄, 불꽃, 파편 사격으로 변신','4281ffdb7e2418'],
 ['kite33','B','초승 연','좌우에서 번갈아 적을 관통하는 활시위탄 발사','183c7edb7e1814'],
 ['fly33','S','초능력 파리','주변 적탄을 요격. 3발마다 1.6초 휴식 · 광선과 지면 공격은 방어 불가','66815a3c5a2418']
]){arsenal[id]=expansion[id]=[tier,name,desc,icon];modules[id]={tier,name,desc};}
