import {winterKit,assistWing} from './wing.js';
import {monarchs,crownBoss,throneStep,weather,siege,invasion,crossGate,nightSiege,bossStages} from './frontier.js';
import {fieldStats,starterMods} from './outpost.js';
import {drive54,cast54,spells54,ageEffects,localTargets,inflict,slowFactor,shards,advance,manualWeapons,volley,hostile,enemyFire} from './combat.js';
import {nextStep} from './routes.js';
import {focusTrees,healthFloor,signatures,marchWave,citadelTiles,pactStats,curses,relics,loadouts,equipped,expansion,training,frontCount,arsenal,size,width,height,index,inMap,terrainAt,generateMap,buildings,tiles,modules,resources,combos,troops,dimensions,wildMap} from './data.js';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cell=(value)=>Math.floor(value/size);
const center=(value)=>value*size+size/2;
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

const salvagers=['boneThrow','boneBlade','rotSpit','rotRush'];
const economyTarget=u=>['mine','mill','forge'].includes(u.type);
function rebuildRuins(b){
 const s=b.state,sites=(s.ruins||[]).filter(u=>!b.byCell.has(index(cell(u.x),cell(u.y)))&&!s.buildings.some(v=>distance(v,u)<96));
 let count=0;
 for(let i=Math.ceil(sites.length/2);i>0;i--){
   const [u]=sites.splice(Math.floor(b.random()*sites.length),1);
   const hp=Math.ceil(u.maxHp*.35);
   s.bases.push({...u,type:'outpost',rebuilt:true,hp,maxHp:hp,reinforce:0});count++;
 }
 if(count){b.grid();b.floatText(s.hero,'망자의 전초기지 '+count+'곳 재건','#bbff99');}
 s.ruins=[];
}
function scavengerRush(b,home,wave){
 const s=b.state;
 s.next=s.time+12;s.sweepUntil=s.next;s.vote=null;s.restUntil=0;
 const groups=16,amount=2+(s.others?.length||0)+Number(!!(s.rules.superHard||s.rules.ultra))+Number(!!s.rules.double)-Number(!!s.rules.beginner);
 for(let j=0;j<groups;j++){
   for(let tries=0;tries<40;tries++){
     const x=1+Math.floor(b.random()*(width-2)),y=1+Math.floor(b.random()*(height-2));
     const spot={x:center(x),y:center(y)};
     if(!b.passable(x,y)||b.field(cell(home.x),cell(home.y),true)[index(x,y)]<0||distance(spot,home)<315||distance(spot,home)>760||
       [s.hero,...(s.others||[]),...s.buildings,...s.bases].some(v=>distance(v,spot)<165))continue;
     for(let i=0;i<amount;i++){s.pending.push({home:spot,wave,type:'cleaner',i,at:s.time+j*.75});s.lastCount++}
     break;
   }
 }
}
const aggroRadius={runner:134,heavy:126,raider:108,caster:164,sniperBot:192};
// Fade the opening aid out over waves 11–20. Keep club trials comparable.
const openingAid=s=>s.rules.trial?0:clamp((20-s.wave)/10,0,1);
const heartLimit=240;
function capHearts(h){
  h.maxHp=Math.min(heartLimit,h.maxHp);
  h.hp=Math.min(h.hp,h.maxHp);
  h.machine=Math.min(h.machine||0,heartLimit-h.maxHp);
}
function merchantPrice(wave,id){
  const price=wave<=21?5000:wave<=42?20000:50000;
  return price*({A:100,B:60,C:30,D:15})[modules[id].tier]/100;
}

export class Battle {
  constructor(saved,options={}){
    dimensions(saved?(saved.cols||48):(options.wide?96:72));
    let seed=options.trial?73125:0;
    const rng=()=>options.trial?((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296):Math.random();
    this.map=saved?(saved.land||generateMap()):wildMap(rng);
    if(!saved&&options.region==='ice'){
      for(let y=3;y<height-2;y++)for(let x=17;x<width-4;x+=18){
        const ridge=x+Math.round(2*Math.sin(y*.38));
        if(y%10>=3&&y%10<=8&&ridge%10>1){
          this.map[index(ridge,y)]=1;
          if(y%4===0)this.map[index(ridge+1,y)]=4;
        }
      }
    }
    this.routeCache=new Map();
    this.byCell=new Map();
    this.effects=[];
    this.shots=[];
    this.visible=new Uint8Array(width*height);
    this.state=saved??{
      time:0,ore:300,next:80,wave:0,id:1,status:'playing',built:false,items:{},seen:Array(width*height).fill(0),
      hero:{x:center(9),y:center(16),hp:100,maxHp:100,cool:0,id:0,type:'hero'},
      buildings:[],friends:[],enemies:[],
      bases:[{id:-1,x:center(32),y:center(12),hp:680,maxHp:680,type:'outpost'},
        {id:-3,x:center(20),y:center(28),hp:540,maxHp:540,type:'outpost'},
        {id:-2,x:center(43),y:center(16),hp:2100,maxHp:2100,type:'enemycore'}],
      drops:[[12,18,'wood'],[7,13,'metal'],[14,10,'ore'],[18,9,'metal'],[18,21,'wood'],
        [6,20,'ore'],[26,16,'metal'],[31,21,'ore'],[39,13,'wood'],[16,26,'metal']]
        .map(([x,y,resource])=>({x:center(x),y:center(y),resource}))
    };
    const s=this.state;
    s.rules??=options;
    // Legacy runs retain their already acquired lance and class skill.
    if(saved&&!s.rules.trial&&!s.hero.focus&&s.hero.role==='drifter')s.items.spire47=1;
    if(saved&&!s.hero.focus&&s.hero.role==='pioneer'&&!s.items.riftMaker)s.items.riftMaker=1;
    if(s.rules.beginner||s.rules.trial){s.rules.ultra=false;s.rules.superHard=false;}
    else if(s.rules.ultra)s.rules.superHard=false;
    if(!saved&&!options.trial&&options.clears>=2){
      const bag=['공세 증가','정비 시간 절반','미니맵 봉인','체력 숨김','적 기지 증가'];
      s.rules.hexes=[];
      for(let i=0;i<(options.clears>=4?2:1);i++)s.rules.hexes.push(...bag.splice(Math.floor(rng()*bag.length),1));
      if(s.rules.hexes.includes('체력 숨김'))s.rules.blind=true;
      if(s.rules.hexes.includes('미니맵 봉인'))s.rules.noMap=true;
    }
    if(!saved&&options.relaxed&&!options.trial)s.next=120;
    s.bolts??=[];
    s.metrics??={queries:0,ms:0,nodes:0,steps:0,found:0,changes:0,frames:0,elapsed:0,spent:0};
    s.seed??=1745;
    this.random=()=>s.rules.trial?((s.seed=Math.imul(s.seed,1664525)+1013904223>>>0)/4294967296):Math.random();
    if(options.trial&&!saved){s.next=35;s.ore=300;s.metal=70;}
    s.cols=width;
    s.land=this.map;
    s.pocket??=[];
    s.effectsUntil??={};
    for(const b of s.buildings)b.queue=b.queue.map(q=>typeof q==='number'?{type:'soldier',left:q}:q);
    if(saved&&s.friends.length>300)s.friends.length=300;
    if(!saved){
      const rand=n=>Math.floor(rng()*n);
      const slots=[[30+rand(9),6+rand(6)],[16+rand(10),height-8],[width-7,Math.floor(height/2)+rand(7)]];
      if(!s.rules.trial){
        const rank=options.clears||0;
        const extra=2*((options.players||1)-1);
        slots.length=0;
        const count=frontCount(rank)+extra+1+(options.hexes?.includes('적 기지 증가')?2:0);
        // Shuffle the entire interior. The first site is in the far quarter.
        const candidates=[];
        for(let y=3;y<height-3;y++)for(let x=3;x<width-3;x++){
          if(Math.hypot(x-9,y-16)<17||s.drops.some(v=>distance(v,{x:center(x),y:center(y)})<96))continue;
          candidates.push([x,y]);
        }
        for(let i=candidates.length-1;i>0;i--){
          const k=rand(i+1);
          [candidates[i],candidates[k]]=[candidates[k],candidates[i]];
        }
        slots.push(candidates.find(([x])=>x>=width*.75));
        for(const gap of [11,8,6])for(const pos of candidates){
          if(slots.length===count)break;
          if(slots.every(([x,y])=>Math.hypot(pos[0]-x,pos[1]-y)>=gap))slots.push(pos);
        }
        while(s.bases.length<count)s.bases.push({id:-s.bases.length-1,type:'outpost'});
        s.randomSites=true;
        if(options.beginner){s.ore+=200;s.next=120;s.deadline=45;}
        for(const base of s.bases){
          const main=base.id===-2;
          base.hp=base.maxHp=Math.round((main?5200:1450)*(1+.13*rank)*(1+.09*extra));
          base.reinforce=0;
        }
      }
      s.bases.forEach((base,i)=>{
        const [x,y]=slots[i];
        base.x=center(x);base.y=center(y);
        for(let j=y-2;j<=y+2;j++)for(let k=x-2;k<=x+2;k++)this.map[index(k,j)]=0;
        for(let k=x;k>=x-x%10;k--)this.map[index(k,y)]=0;
        if(!options.trial&&(options.clears||options.coop)){
          const corridor=y<16?10:Math.floor((height-1)/10)*10;
          for(let v=Math.min(y,corridor);v<=Math.max(y,corridor);v++)this.map[index(x+1,v)]=0;
        }
      });
      if(s.randomSites)this.locateCitadel(s.hero);
      for(let i=0;i<width/4;i++)s.drops.push({x:center(rand(width-2)+1),y:center(rand(height-2)+1),resource:['ore','wood','metal'][i%3]});
      s.drops=s.drops.filter((d,i)=>i<10||(distance(d,s.hero)>180&&!s.bases.some(base=>distance(base,d)<60)));
      for(const d of s.drops){
        const x=cell(d.x),y=cell(d.y);
        for(let k=x;k>=x-x%10;k--)this.map[index(k,y)]=0;
      }
      const visited=new Set([index(9,16)]);
      const open=[[9,16]];
      for(let i=0;i<open.length;i++){
        const [a,b]=open[i];
        for(const [dx,dy] of directions){
          const x=a+dx,y=b+dy,k=index(x,y);
          if(!visited.has(k)&&this.ground(x,y)){visited.add(k);open.push([x,y]);}
        }
      }
      for(let i=0;i<this.map.length;i++)if(!visited.has(i)&&[0,4,5].includes(this.map[i]))this.map[i]=2;
      this.specialist({role:options.role},s.items);
      s.hero.training45=options.training45;s.hero.skin=options.skin;s.hero.pet=options.pet;s.hero.winter=options.winter;s.hero.winter2=options.winter2;s.hero.gearBoost2=options.gearBoost2;s.hero.gearBoost=options.gearBoost;s.hero.petBoost=options.petBoost;
      s.hero.iceOpen=!!options.iceOpen;s.hero.abyss=!!options.abyss;
      s.hero.role=options.role||'hero';
      if(!options.trial)for(const k of ['job','weapon','badge','trait','evolved'])s.hero[k]=options[k];
      if(options.role==='chemist')s.pocket.push('알약');
      if(options.role==='warden')s.hero.revive=1;
      s.freeMill=!options.trial&&s.hero.role==='hero';
      if(options.role==='warden')s.hero.hp=s.hero.maxHp=150;
    }
    // Keep old saves and item stats in HP units. One half-heart is 10 HP.
    for(const h of [s.hero,...(s.others||[])]){
      h.maxHp=Math.ceil(h.maxHp/10)*10;
      h.hp=Math.ceil(h.hp/10)*10;
      capHearts(h);
    }
    delete s.nextHeart;
    if(s.wave>70)s.market=null;
    if(s.market)for(const offer of s.market.offers)if(!offer.sold)offer.cost=merchantPrice(s.wave,offer.id)*(s.rules.coop?1:2);
    for(const base of s.bases)if(base.boss)base.home??={x:base.x,y:base.y};
    if(saved&&!s.rules.trial)for(const u of s.bases.concat(s.enemies)){
      if(u.boss&&(u.id===-2||u.march)&&!u.finalForm&&s.dark==null){
        u.finalForm=true;u.stage=1;
        if(u.hp<u.maxHp/2)u.stage=2;
      }
    }
    s.wood??=120;
    s.metal??=70;
    s.deadline??=s.time+25;
    s.pending??=[];
    s.unresolved??=[];
    s.rewards??=[];
    s.kills??=0;
    s.caches??=[];
    for(const [i,d] of s.drops.entries()){
      if(d.part)continue;
      d.resource??=['wood','metal','ore'][i%3];
      delete d.item;
    }
    this.grid();
    this.reveal();
    if(!saved&&!options.trial&&!options.coop)this.weaponGift();
  }
  weaponGift(){
    const start=this.state.rules.coop?this.state.hero.start34:this.state.rules.start34;
    if(Object.hasOwn(modules,start)&&!this.state.rules.trial)this.takeItem({id:start,reason:'고아모듈'});
    const id=starterMods[this.state.hero.weapon];
    if(typeof id==='string')this.takeItem({id,reason:'전용무기'});
  }
  specialist(h,items){
    const gift={drifter:'spire47',pioneer:'riftMaker',weaver:'loom',reaper:'sickle',oracle:'relay',pyro:'fuse',nomad:'orbit',wardenX:'duet'}[h.role];
    if(gift)items[gift]=1;
  }
  floatText(unit,label,color='#fff4bd'){
    if(this.effects.length<240)this.effects.push({kind:'text',x:unit.x,y:unit.y,label,color,life:.75});
  }
  grid(){
    this.byCell.clear();
    this.routeCache.clear();this.walkMask=this.staticSight=null;
    for(const b of [...this.state.buildings,...this.state.bases])if(!b.boss)this.byCell.set(index(cell(b.x),cell(b.y)),b);
  }
  ground(x,y){const t=terrainAt(this.map,x,y);return t===0||t===4||t===5;}
  price(type){
    if(buildings[type].tool)return buildings[type].cost;
    if(type==='mill'&&this.state.freeMill)return 0;
    return Math.ceil(buildings[type].cost*(1-Math.min(.5,.1*(this.state.items.thrift||0))));
  }
  upgradePrice(b){
    if(b.type==='mine'||b.type==='mill')return {cost:(b.type==='mine'?65:50)*b.level,wood:10*b.level,metal:5*b.level};
    const wall=b.type==='wall';
    return {cost:buildings[b.type].cost,wood:wall?3:6*b.level,metal:wall?b.level-1:(buildings[b.type].gun?5:2)*b.level};
  }
  canPay(price){
    return this.state.ore>=price.cost&&this.state.wood>=price.wood&&this.state.metal>=price.metal;
  }
  restricted(type,x,y){
    if(this.state.rules.trial||buildings[type]?.tool)return false;
    const arena=this.state.throne;
    if(arena&&distance(arena,{x:center(x),y:center(y)})<(buildings[type]?.gun?384:194))return true;
    const p={x:center(x),y:center(y)},gun=type==='core'||buildings[type]?.gun;
    return this.state.bases.some(v=>{
      const home=v.home||v,r=size*(gun?(v.id===-2?citadelTiles:9):(v.id===-2?10:3));
      return v.hp>0&&(home.x-p.x)**2+(home.y-p.y)**2<=r*r;
    });
  }
  sites(){
    // Share the occupancy mask across preview tiles. The server still checks
    // the exact current occupants on every build command.
    const s=this.state,blocked=this.occupied??=new Uint8Array(width*height);
    blocked.fill(0);
    for(const group of [[s.hero],s.others||[],s.friends,s.enemies,s.drops])for(const u of group){
      for(let x=cell(u.x-1);x<=cell(u.x+1);x++)for(let y=cell(u.y-1);y<=cell(u.y+1);y++){
        if(inMap(x,y)&&(center(x)-u.x)**2+(center(y)-u.y)**2<289)blocked[index(x,y)]=1;
      }
    }
    return {blocked,core:s.buildings.find(v=>v.type==='core')};
  }
  canBuild(type,x,y,sites){
    const s=this.state,b=buildings[type];
    if(s.throne?.troops!=null)return '최후의 전투 중에는 건설할 수 없습니다';
    if(!b||!inMap(x,y))return '지도 밖입니다';

    if(this.restricted(type,x,y))return '적 기지 방어 구역 · 빨간 칸에는 설치할 수 없습니다';
    if(b.tool){
      if(![tiles.rock,tiles.forest,tiles.crevasse].includes(this.map[index(x,y)]))return '바위, 숲, 크레바스를 선택하세요';
    }else if(!this.ground(x,y)||this.byCell.has(index(x,y)))return '설치할 수 없는 지형';
    const p={x:center(x),y:center(y)};
    if(sites?sites.blocked[index(x,y)]:[s.hero,...(s.others||[]),...s.friends,...s.enemies,...s.drops].some(u=>distance(u,p)<17))return '설치 위치에 유닛 또는 보급품이 있습니다';
    if(type==='workshop'&&s.buildings.filter(v=>v.type==='workshop'&&v.hp>0).length>=4)return '수리소는 팀당 최대 4개까지 설치할 수 있습니다';
    if(b.unique&&s.buildings.some(v=>v.type===type))return b.name+'는 팀당 한 채만 설치할 수 있습니다';
    if(type==='core'&&s.built)return '본진은 한 곳에만 건설할 수 있습니다';
    if(type!=='core'&&!s.built)return '본진을 먼저 건설하세요';
    if(!this.visible[index(x,y)]||distance(s.hero,p)>=240&&!(sites?sites.core&&distance(sites.core,p)<240:s.buildings.some(u=>u.type==='core'&&distance(u,p)<240)))return '개척자나 본진 가까이에 건설하세요';

    if(b.wood>s.wood)return '목재가 부족합니다';
    if(b.metal>s.metal)return '합금이 부족합니다';
    return s.ore<this.price(type)?'광물이 부족합니다':'';
  }
  locateCitadel(home){
    const bases=this.state.bases,main=bases.find(v=>v.id===-2);
    if(!main||main.boss||!bases.length)return;
    const far=bases.reduce((a,b)=>distance(a,home)>=distance(b,home)?a:b);
    if(main!==far)[main.x,main.y,far.x,far.y]=[far.x,far.y,main.x,main.y];
  }
  build(type,x,y){
    const error=this.canBuild(type,x,y);
    if(error)return error;
    const def=buildings[type],s=this.state;
    const price=this.price(type);
    if(type==='mill')s.freeMill=false;
    s.ore-=price;s.metrics.spent+=price;
    s.wood-=def.wood??0;
    s.metal-=def.metal??0;
    if(def.tool){
      for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){
        const k=index(i,j);
        if(!inMap(i,j)||![tiles.rock,tiles.forest,tiles.crevasse].includes(this.map[k]))continue;
        this.map[k]=tiles.plain;
        this.effects.push({kind:'debris',x:center(i),y:center(j),life:.75});
      }
      s.landRev=(s.landRev||0)+1;
      this.grid();return '';
    }
    s.buildings.push({owner:s.hero.id,id:s.id++,paid:price,type,x:center(x),y:center(y),hp:def.hp,maxHp:def.hp,level:1,cool:0,damage:0,queue:[]});
    if(s.rules.beginner&&['core','wall'].includes(type)){
      const u=s.buildings.at(-1);u.hp=u.maxHp=Math.ceil(u.maxHp*1.5);
    }
    if(type==='core'){
      if(s.randomSites)this.locateCitadel(s.buildings.at(-1));
      s.built=true;
      if(s.hero.role==='captain'){
        this.spawn(s.buildings.at(-1),'friends','guard');
        this.spawn(s.buildings.at(-1),'friends','soldier',1);
      }
    }
    const built=s.buildings.at(-1);
    if(type==='heartPlant')built.grantWave=s.wave+5+Math.floor(this.random()*6);
    if(type==='mine'||type==='mill')this.floatText(built,'+'+this.productionRate(built).toFixed(2)+'/초');
    this.grid();
    this.effects.push({kind:'ring',x:center(x),y:center(y),life:.6});
    return '';
  }
  wallQuote(ids){
    const walls=this.state.buildings.filter(u=>u.type==='wall'&&u.hp>0&&u.level<5&&ids.has(u.id));
    const price={cost:0,wood:0,metal:0};
    for(const u of walls){
      const one=this.upgradePrice(u);
      for(const k in price)price[k]+=one[k];
    }
    return {walls,price};
  }
  improveWalls(rows){
    if(!Array.isArray(rows)||!rows.length||rows.length>200||!rows.every(r=>Array.isArray(r)&&r.length===2&&Number.isSafeInteger(r[0])&&Number.isInteger(r[1])))return '방벽을 1~200칸 선택하세요';
    const wanted=new Map(rows),{walls,price}=this.wallQuote(wanted);
    if(walls.length!==rows.length||walls.some(u=>wanted.get(u.id)!==u.level))return '방벽 상태가 바뀌었습니다. 다시 선택하세요';
    if(!this.canPay(price))return '강화 자원이 부족합니다';
    for(const wall of walls)this.upgrade(wall);
    return '방벽 '+walls.length+'칸 강화 완료';
  }
  upgrade(b){
    if(this.state.throne?.troops!=null)return false;
    const price=this.upgradePrice(b),{cost,wood,metal}=price;
    if(b.level>=(b.type==="wall"?5:3)||!this.canPay(price))return false;
    this.state.wood-=wood;this.state.metal-=metal;
    this.state.ore-=cost;this.state.metrics.spent+=cost;
    b.level++;
    this.floatText(b,'Lv.'+b.level,'#86ffe3');
    const gain=Math.round(buildings[b.type].hp*.45);
    b.maxHp+=gain;b.hp+=gain;
    return true;
  }
  repair(b){
    const s=this.state;
    if(s.ore<10||b.hp>=b.maxHp||b.hp<=0||s.hero.hp<=0||s.hero.repairAt>s.time+1e-8)return false;
    s.hero.repairAt=s.time+.5;
    const heal=90+55*(this.state.items.signal||0);
    this.floatText(b,'+'+Math.ceil(Math.min(heal,b.maxHp-b.hp)),'#84f7bd');
    this.state.ore-=10;this.state.metrics.spent+=10;b.hp=Math.min(b.maxHp,b.hp+heal);
    return true;
  }
  armySize(){
    return this.state.buildings.reduce((n,b)=>n+(b.type==='barracks'&&b.hp>0?b.queue.length:0),this.state.friends.length);
  }
  queue(b,type='soldier'){
    const def=troops[type];
    const [wood,metal]=training[type]||[];
    if(this.armySize()>=300||!def||b.type!=='barracks'||!this.canPay({cost:def.price,wood,metal})||b.queue.length>=6)return false;
    this.state.wood-=wood;this.state.metal-=metal;
    this.state.ore-=def.price;this.state.metrics.spent+=def.price;
    b.queue.push({owner:this.state.hero.id,type,left:def.time,wood,metal});
    return true;
  }
  use(){
    const s=this.state,kind=s.pocket.shift();
    if(!kind)return '보관함이 비었습니다';
    const roll=Math.floor(this.random()*3);
    if(s.items.salt)s.hero.safe=s.time+(s.items.spring?7:4)*s.items.salt;
    if(kind==='알약'&&s.hero.role==='chemist'){
      s.effectsUntil.fast=Math.max(s.time,s.effectsUntil.fast||0)+18;
      s.effectsUntil.rapid=Math.max(s.time,s.effectsUntil.rapid||0)+15;
      return '약제사 · 이동 가속 18초 + 연사 2배 15초';
    }
    if(kind==='알약'){
      const h=s.hero;let k=Math.floor(this.random()*15);
      if(k===4&&this.random()>=.30)k=8;
      if(k===14){s.effectsUntil.mono=s.time+15;return '무채색 · 15초간 흑백 화면'}
      if(k===11){s.effectsUntil.pixel=s.time+15;return '화면 깨짐 · 15초';}
      if(k===12){s.effectsUntil.babel=s.time+15;return '바벨 · 언어 혼선 15초';}
      if(k===13){h.safe=Math.max(h.safe||0,s.time+3);return '위상 이동 · 3초 무적';}
      if(k<8){
        const sign=k<4?1:-1;

        const stat=k%4,key=['maxHp','haste','reachPlus','stridePlus'][stat],step=[20,12,30,10][stat];
        const old=h[key]||0;
        h[key]=Math.max([40,-55,-90,-50][stat],old+sign*step);
        if(!stat){
          h.maxHp=Math.min(h.maxHp,heartLimit);
          if(h.hp>0)h.hp=Math.max(10,Math.min(h.maxHp,h.hp+h[key]-old));
          capHearts(h);
          return '최대 하트 '+(sign>0?'+':'')+(h[key]-old)/20+'칸 · 이번 작전';
        }
        return ['최대 체력','공격 속도','사거리','이동 속도'][stat]+' '+(sign>0?'+':'')+(h[key]-old)+(stat%2?'%':'')+' · 이번 작전';
      }
      if(!roll){
        const heal=Math.min(40,s.hero.maxHp-s.hero.hp);
        this.healHero(s.hero,heal);return '하트 회복 +'+heal/20;
      }
      if(roll===1){s.effectsUntil.fast=s.time+18;return '18초간 이동 속도 +50%';}
      s.effectsUntil.rapid=s.time+15;return '15초간 연사 속도 2배';
    }
    if(!roll){s.metal+=this.share(25);return '합금 +'+this.share(25);}
    if(roll===1){s.ore+=this.share(85);return '광물 +'+this.share(85);}
    for(const b of s.buildings)b.hp=Math.min(b.maxHp,b.hp+65);
    return '전 시설 내구도 +65';
  }
  nearbyPart(){
    return this.state.drops.find(d=>d.part&&distance(this.state.hero,d)<43);
  }
  demolish(b){
    if(b.type==='core')return;
    this.state.buildings=this.state.buildings.filter(u=>u!==b);
    this.state.ore+=Math.floor((b.paid??buildings[b.type].cost)*.35);
    this.grid();
  }
  bundle(d){
    return this.share(Math.floor(({ore:45,wood:30,metal:22})[d.resource]*(d.resource==='wood'&&this.state.hero.role==='hero'?2:1)*(1+.5*(this.state.items.magnet??0))));
  }
  pool(shared=false){
    const s=this.state;
    const unlocked=s.hero.abyss&&(!shared||!s.others?.some(h=>!h.abyss));
    return Object.keys(modules).filter(k=>!modules[k].retired41&&(s.rules.trial?!expansion[k]:(unlocked||!modules[k].abyss)&&(!modules[k].ice||s.hero.iceOpen&&(!shared||!s.others?.some(h=>!h.iceOpen)))));
  }
  reward(reason){
    if(this.state.hero.focus&&!this.state.others?.some(h=>!h.focus))return;
    const s=this.state;
    const roll=this.random();
    const tier=roll<.05?'A':roll<.13?'B':roll<.42?'C':roll>=.999&&!s.rules.trial?'S':'D';
    const pool=this.pool(true).filter(id=>modules[id].tier===tier);
    const id=pool[Math.floor(this.random()*pool.length)];
    const origin=s.buildings.find(b=>b.type==='core')??s.hero;
    s.caches.push({id,reason,x:origin.x,y:origin.y});
  }
  cache(){
    if(this.state.hero.focus||this.state.hero.pendingFocus)return null;
    return this.state.caches.find(c=>distance(c,this.state.hero)<60);
  }
  takeItem(cache){
    const s=this.state,id=cache.id;
    if(s.caches.includes(cache))s.caches.splice(s.caches.indexOf(cache),1);
    if(Object.hasOwn(focusTrees,id)){
      if(s.hero.focus||s.hero.pendingFocus)return '이미 전용무기를 선택 중입니다';
      s.hero.pendingFocus=id;return '장착 여부를 선택하세요';
    }
    if(s.hero.focus&&signatures[id]?.tree!==s.hero.focus)return '전용 모듈만 사용할 수 있습니다';
    if(signatures[id]?.tree&&signatures[id].tree!==s.hero.focus)return '먼저 해당 무기를 장착하세요';
    if(id==='heart'){s.hero.heartBonus=(s.hero.heartBonus||0)+Math.min(40,heartLimit-s.hero.maxHp);s.hero.maxHp+=40;if(s.hero.hp>0)s.hero.hp+=40;capHearts(s.hero);}
    s.items[id]=(s.items[id]??0)+1;
    const completed=loadouts.filter(([, ,ids])=>ids.includes(id)&&s.items[id]===1&&equipped(s.items,ids));
    s.rewards.push({id,reason:cache.reason,formed:completed.map(v=>v[1]).join(' · ')});
    if(completed.length)this.floatText(s.hero,completed[0][1]+' 완성','#ffdb73');
    return (modules[id]||curses[id]||signatures[id]).name+' 획득';
  }
  openMarket(){
    const s=this.state,base=s.buildings.find(v=>v.type==='core');
    if(!base||s.rules.trial||!s.wave||s.wave%7||s.wave>70||s.market?.wave===s.wave)return;
    const offers=[],all=this.pool(true);
    const pickOne=source=>{
      const ids=[...new Set(source)].filter(id=>!offers.some(v=>v.id===id));
      if(!ids.length)return;
      const fresh=ids.filter(id=>inventories.every(m=>!m[id]));
      const pool=fresh.length?fresh:ids;
      const id=pool[Math.floor(this.random()*pool.length)];
      offers.push({id,cost:merchantPrice(s.wave,id)*(s.rules.coop?1:2),sold:false});
    };
    const inventories=[s.items,...(this.teamItems?.()||[])];
    const needed=inventories.flatMap(m=>loadouts.map(([, ,ids])=>ids.filter(id=>!m[id]))).filter(arr=>arr.length&&arr.length<3).sort((a,b)=>a.length-b.length);
    for(const miss of needed){if(offers.length===2)break;pickOne(miss);}
    const special=Object.keys(relics);
    while(offers.length<3)pickOne(special);
    pickOne(all.filter(id=>modules[id].tier==='A'));
    pickOne(all);
    s.market={wave:s.wave,x:base.x+26,y:base.y-19,offers};
  }
  trading(){
    if(this.state.hero.focus)return false;
    const s=this.state;
    return !!(s.wave<=70&&s.market&&s.market.wave===s.wave&&s.status==='playing'&&s.time<s.next&&s.restUntil>s.time);
  }
  purchase(wave,slot){
    if(this.state.hero.focus||this.state.hero.pendingFocus)return '전용 무장 선택 중에는 일반 모듈을 구매할 수 없습니다';
    const s=this.state;
    if(!this.trading()||s.wave!==wave||!Number.isInteger(slot))return '상인이 떠났습니다';
    const offer=s.market.offers[slot];
    if(!offer||offer.sold)return '이미 판매된 물품입니다';
    if(s.hero.hp<=0)return '부활 후 구매할 수 있습니다';
    if(s.ore<offer.cost)return '광물이 부족합니다';
    offer.sold=true;
    s.ore-=offer.cost;s.metrics.spent+=offer.cost;
    return this.takeItem({id:offer.id,reason:'떠돌이 상인'});
  }
  stats(){
    const m=this.state.items;
    const moving=this.state.hero.moving&&m.boots&&m.feather;
    const stats=pactStats(m,this.state.hero,{
      damage:(m.redOath?3:1)*(m.milkFog?.32:1)*(m.shortSun?1.8:1)*(m.duskCrown?2:1)*(23+5*(m.giant||0)+3*(m.needle||0)+8*(m.hammer||0)+5*Math.max(0,(m.echo||0)-1))*(this.state.hero.moving?1:1+.45*(m.static||0)),
      boost:1+.25*(m.crown||0),speed:133*(m.orbitSaw?.8:1)*(m.lastLight?.7:1)*(1+(this.state.hero.stridePlus||0)/100)*(this.state.effectsUntil.fast>this.state.time?1.5:1)*(1+.15*(m.boots||0)),
      rate:(m.milkFog?4:1)*(m.tilt?1.5:1)*(m.duskCrown?.7:1)*(1+(this.state.hero.haste||0)/100)*(this.state.hero.hp<this.state.hero.maxHp/2?1+.7*(m.reserve||0):1)*(this.state.effectsUntil.rapid>this.state.time?2:1)*(1+.35*(m.pulse||0)+(moving?.4:0)+(!this.state.hero.moving&&m.static&&m.pulse?.5:0))/.37,
      range:(m.riftEye?.75:1)*(m.shortSun?.6:1)*(210+(this.state.hero.reachPlus||0)+40*(m.needle||0)+(this.state.hero.role==='tracker'?90:0)+75*(m.lens||0)),velocity:320*(1+.25*(m.needle||0)+.3*(m.feather||0))
    });
    const h=this.state.hero;
    if(!this.state.rules.trial)for(const [id,power] of [[h.winter,h.gearBoost],[h.winter2,h.gearBoost2]]){
      const kit=winterKit[id];
      if(kit)for(const k in kit.mods)stats[k]*=1+kit.mods[k]*(power||100)/10000;
    }
    if(!this.state.rules.trial){
      const v=h.training45;
      if(v){stats.damage+=v[0]*.5;stats.rate*=1+v[1]*.025;stats.speed+=v[2]*3;stats.range+=v[3]*7;stats.velocity+=v[4]*8}
      fieldStats(stats,h);
    }
    const low=h.hp<=h.maxHp/2;
    stats.velocity*=1+(h.moving?.35*(m.fin34||0):0)+.15*(m.scope34||0)+.65*(m.zero34||0);
    stats.range+=(!h.moving?35*(m.coil34||0):0)+55*(m.scope34||0)+90*(m.zero34||0);
    stats.rate*=1+(h.moving?.18*(m.step34||0)+.6*(m.dual34||0):.32*(m.lock34||0))+(low?.8*(m.echo34||0):0);
    stats.damage*=1+(h.moving?.25*(m.rift34||0):.7*(m.dual34||0))+(low?.4*(m.red34||0):.55*(m.echo34||0));
    if(low)stats.speed*=1+.25*(m.red34||0);
    let high=0,hex=0;
    for(const key in m)if(m[key]){
      if(curses[key])hex+=m[key];else if(modules[key]?.tier==='A')high+=m[key];
    }
    stats.damage*=1+.02*Math.min(high,4)+.03*Math.min(hex,4);
    if(h.role==='drifter')stats.speed*=1.08;
    if(m.amberSlug&&!m.steelEdge&&!m.furnaceJet)stats.rate*=.75;
    if(m.steelEdge){stats.rate*=.5*(1+.25*(m.edgeGrip||0));stats.range=.6*Math.min(118,54+stats.range*.16)+16*(m.edgeReach||0);stats.speed*=1+.12*(m.edgeBoot||0);}
    if(m.fizz42){stats.rate*=6;stats.damage*=.2}
    if(this.state.rules.practice&&this.tune40){
      const p=this.tune40;
      for(const key of ['speed','range','rate','velocity'])if(p[key]!=null)stats[key]=p[key];
      if(p.damage!=null)stats.damage=p.damage/stats.boost;
    }
    if(!this.state.rules.practice||this.tune40?.speed==null)stats.speed=Math.max(70,stats.speed);
    return stats;
  }
  reach(b){
    const m=this.state.items;
    return buildings[b.type].range+13*(b.level-1)+(buildings[b.type].gun&&b.type!=='core'?25*(m.scope||0)+(m.scope&&m.coil?30:0):0);
  }
  synergies(){
    const items=this.state.items;
    return combos.filter(([,a,b])=>items[a]&&items[b]);
  }
  nearbyDrop(){
    return this.state.drops.find(drop=>!drop.part&&distance(this.state.hero,drop)<43);
  }
  collect(){
    const part=this.nearbyPart();
    if(part){
      this.state.pocket.push(part.part);
      this.state.drops.splice(this.state.drops.indexOf(part),1);
      return part.part+' 획득 · Q 사용';
    }
    const cache=this.cache();
    if(cache)return this.takeItem(cache);
    const s=this.state,drop=this.nearbyDrop();
    if(!drop)return '';
    s.drops=s.drops.filter(u=>u!==drop);
    s[drop.resource]+=this.bundle(drop);
    if(drop.resource==='wood')s.metal+=this.share(8*(s.items.kilnwood||0));
    this.floatText(drop,'+'+this.bundle(drop)+' '+resources[drop.resource],'#81ffcf');
    this.effects.push({kind:'ring',x:drop.x,y:drop.y,life:.8});
    return resources[drop.resource]+' +'+this.bundle(drop);
  }
  passable(x,y,fallback=false){
    if(!this.ground(x,y))return false;
    const b=this.byCell.get(index(x,y));
    return !b||(fallback&&b.type==='wall');
  }
  fits(x,y,hero){
    const left=cell(x-5),right=cell(x+5),top=cell(y-5),bottom=cell(y+5);
    return this.passable(left,top,hero)&&(left===right||this.passable(right,top,hero))&&
      (top===bottom||this.passable(left,bottom,hero)&&(left===right||this.passable(right,bottom,hero)));
  }
  move(actor,dx,dy,hero=actor===this.state.hero){
    if(!dx&&!dy)return;
    if(this.state.arena&&actor.arenaTeam!=null){
      actor.x=clamp(actor.x+dx,12,width*size-12);
      actor.y=clamp(actor.y+dy,12,height*size-12);
      actor.heading=Math.atan2(dy,dx);actor.step=(actor.step??0)+Math.hypot(dx,dy);return;
    }
    if(dx&&this.fits(actor.x+dx,actor.y,hero))actor.x+=dx;
    if(dy&&this.fits(actor.x,actor.y+dy,hero))actor.y+=dy;
    actor.heading=Math.atan2(dy,dx);
    actor.step=(actor.step??0)+Math.hypot(dx,dy);
  }
  field(gx,gy,fallback){
    const n=width*height,dest=index(gx,gy),key=dest+(fallback?n:0);
    const cached=this.routeCache.get(key);
    if(cached)return cached;
    if(!this.walkMask){
      // 1 open, 2 destructible, 0 blocked. grid() invalidates both route modes.
      this.walkMask=new Uint8Array(n);
      for(let i=0;i<n;i++){
        const b=this.byCell.get(i),t=this.map[i];
        this.walkMask[i]=b?(b.id>0?2:0):+(t===0||t===4||t===5);
      }
    }
    const open=this.walkMask,mask=fallback?3:1;
    const values=new Int16Array(n).fill(-1);
    if(this.ground(gx,gy)){
      const queue=this.routeQueue??=new Int32Array(n);
      values[dest]=0;queue[0]=dest;
      let count=1;
      for(let i=0;i<count;i++){
        const k=queue[i],x=k%width,d=values[k]+1;
        if(x<width-1&&values[k+1]<0&&(open[k+1]&mask)){values[k+1]=d;queue[count++]=k+1;}
        if(x>0&&values[k-1]<0&&(open[k-1]&mask)){values[k-1]=d;queue[count++]=k-1;}
        if(k<n-width&&values[k+width]<0&&(open[k+width]&mask)){values[k+width]=d;queue[count++]=k+width;}
        if(k>=width&&values[k-width]<0&&(open[k-width]&mask)){values[k-width]=d;queue[count++]=k-width;}
      }
    }
    if(this.routeCache.size>=144)this.routeCache.delete(this.routeCache.keys().next().value);
    this.routeCache.set(key,values);
    return values;
  }
  normalStep(x,y,gx,gy,siege){
    let field=this.field(gx,gy,false);
    if(field[index(x,y)]<0&&siege)field=this.field(gx,gy,true);
    const cost=field[index(x,y)];
    return cost>0&&directions.find(([dx,dy])=>inMap(x+dx,y+dy)&&field[index(x+dx,y+dy)]===cost-1);
  }
  walk(actor,goal,dt,speed,siege=false){
    const x=cell(actor.x),y=cell(actor.y),gx=cell(goal.x),gy=cell(goal.y);
    let tx=goal.x,ty=goal.y;
    if(x!==gx||y!==gy){
      const next=this.state.rules.trial?nextStep(this,index(x,y),index(gx,gy),siege):this.normalStep(x,y,gx,gy,siege);
      if(!next)return;
      const [dx,dy]=next;
      const aligned=dx?Math.abs(actor.y-center(y))<2:Math.abs(actor.x-center(x))<2;
      tx=center(x+(aligned?dx:0));ty=center(y+(aligned?dy:0));
      const obstacle=this.byCell.get(index(x+dx,y+dy));
      if(siege&&obstacle?.id>0&&distance(actor,obstacle)<=33){this.hit(actor,obstacle,actor.power,.8);return;}
    }
    const dx=tx-actor.x,dy=ty-actor.y,d=Math.hypot(dx,dy);
    if(d>1){const step=Math.min(speed*dt,d)/d;this.move(actor,dx*step,dy*step);}
  }
  nearest(actor,targets,radius){
    let best=null,d=radius*radius;
    const x=actor.x,y=actor.y;
    for(let i=0;i<targets.length;i++){
      const target=targets[i],dx=x-target.x;
      if(dx*dx>=d)continue;
      const dy=y-target.y,gap=dx*dx+dy*dy;
      if(gap<d&&target.hp>0){best=target;d=gap;}
    }
    return best;
  }
  hit(source,target,damage,cool,allied=false){
    if(source.cool>0||target.hp<=0)return;
    source.cool=cool;
    source.aim=Math.atan2(target.y-source.y,target.x-source.x);
    this.damage(source,target,damage,allied,allied?'shot':'red');
  }
  healHero(h,amount){
    if(h.hp<=0||h.hp>=h.maxHp)return;
    const total=(h.recovery||0)+amount;
    const gain=Math.floor((total+1e-7)/10)*10;
    h.hp=Math.min(h.maxHp,h.hp+gain);
    h.recovery=h.hp===h.maxHp?0:Math.max(0,total-gain);
  }
  hurtHero(h,royal=false){
    if(this.state.rules.practice&&!this.tune40?.vulnerable)return false;
    const s=this.state;
    if(h.hp<=0||h.safe>s.time)return false;
    const owner=h===s.hero?s.items:this.teamGear?.(h);
    const loss=(royal||s.wave>=50?20:10)*(owner?.redOath?2:1);
    const shield=Math.min(h.machine||0,loss);
    h.machine=(h.machine||0)-shield;
    h.hp=Math.max(0,h.hp-loss+shield);
    h.hitAt=s.time;if(!h.hp){h.recovery=0;h.diedAt=s.time;}
    h.safe=s.time+.5;
    if(s.rules.practice&&!h.hp){
      h.hp=h.maxHp;h.safe=s.time+2;delete h.diedAt;
      this.floatText(h,'훈련 복귀 · 2초 무적','#7bfad7');
    }
    this.floatText(h,loss===40?'−2칸':loss===20?'−1칸':'−½칸',shield?'#73eaff':'#ff827e');
    return true;
  }
  credit(source,amount){
    const s=this.state,owner=source.type==='hero'?source.id:source.owner;
    const h=owner==null||owner===s.hero.id?s.hero:s.others?.find(v=>v.id===owner);
    if(h&&amount>0)h.dealt=(h.dealt||0)+amount;
  }
  share(n){const s=this.state;if(s.rules.practice||s.rules.trial||s.rules.training32)return n;const count=s.rules.players||1+(s.others?.length||0);return s.rules.coop?n/Math.min(3,Math.max(1,count)):n*2/3;}
  fabricate(){
    if(this.state.hero.focus||this.state.hero.pendingFocus)return '전용 무장 선택 중에는 일반 모듈을 구매할 수 없습니다';
    const s=this.state;
    if(s.status!=='playing'||s.rules.trial||s.hero.hp<=0||s.ore<10000)return '광물 10,000과 생존한 개척자가 필요합니다';
    const r=this.random(),tier=r<.58?'D':r<.87?'C':r<.95?'B':'A';
    const pool=this.pool().filter(id=>modules[id].tier===tier);
    s.ore-=10000;s.metrics.spent+=10000;
    return this.takeItem({id:pool[Math.floor(this.random()*pool.length)],reason:'모듈 조립'});
  }
  damage(source,target,damage,allied,impact){
    if(this.state.arena&&source.arenaTeam!=null&&(target.arenaTeam==null||source.arenaTeam===target.arenaTeam))return;
    if(target.type==='core'&&this.state.throne?.troops!=null&&!this.state.afterMask)return;
    const mods=this.state.items;
    if(target.type==='hero'&&impact==='maw53'){
      const s=this.state,h=target;
      if(s.rules.practice&&!this.tune40?.vulnerable||h.hp<=0||h.safe>s.time||h.mawAt53>s.time+1e-7)return;
      h.mawAt53=s.time+.5;h.safe=s.time+.5;h.hitAt=s.time;
      if(h.maxHp>10){h.maxHp=Math.max(10,h.maxHp-10);h.hp=Math.min(h.hp,h.maxHp);}
      else h.hp=0;
      h.recovery=0;
      if(!h.hp){h.diedAt=s.time;if(s.rules.practice){h.hp=h.maxHp;h.safe=s.time+2;delete h.diedAt;}}
      this.floatText(h,'최대 하트 −½칸','#ff827e');
      return;
    }
    if(target.type==='hero'&&!this.hurtHero(target,source.finalForm||source.part||source.royal))return;
    if(!allied&&target.level)damage*=target.type==='wall'?.75**(mods.bark||0):.8**(mods.plating||0);
    if(!allied&&target.type==='wall'&&target.level)damage*=1-.30*openingAid(this.state);
    if(allied&&target.id<0){
      damage*=1+.4*(mods.auger||0);
      if(troops[source.type])damage*=1+.6*(mods.siegekit||0)*(mods.auger?2:1);

    }
    if(allied&&target.hp>=.8*target.maxHp)damage*=1+.5*(mods.saw||0);
    if(!allied&&target.type==='guard')damage*=.65;
    if(!allied&&target.type==='hero'&&mods.counter&&!mods.steelEdge&&!(target.retaliate>this.state.time)){
      shards(this,target,25*mods.counter,8,0);target.retaliate=this.state.time+(mods.reserve?1:2);
    }
    if(target.type==='hero'){
      this.effects.push({kind:impact,x:source.x,y:source.y,tx:target.x,ty:target.y,life:.15});
      return;
    }
    if(allied){
      damage*=1+.25*(mods.crown||0);
      if(mods.hammer&&mods.frost&&target.chill>0)damage*=1.5;
      if(source.hp>0&&source.type==='hero'&&impact!=='rift'&&mods.heart&&mods.pulse)this.healHero(source,1);
    }
    const strike=(a,b,power,kind)=>{
      if(allied&&b.orb33){const d=distance(a,b)||1;this.move(b,(b.x-a.x)*17/d,(b.y-a.y)*17/d);}
      if(allied&&b.iceShield>this.state.time)power*=.72;
      if(allied&&b.frozenKind===7&&Math.cos(Math.atan2(a.y-b.y,a.x-b.x)-(b.aim||0))>.5)power*=.65;
      if(!allied&&a.frozenKind===3&&b.type==='wall')power*=1.6;
      if(!allied&&a.frozenKind===8&&troops[b.type]&&power>=b.hp)a.hp=Math.min(a.maxHp,a.hp+a.maxHp*.3);
      if(allied&&b.fracture>0)power*=1.2;
      if(allied&&kind==='arc'&&mods.frost)inflict(b,'chill',2,a);
      const turret=allied&&source.type!=='core'&&buildings[source.type]?.gun;
      if(b.wind?.type==='vanish')return;
      if(b.id===-2){
        if(this.state.rules.endless)return;
        if(buildings[source.type]?.gun&&(!b.boss||!turret))return;
        power*=1-this.shield();
      }
      if(turret&&b.boss)power*=.1;
      const floor=healthFloor(b,this.state.time);
      if(allied&&source.type==="hero"&&mods.steelEdge)power=Math.min(700,power);
      const dealt=Math.max(0,Math.min(b.hp-floor,power));b.hp-=dealt;
      if(allied&&dealt>0&&b.boss&&b.march&&!this.state.arena&&source.type==='hero'&&source.hp>0){b.aggroPlayer49=source.id;b.aggroUntil49=this.state.time+8;}
      if(allied&&dealt>0&&kind==='impact'&&source===this.state.hero&&mods.spire47&&!(source.iceReady47>this.state.time)){
        source.iceReady47=this.state.time+2.6;
        source.spire47={x:b.x,y:b.y,at:this.state.time+.22};
        this.effects.push({kind:'ice47',x:b.x,y:b.y,life:1.12});
      }
      if(allied&&dealt>0&&kind==='impact'&&source===this.state.hero&&mods.riftMaker&&!(source.riftReady>this.state.time)){
        source.lastRift={x:b.x,y:b.y,born:this.state.time,ticks:0};source.riftReady=this.state.time+5;
      }
      if(!allied&&b.hp<=0&&a.type==='cleaner'&&economyTarget(b)&&!b.looted){
        b.looted=true;
        for(const k of Object.keys(resources))this.state[k]*=.99;
        this.floatText(b,'약탈 · 자원 −1%','#ff8877');
      }
      if(allied)this.credit(source,dealt);
      if(allied&&dealt>0&&kind==='arc'&&b.id>0){b.shock45=1.5;b.sparkOwner45=source.id}
      this.floatText(b,Math.ceil(dealt),kind==='iceHit47'?'#84efff':allied&&kind==='arc'?'#ffe24c':allied&&kind==='rift'?'#bf87ff':allied?'#ffdf96':'#ff786c');
      if(buildings[source.type]?.gun)source.damage+=dealt;
      this.effects.push({kind:kind==='iceHit47'?'impact':kind,x:a.x,y:a.y,tx:b.x,ty:b.y,life:.15});
    };
    strike(source,target,damage,impact);if(impact==="rift"||impact==="iceHit47")return;
    if(!allied)return;
    if(mods.frost)inflict(target,'chill',2*mods.frost,source);
    const items=this.state.items;
    if(source.type==='hero'&&items.steelEdge||!items.chain&&!items.split)return;
    const targets=this.state.enemies.concat(this.state.bases);
    const secondary=this.nearest(target,targets.filter(u=>u!==target),69);
    if(secondary&&items.chain)strike(target,secondary,damage*.4*items.chain,'arc');
    if(secondary&&secondary.hp>0&&items.split){
      strike(target,secondary,damage*.55*items.split,'split');
      const tertiary=items.chain&&this.nearest(secondary,targets.filter(u=>u!==secondary&&u!==target),69);
      if(tertiary&&items.chain)strike(secondary,tertiary,damage*.25*items.chain,'arc');
    }
  }
  fireHero(keys,dt=1/30){
    const hero=this.state.hero;
    let dx=Number(keys.has('arrowright'))-Number(keys.has('arrowleft'));
    let dy=Number(keys.has('arrowdown'))-Number(keys.has('arrowup'));
    const s=this.state,m=s.items;
    if(m.aim33)for(const key of keys)if(typeof key==='string'&&/^aim-?[0-9]{1,4}$/.test(key)){
      const dir=Number(key.slice(3))/100;dx=Math.cos(dir);dy=Math.sin(dir);break;
    }
    if(hero.reverse48>s.time){dx=-dx;dy=-dy}
    const continuous=m.novaLance&&(m.pilot||m.fizz42||m.milkFog);
    if(!continuous||m.steelEdge||m.furnaceJet)delete hero.line42;
    if(!m.novaLance){hero.charge=0;hero.burstLeft=0}
    if(!m.cocoa42||continuous)hero.cocoa42=0;
    if(m.steelEdge||m.furnaceJet){
      this.shots.length=0;delete hero.cursor;
      hero.firing=!!(dx||dy);
      if(!hero.firing)return;
      hero.aim=Math.atan2(dy,dx);
      const blade=!!m.steelEdge,st=this.stats();
      if(!blade){
        if(hero.reload>s.time+1e-7)return;
        hero.tankSize=4+(m.jetTank||0);hero.reloadSpan=2*.8**(m.jetCool||0);
        hero.fuel=(hero.fuel||hero.tankSize)-dt;
        if(hero.fuel<1e-7){hero.fuel=0;hero.reload=s.time+hero.reloadSpan;}
      }
      if(hero.cool>1e-7)return;
      hero.cool=blade?1/st.rate:.1;
      if(blade)hero.swing=-(hero.swing||1);
      hero.arcUntil=s.time+(blade?.23:.115);
      hero.blade=blade;hero.hot=!!m.furnaceJet;
      hero.arcRange=blade?st.range:Math.min(190,98+st.range*.18)+28*(m.jetReach||0);
      hero.arcWidth=Math.min(Math.PI,blade?1.18+Math.PI/12*(m.edgeFan||0):.516+Math.PI/18*(m.jetFan||0));
      const count=(m.doubleShot||0)+2*(m.tripleShot||0)+3*(m.quadShot||0);
      const power=st.damage*(1+.18*count+.16*(m.ruby||0))*
        (blade?1.67+.21*(m.steelEdge-1)+.3*(m.furnaceJet||0):st.rate*(.163+.02*(m.furnaceJet-1)));
      for(const group of [s.enemies,s.bases])for(const t of group){
        if(t.hp<=0||distance(hero,t)>hero.arcRange+(blade?4.8:8))continue;
        if(Math.cos(Math.atan2(t.y-hero.y,t.x-hero.x)-hero.aim)>=Math.cos(hero.arcWidth))this.damage(hero,t,power*(1+.35*(m.edgeHone||0)+.28*(m.jetHeat||0)+(distance(hero,t)>40?.3*(m.edgeTip||0):0)+(distance(hero,t)<64?.25*(m.jetCore||0):0)),true,'impact');
      }
      return;
    }
    const guided=m.mark||m.pilot||m.siegeDial||m.ionKite;
    if(!guided)delete hero.cursor;
    if(guided&&(dx||dy||hero.cursor)){
      const p=hero.cursor??={x:hero.x,y:hero.y};
      const st=this.stats(),step=dt*235*(m.mark&&m.lens?1.4:1)/(Math.hypot(dx,dy)||1);
      p.x=clamp(p.x+dx*step,1,width*size-1);p.y=clamp(p.y+dy*step,1,height*size-1);
      const d=distance(p,hero);
      if(d>st.range){p.x=hero.x+(p.x-hero.x)*st.range/d;p.y=hero.y+(p.y-hero.y)*st.range/d;}
      p.mark=!!(m.mark||m.siegeDial);p.ion=!!m.ionKite;p.ring=!!(m.pilot&&(m.ruby||m.novaLance));p.laser42=m.pilot&&m.novaLance?(m.giant?15:8):0;p.blades=!!(m.pilot&&m.razor);
      p.radius=m.pilot?19+(p.laser42?39:m.ruby?34:0)+(m.razor?12:0)+(m.giant?16:0):0;
      if(m.pilot&&!m.novaLance&&!(hero.pulseAt>s.time)){
        hero.pulseAt=s.time+.21;
        for(const v of [...s.enemies,...s.bases])if(v.hp>0&&distance(p,v)<p.radius+9)this.damage(hero,v,st.damage*.56*m.pilot,true,'impact');
      }
    }
    if(dx||dy)hero.aim=hero.cursor?Math.atan2(hero.cursor.y-hero.y,hero.cursor.x-hero.x):Math.atan2(dy,dx);
    manualWeapons(this,dt,!!(dx||dy));
    hero.firing=!!(dx||dy);
    if(continuous)return;
    if(m.cocoa42){
      if(hero.firing)hero.cocoa42=Math.min(1,(hero.cocoa42||0)+dt*Math.min(5,this.stats().rate*.37)/1.06);
      else if(hero.cocoa42>0){
        if(hero.cool<=0){volley(this,null,hero.cocoa42);hero.cool=.09}
        hero.cocoa42=0;
      }
      return;
    }
    if(!hero.firing)return;
    if(hero.cool>0)return;
    hero.cool=1/this.stats().rate;
    volley(this);
  }
  shield(){
    if(this.state.rules.trial)return 0;
    const posts=this.state.bases.filter(v=>v.type==='outpost'&&v.hp>0).length;
    return .15*Math.min(4,posts)+.036*Math.max(0,posts-4);
  }
  focusRewards(){
    const s=this.state,h=s.hero;
    const pool=Object.keys(focusTrees[h.focus]);
    while(h.focusCount<Math.floor(s.wave/5)){
      h.focusCount++;
      this.takeItem({id:pool[Math.floor(this.random()*pool.length)],reason:h.focusCount*5+'차 전용 보급'});
    }
  }
  offerCurse(){
    const h=this.state.hero;
    if(h.focus||h.curse||h.hp<=0)return;
    const pool=Object.keys(curses).filter(k=>!this.state.items[k]);
    if(pool.length)h.curse=pool[Math.floor(this.random()*pool.length)];
  }
  decideCurse(id,yes){
    const h=this.state.hero;
    if(id&&id===h.pendingFocus&&h.hp>0&&Object.hasOwn(focusTrees,id)){
      delete h.pendingFocus;
      if(!yes)return;
      const s=this.state;
      delete h.curse;delete h.cursor;delete h.heartBonus;this.shots.length=0;
      if(s.items.heart){h.maxHp=Math.max(20,h.maxHp-(h.heartBonus??40*s.items.heart));h.hp=Math.min(h.maxHp,h.hp);}
      for(const k of Object.keys(s.items))delete s.items[k];
      h.focus=id;h.focusCount=0;s.items[id]=1;s.rewards.length=0;
      s.rewards.push({id,reason:'전용 무장',formed:''});this.focusRewards();return;
    }
    if(!id||id!==h.curse||h.hp<=0||!Object.hasOwn(curses,id))return;
    delete h.curse;
    if(yes)this.takeItem({id,reason:'저주 계약'});
  }
  waveItem(){
    const s=this.state;
    if(s.hero.focus)return this.focusRewards();
    if(!s.rules.trial&&s.wave>0&&s.wave%5===0)this.offerCurse();
    if(!s.wave||s.wave%3)return;
    const roll=s.rules.trial?((s.wave*77+13)%101)/101:this.random();
    const tier=roll<.05?'A':roll<.13?'B':roll<.42?'C':roll>=.999&&!s.rules.trial?'S':'D';
    const all=this.pool();
    const candidates=all.filter(k=>modules[k].tier===tier);
    const fresh=candidates.filter(k=>!s.items[k]);
    let pool=fresh.length?fresh:candidates.length?candidates:all;
    const attack=pool.filter(k=>arsenal[k]);
    if(attack.length&&(s.wave===3||(!s.rules.trial&&this.random()<.55)))pool=attack;
    if(!s.rules.trial&&this.random()<.8){
      const offensive=pool.filter(k=>!modules[k].support);
      if(offensive.length)pool=offensive;
    }
    const id=pool[Math.floor((s.rules.trial?(s.wave*31+22)%97/97:this.random())*pool.length)];
    this.takeItem({id,reason:s.wave+'차 공세'});
  }
  spawn(base,side,type,offset=0){
    if(side==='friends'&&this.state.friends.length>=300)return false;
    if(side==='enemies'&&this.state.arena&&this.state.enemies.length>=240)return false;
    if(side==='enemies'&&base.home)base=base.home;
    const s=this.state,dx=side==='friends'?1:-1;
    const places=[[dx,0],[0,1],[0,-1],[-dx,0],[dx,1],[dx,-1]];
    const options=places.map(([px,py])=>[cell(base.x)+px,cell(base.y)+py]).filter(([x,y])=>this.passable(x,y));
    if(!options.length)return false;
    const [x,y]=options[offset%options.length];
    const stats=troops[type]?.stats??{dart42:[59,14,105,144],hook42:[96,18,71,173],drum42:[145,21,52,158],cleaner:[9,10,103,35],boneThrow:[43,12,58,186],boneBlade:[60,14,72,34],rotSpit:[65,10,49,149],rotRush:[78,17,54,115],forker:[85,12,61,210],gyro:[115,14,51,174],echoBot:[96,12,65,185],raider:[50,13,70,28],runner:[36,10,112,26],heavy:[170,30,49,35],caster:[68,13,54,164],medusa:[88,14,62,180],siegebot:[220,38,41,190],stalker:[67,19,124,90],sniperBot:[79,24,55,192]}[type];
    s[side].push({id:s.id++,type,x:center(x),y:center(y),hp:stats[0],maxHp:stats[0],power:stats[1],speed:stats[2],range:stats[3],cool:0,order:null});
    const unit=s[side].at(-1);if(this.state.arena&&base.arenaTeam!=null)unit.arenaTeam=base.arenaTeam;if(side==='friends')unit.owner=base.owner??s.hero.id;
    if(side==='enemies'&&!s.rules.trial){
      unit.hp=unit.maxHp=Math.ceil(unit.hp*1.3*(s.rules.endless?1+Math.floor(s.wave/5)*.12:1));
      if(s.rules.ultra)unit.hp=unit.maxHp=Math.round(unit.hp*1.5);
      if(s.rules.superHard){unit.hp=unit.maxHp=Math.round(unit.hp*1.18);unit.speed*=1.08;unit.power*=1.12;}
      if(s.rules.region==='ice'&&s.dark==null&&!type.endsWith('42')){
        unit.frozenKind=1+(unit.id%8);
        if(type==='cleaner'){unit.frozenKind=9;unit.title='빙벽 청소부';unit.speed*=1.08;}
        else if(type.startsWith('rot')||type.startsWith('bone')){unit.frozenKind=10;unit.title='영구동토 망자';unit.hp=unit.maxHp=Math.ceil(unit.hp*1.15);}
        else unit.type=['stalker','sniperBot','heavy','echoBot','caster','runner','boneBlade','raider'][unit.frozenKind-1];
      }
      unit.power*=1.22;unit.speed*=1.08;
    }
    if(side==='friends'&&base.rally)unit.order={...base.rally};
    return true;
  }
  planSpot(type,sites=this.sites()){
    const s=this.state,home=s.buildings.find(b=>b.type==='core');
    const origin=home&&distance(home,s.hero)<160?home:s.hero;
    let best=null,score=Infinity;
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      const x=cell(origin.x)+i,y=cell(origin.y)+j;
      if(this.canBuild(type,x,y,sites))continue;
      const east=buildings[type].gun&&type!=='core'?2:-2;
      const value=(i-east)**2+(j+1)**2-(type==='mine'&&terrainAt(this.map,x,y)===tiles.ore?100:0);
      if(value<score){score=value;best={x,y};}
    }
    return best;
  }
  postpone(){
    const s=this.state;
    if(s.rules.trial||!s.built||s.delayed||s.sweepUntil>s.time)return false;
    s.next=Math.max(s.next,s.time)+30;if(s.market)s.restUntil=s.next;s.delayed=true;return true;
  }
  aura(u,type){
    let level=0;
    for(const v of this.state.buildings)if(v.type===type&&v.hp>0&&distance(u,v)<=this.reach(v))level=Math.max(level,v.level);
    return level;
  }
  bossRecovery(u,dt){
    const s=this.state;
    if(!u.boss||u.hp<=0||u.gateUntil>s.time||u.wind?.type==='vanish'||u.stage===1&&u.hp<=u.maxHp*.5)return;
    if(u.hp<(u.lastHealth??u.maxHp)-.001)u.lastWound=s.time;
    const resting=u.home&&!u.march&&distance(u,u.home)<65&&s.time-(u.lastWound??s.time)>4;
    if(u.hp<u.maxHp){
      const rate=(resting?.025:u.returning&&!u.march?.012:.001)*(s.rules.ultra?1:.5);
      u.hp=Math.min(u.maxHp,u.hp+u.maxHp*rate*dt);
      u.regen=rate;
    }else u.regen=0;
    u.lastHealth=u.hp;
  }
  doctor(u,core,dt){
    const s=this.state;
    u.charges??=6;
    if(core&&core.hp>0&&distance(core,u)<100&&u.charges<6){
      u.restock=(u.restock||0)+dt;
      if(u.restock>=12){u.charges++;u.restock=0;}
    }else u.restock=0;
    if(!u.charges||u.hp<=0||u.nextHeal>s.time)return;
    const v=u.hp<u.maxHp?u:this.nearest(u,[s.hero,...(s.others||[]),...s.friends].filter(t=>
      t.hp>0&&t.hp<t.maxHp&&!(t.treated>s.time)&&t.type!=='doctor'),110);
    if(!v||v.treated>s.time)return;
    u.charges--;u.nextHeal=s.time+4;
    v.treated=s.time+(v.type==='hero'?8:4);
    if(v.type==='hero')this.healHero(v,2);
    else v.hp=Math.min(v.maxHp,v.hp+5);
    this.floatText(v,v.type==='hero'?'치료 +0.1칸':'치료','#8effba');
    this.effects.push({kind:'beam',color:'#7affba',r:2,x:u.x,y:u.y,tx:v.x,ty:v.y,life:.15});
  }
  support(u,targets,range,heal,dt){
    if(u.cool>0)return;
    const v=this.nearest(u,targets.filter(t=>t.hp<t.maxHp&&t!==u),range);
    if(!v)return;
    if(v.type==='hero')this.healHero(v,heal);
    else v.hp=Math.min(v.maxHp,v.hp+heal);
    u.cool=1;this.floatText(v,v.type==='hero'?'회복':'+'+heal,'#8effba');
    this.effects.push({kind:'beam',color:'#7affba',r:2,x:u.x,y:u.y,tx:v.x,ty:v.y,life:.15});
  }
  tower(b,targets){
    if(b.cool>0)return;
    const s=this.state,d=buildings[b.type],range=this.reach(b);

    const t=this.nearest(b,targets,range);
    if(!t)return;
    b.fired=(b.fired||0)+1;
    const gun=b.type!=='core',m=s.items;
    if(gun&&m.tune&&b.fired%5===0)b.hp=Math.min(b.maxHp,b.hp+15*m.tune);
    const power=d.gun[0]*b.level*(gun&&['runner','sniperBot'].includes(t.type)?1+.75*(m.talon||0):1)*(gun&&b.fired%4===0?1+(m.linkgun||0):1);
    const delay=d.gun[1]/(gun?1+((s.hero.role==='builder'||s.others?.some(h=>h.role==='builder'))?.25:0)+.3*(m.coil||0)+.25*this.aura(b,'beacon'):1);
    this.hit(b,t,power,delay,true);
    if(b.type==='mortar'||b.type==='icegun'){
      const ice=b.type==='icegun',r=ice?62:55;
      this.effects.push({kind:'burst',color:ice?'#6cffff':'#ffba5d',x:t.x,y:t.y,r,life:.24});
      for(const v of targets)if(distance(v,t)<=r&&v.hp>0){
        if(ice)inflict(v,'chill',2.5,b);
        if(v!==t)this.damage(b,v,power*.6,true,'impact');
      }
    }
    if(b.type==='tesla'){
      const seen=[t];
      for(let i=0;i<3;i++){
        const last=seen.at(-1),v=this.nearest(last,targets.filter(k=>!seen.includes(k)),78);
        if(!v)break;
        seen.push(v);this.damage(b,v,power*.65,true,'impact');
        this.effects.push({kind:'arc',x:last.x,y:last.y,tx:v.x,ty:v.y,life:.15});
      }
    }
    if(b.type==='rail'){
      const x=Math.cos(b.aim),y=Math.sin(b.aim);
      this.effects.push({kind:'beam',color:'#db8aff',x:b.x,y:b.y,tx:b.x+range*x,ty:b.y+range*y,r:3,life:.18});
      const behind=targets.filter(v=>{
        const dx=v.x-b.x,dy=v.y-b.y;
        return v!==t&&v.hp>0&&dx*x+dy*y>distance(b,t)&&distance(b,v)<range&&Math.abs(dx*y-dy*x)<13;
      }).sort((a,c)=>distance(b,a)-distance(b,c));
      for(const v of behind.slice(0,2))this.damage(b,v,power*.45,true,'impact');
    }
  }
  rush(){
    const s=this.state;
    if(!s.rules.trial&&s.wave%7===0&&s.unresolved.includes(s.wave)){s.next=Math.max(s.next,s.time+1);}
    
    if(s.wave===18&&s.unresolved.length&&s.dark==null)s.next=Math.max(s.next,s.time+1);
    // Outpost retaliation skips the ballot but uses the normal wave pipeline.
    // Keep the timed scavenger sequence and the final assault intact.
    if(s.retaliation>0&&!s.march&&s.dark==null&&!s.throne&&!s.portal&&
       (s.wave<15||s.wave>18||s.wave===18&&!s.unresolved.length)&&
       s.time>=(s.retaliationAt||0)){
      s.retaliation--;s.allowNext=true;s.retaliationAt=s.time+3;
      s.next=s.time;s.restUntil=0;s.vote=null;
      this.floatText(s.hero,'기지 파괴 · '+(s.wave+1)+'차 보복 공세','#ff956c');
    }
    const waiting=s.rules.manual&&!s.allowNext&&(s.wave<15||s.wave>=18);
    if(!waiting&&!s.march&&s.time>=s.next&&(!s.vote||s.vote.locked)){
      s.market=null;
      s.allowNext=false;
      const wave=++s.wave;
      if(wave===20)rebuildRuins(this);
      s.lastWave=s.time;s.delayed=false;
      s.next=s.time+(s.rules.trial?45:(wave%7===0?145:75)*(s.rules.relaxed?1.5:1));
      const plant=s.buildings.find(v=>v.type==='heartPlant'&&v.hp>0);
      if(plant&&wave>=plant.grantWave){
        for(const h of [s.hero,...(s.others||[])]){
          const gain=Math.min(20,heartLimit-h.maxHp-h.machine);
          if(gain>0){
            h.machine+=gain;
            this.floatText(h,'기계 심장 +'+gain/20,'#77eeff');
          }
        }
        plant.grantWave=wave+5+Math.floor(this.random()*6);
      }
      this.waveItem();this.teamWave?.();
      if(s.items.convoy){s.ore+=this.share(75*s.items.convoy);s.metal+=this.share(12*s.items.convoy);if(s.items.squad)s.wood+=this.share(30);}
      const home=s.buildings.find(u=>u.type==='core');
      const hard=s.rules.superHard&&!s.rules.ultra;
      let pressure=hard?1.25:1;
      if(s.hero.role==='chemist')s.pocket.push('알약');
      if(s.hero.hp>0)this.healHero(s.hero,30*(s.items.spring||0));
      s.wood+=this.share(22*(s.items.spruce||0));
      if(home)for(let k=0;k<(s.items.nestegg||0)&&this.armySize()<300;k++)this.spawn(home,'friends',s.items.squad?'guard':'soldier',k);
      if(s.rules.adaptive&&wave>1&&home){
        const loss=(s.lastHP??home.maxHp)-home.hp;
        const fast=s.kills-(s.lastKills||0)>=.75*(s.lastCount||1);
        pressure=loss>60||home.hp/home.maxHp<.55||s.hero.hp<45?.75:fast&&loss<=0?1.25:1;
      }
      if((s.rules.superHard||s.rules.ultra)&&home){
        const guns=s.buildings.filter(v=>v.type!=='core'&&buildings[v.type].gun);
        const walls=s.buildings.filter(v=>v.type==='wall');
        const threat=s.friends.length>guns.length*2?'gyro':walls.length>guns.length*4?'siegebot':guns.length?'sniperBot':'runner';
        const strength=v=>[...guns,...walls].reduce((a,g)=>a+((g.x-home.x)*(v.x-home.x)+(g.y-home.y)*(v.y-home.y)>0?g.level*(g.type==='wall'?1:4):0),0);
        const weak=s.bases.slice().sort((a,b)=>strength(a)-strength(b))[0];
        s.counter={id:weak?.id,type:threat,label:({gyro:'병력 밀집 · 회전탄',siegebot:'성벽 집중 · 공성병',sniperBot:'포대 집중 · 저격병',runner:'빈틈 침투 · 돌격병'})[threat]};
        pressure=1.25+Math.min(.5,(s.kills-(s.lastKills||0))/Math.max(1,s.lastCount||1)*.35);
      }
      if(pressure!==(s.pressure??1))s.metrics.changes++;
      s.pressure=pressure;s.lastHP=home?.hp;s.lastKills=s.kills;s.lastCount=0;
      s.unresolved.push(wave);
      const aid=openingAid(s),guests=s.others?.length||0;
      // Concentrate Super Hard reinforcements in each push without raising
      // the live actor cap. Later waves taper the bonus as party size rises.
      const density=hard?1+(1-aid)*(.20-.03*guests):1-aid*(s.rules.coop?.30:.20);
      const ease20=wave===20&&!s.rules.coop&&!s.rules.trial;
      const scale=(s.rules.hexes?.includes('공세 증가')?1.35:1)*(s.rules.beginner?.65:1)*pressure*(1+.55*guests)*(s.rules.double?2:1)*density*(ease20?.75:1);
      const origin=home||s.hero;
      const scouts=hard&&wave===1?s.bases.filter(v=>v.id<=-4&&v.hp>0)
        .sort((a,b)=>distance(a,origin)-distance(b,origin)).slice(0,2):[];
      const cadence=(hard?.30:.45)*(ease20?1.2:1),regroup=hard?1:3;
      const surge=wave%4===0?6-3*aid:0;
      if(wave>=15&&wave<=18)scavengerRush(this,origin,wave);
      else for(const base of s.bases){
        const flank=base.id<=-4;
        const scouting=flank&&wave===1;
        if(scouting&&!scouts.includes(base))continue;
        const sizePerBase=s.rules.trial?2+wave:Math.min(s.rules.coop?24:40,3+wave*2+(base.id===-2?2:0)+surge);
        const count=scouting?2:Math.round((base.id===s.counter?.id?1.45:1)*(flank?.52:1)*scale*sizePerBase);
        s.lastCount+=count;
        for(let i=0;i<count;i++){
          let type='raider';
          if(i%3===1)type='runner';
          if(wave>=2&&i%5===0)type='heavy';
          if(i%7===2)type='sniperBot';
          if(i%6===3)type='caster';
          if(s.rules.elite&&i%3===0)type=wave%2?'heavy':'caster';
          if(!s.rules.trial){
            if(wave>=3&&i%9===4)type='medusa';
            if(wave>=5&&i%11===6)type='siegebot';
            if(wave>=4&&i%8===5)type='stalker';
            if(wave>=6&&i%15===7)type='forker';
            if(wave>=9&&i%16===9)type='gyro';
            if(wave>=12&&i%17===11)type='echoBot';
          }
          if(s.counter&&i%3===0)type=s.counter.type;
          const mutation=s.rules.clears||0;
          if(!s.rules.trial&&!s.counter&&mutation>=1&&i%9===4){
            const pool=mutation>=5?3:mutation>=3?2:1;
            type=['dart42','hook42','drum42'][(wave+Math.floor(i/9))%pool];
          }
          if(scouting)type='runner';
          if(base.rebuilt)type=salvagers[i%4];
          s.pending.push({wave,base:base.id,type,i,at:s.time+cadence*i+(i>=Math.ceil(count/2)?regroup:0)});
        }
      }
    }
    const liveBases=s.pending.length&&new Map(s.bases.filter(b=>b.hp>0).map(b=>[b.id,b]));
    s.pending=s.pending.filter(order=>{
      const base=order.home||liveBases.get(order.base);
      if(!base)return false;
      if(order.at>s.time||s.enemies.length>=260)return true;
      if(this.spawn(base,'enemies',order.type,order.i)){
        const unit=s.enemies.at(-1);
        unit.wave=order.wave;
        if(s.rules.region==='ice'&&unit.type!=='cleaner'&&s.dark==null&&unit.frozenKind<9&&!unit.guardBase){
          const n=(Math.floor(order.i/2)+order.wave)%8;
          unit.frozenKind=n+1;unit.title=['설원 추적자','빙결 궁수','서리 거인','얼음 망령','눈보라 주술사','빙하 자폭병','동토의 기사','설산 포식자'][n];
          unit.type=['stalker','sniperBot','heavy','echoBot','caster','runner','boneBlade','raider'][n];
          if(n===0||n===5)unit.speed*=1.23;
          if(n===1||n===4)unit.range=195;
          if(n===2||n===6){unit.hp*=1.45;unit.speed*=.78;}
        }
        if(unit.type==='cleaner')return false;
        if(order.wave>=marchWave(s.rules)&&!s.rules.trial){unit.hp*=2;unit.power*=2;unit.enraged=true;}
        if(!s.rules.trial){
          const growth=Math.min(1,Math.max(0,(order.wave-10)/69));
          unit.hp*=1+growth*.85;
          unit.power*=1+growth*.55;
          unit.speed*=1+growth*.18;
          if(order.wave>=25&&order.i%6===0){unit.variant=2;unit.hp*=1.35;}
          if(order.wave>=50&&order.i%6===3){unit.variant=1;unit.speed*=1.23;}
        }
        const level=s.rules.clears||0;
        if(level&&order.i%Math.max(1,5-level)===0){
          unit.variant=1+(level+order.i+order.wave)%3;
          if(unit.variant===1)unit.speed*=1.5;
          if(unit.variant===2)unit.hp*=1.7;
          if(unit.variant===3)unit.range+=65;
          unit.power+=Math.min(level,12);
        }
        unit.hp=unit.maxHp=Math.round(unit.hp*(s.rules.beginner?.75:1)*(1+.11*(order.wave-1)+level*.07));
      }
      return false;
    });
  }
  reveal(){
    const s=this.state,visible=this.visible;
    if(s.rules.practice){visible.fill(1);s.seen.fill(1);return;}
    const light=(u,layer)=>{
      const x=cell(u.x),y=cell(u.y),radius=u.type==='hero'?8:u.type==='core'?7:4;
      for(let j=Math.max(0,y-radius);j<=Math.min(height-1,y+radius);j++){
        for(let i=Math.max(0,x-radius);i<=Math.min(width-1,x+radius);i++){
          if((x-i)**2+(y-j)**2<=radius**2){layer[index(i,j)]=1;s.seen[index(i,j)]=1;}
        }
      }
    };
    if(!this.staticSight){
      this.staticSight=new Uint8Array(visible.length);
      for(const b of s.buildings)light(b,this.staticSight);
    }
    visible.set(this.staticSight);
    if(s.throne)light({...s.throne,type:'hero'},visible);
    light(s.hero,visible);
    if(s.others)for(const h of s.others)light(h,visible);
    for(const u of s.friends)light(u,visible);
  }
  chooseGate(enter){crossGate(this,enter);}
  clearPractice(){
    const s=this.state;
    if(!s.rules.practice)return;
    delete s.hero.noise41;delete s.hero.blackout41;delete s.hero.reverse48;delete s.hero.since48;
    for(const f of s.friends)delete f.jam48;
    s.enemies=[];s.bolts=[];this.effects=[];this.shots=[];delete s.arena;
  }
  startArena(left,right,count,known={}){
    const s=this.state;
    if(!s.rules.practice)return false;
    const teams=[left,right].map(v=>Array.isArray(v)?v:[{id:v,count}]);
    const normal=['dart42','hook42','drum42','raider','heavy','runner','caster','sniperBot','gyro','boneBlade','boneThrow','siegebot','medusa','stalker','forker','echoBot','cleaner','rotRush','rotSpit'];
    for(const team of teams){
      if(!team.length||team.some(({id,count:n})=>!Number.isInteger(n)||n<1||
        !(normal.includes(id)||Object.hasOwn(monarchs,id)))||team.reduce((n,v)=>n+v.count,0)>100)return false;
    }
    this.clearPractice();
    const x=clamp(s.hero.x,330,width*size-330),y=clamp(s.hero.y,190,height*size-190);
    s.hero.x=x;s.hero.y=y;
    for(const side of [0,1]){
      const roster=teams[side].flatMap(v=>Array(v.count).fill(v.id)),rows=Math.min(12,Math.ceil(Math.sqrt(roster.length*1.5)));
      for(const [i,id] of roster.entries()){
        const px=x+(side?1:-1)*(100+Math.floor(i/rows)*26),py=y+(i%rows-(rows-1)/2)*28;
        const boss=Object.hasOwn(monarchs,id);
        if(!this.spawn({x:px,y:py},'enemies',boss?'heavy':id)){this.clearPractice();return false;}
        const u=s.enemies.at(-1);
        if(boss){
          crownBoss(s,u,['flux','riders','static34','umbra','eclipse','omega','winterStar'].includes(id),id);
          u.range=205;u.speed=54;u.power*=u.finalForm?12:3;
        }
        Object.assign(u,{arenaTeam:side,x:px,y:py});
      }
    }
    s.arena={result:'',since:s.time};return true;
  }
  arenaStep(dt){
    const s=this.state;
    if(!s.arena.result){
      // Use the normal wind-up, dash, beam, summon and projectile code.
      // Team membership is independent of the emperor's left/right-hand marker.
      bossStages(this);
      const roster=s.enemies.slice(),teams=[0,1].map(side=>roster.filter(t=>t.arenaTeam===side&&t.hp>0));
      // Alternate which team acts first, so simultaneous volleys share the cap.
      const first=Math.floor(s.time*30)%2,ordered=[];
      for(let i=0;i<Math.max(teams[0].length,teams[1].length);i++){
        if(teams[first][i])ordered.push(teams[first][i]);
        if(teams[1-first][i])ordered.push(teams[1-first][i]);
      }
      for(const u of ordered){
        if(u.hp<=0)continue;
        u.cool-=dt;ageEffects(u,dt);
        if(u.type==='remains'){
          if(u.riseAt<=s.time){u.type=u.original;u.hp=u.maxHp=u.fullHealth;u.cool=.65;this.floatText(u,'소생','#a9ff90');}
          continue;
        }
        const v=this.nearest(u,teams[1-u.arenaTeam],Infinity);
        if(u.orb33&&(s.time>=u.expire||!roster.some(f=>f.id===u.master&&f.hp>0))){u.hp=0;continue;}
        if(!v)continue;
        if(u.orb33){
          const len=distance(u,v)||1;
          if(len<18){this.damage(u,v,u.power,false,'impact');u.hp=0;}
          else this.move(u,(v.x-u.x)*80*dt/len,(v.y-u.y)*80*dt/len);
          continue;
        }
        if(u.boss)this.bossRecovery(u,dt);
        const d=distance(u,v),range=Math.max(20,u.range||35);
        const melee=u.type==='boneBlade'||u.type==='cleaner';
        if(!melee&&hostile(this,u,d<=range+1?v:null,dt))continue;
        if(melee&&d<=range+1){this.hit(u,v,u.power,.85);continue;}
        if(d>range-1){
          // Leave a small margin inside range; exact floating-point boundary
          // comparisons previously trapped stationary units just outside it.
          const step=Math.min(d-Math.max(8,range-6),u.speed*slowFactor(u)*dt);
          if(step>0)this.move(u,(v.x-u.x)*step/d,(v.y-u.y)*step/d);
        }
      }
      enemyFire(this,dt);
      bossStages(this);
      for(const u of s.enemies)if(u.hp<=0){
        if(['rotRush','rotSpit'].includes(u.type)){
          u.original=u.type;u.type='remains';u.fullHealth=u.maxHp;u.hp=u.maxHp=Math.ceil(u.fullHealth*.22);u.riseAt=s.time+4;u.wind=null;u.dash=0;
          this.floatText(u,'4초 후 소생','#bafca7');
        }else this.effects.push({kind:'debris',x:u.x,y:u.y,life:.55});
      }
      s.enemies=s.enemies.filter(v=>v.hp>0);
      const sides=new Set(s.enemies.map(u=>u.arenaTeam));
      const doubleDown=sides.size===2&&!s.bolts.length&&s.enemies.every(u=>u.type==='remains');
      if(sides.size<2||doubleDown){
        s.arena.result=s.enemies.length&&!doubleDown?(s.enemies[0].arenaTeam?'홍팀':'청팀')+' 승리':'무승부';
        s.bolts=[];for(const u of s.enemies){u.wind=null;u.dash=0;u.sweep=0;}
      }
    }
    this.finishFrame(dt);
  }
  moveHero(dt,keys){
    const hero=this.state.hero;
    let dx=Number(keys.has('d'))-Number(keys.has('a')),dy=Number(keys.has('s'))-Number(keys.has('w'));
    if(hero.reverse48>this.state.time){dx=-dx;dy=-dy}
    hero.moving=!!(dx||dy);
    const mult=this.stats().speed*dt/(Math.hypot(dx,dy)||1);
    const rink=this.state.rink33;
    if(rink&&rink.until>this.state.time&&distance(hero,rink)<rink.r){
      hero.skx=(hero.skx||0)*.94+dx*mult*.083;hero.sky33=(hero.sky33||0)*.94+dy*mult*.083;
      if(hero.hp>0)this.move(hero,hero.skx,hero.sky33);
    }else{hero.skx=hero.sky33=0;if(hero.hp>0)this.move(hero,dx*mult,dy*mult);}
  }
  tick(dt,keys){
    const s=this.state;
    if(s.status!=='playing'||s.portal)return;
    s.time+=dt;
    if(s.rules.practice&&s.arena){this.moveHero(dt,keys);return this.arenaStep(dt);}
    if(s.rules.trial&&!s.built&&s.time+1e-8>=s.deadline){s.status='lost';s.timeout=true;return;}
    if(s.throne)throneStep(this);
    const hero=s.hero,core=s.buildings.find(u=>u.type==='core');
    this.moveHero(dt,keys);
    for(const u of [hero,...s.buildings,...s.friends,...s.enemies])u.cool-=dt;
    if(!(s.rules.practice&&this.tune40?.hold)&&hero.hp>0&&core&&distance(core,hero)<105)this.healHero(hero,(s.rules.trial?4:2)*(1+(s.items.heartwood||0))*dt);
    assistWing(this);
    if(hero.hp>0)this.fireHero(keys,dt);this.teamTick?.(dt,core);
    advance(this,dt);enemyFire(this,dt);
    for(let j=s.drops.length-1;j>=0;j--){
      const d=s.drops[j];
      if(d.resource!=='ore'||(distance(hero,d)>84&&!(s.others||[]).some(h=>h.hp>0&&distance(h,d)<=84)&&!s.friends.some(f=>f.type==='scout'&&distance(d,f)<110)))continue;
      const amount=this.bundle(d);
      s.ore+=amount;s.drops.splice(j,1);this.floatText(d,'광물 +'+amount,'#78ffcc');
    }
    const foes=[...s.enemies,...s.bases];
    const turretTargets=s.rules.trial?foes:s.enemies.concat(s.bases.filter(v=>v.boss));
    if((!s.vote||s.vote.locked||s.time<s.next)&&!(s.rules.manual&&!s.allowNext&&s.time>=s.next)){
      for(const key of Object.keys(resources))s[key]+=this.income(key)*dt;
    }
    for(const b of s.buildings){
      if(s.reserve)break;
      b.hp=Math.min(b.maxHp,b.hp+(3*(s.items.alloy??0)+(b.type==='wall'&&s.items.timber&&s.items.alloy?6:0))*dt);
      if((s.hero.role==='builder'||s.others?.some(h=>h.role==='builder'))&&buildings[b.type].gun&&b.type!=='core')b.hp=Math.min(b.maxHp,b.hp+2*dt);
      if(buildings[b.type].gun)this.tower(b,b.type==='core'&&!s.rules.trial?s.enemies:turretTargets);
      if(b.type==='clinic'&&!(s.clinicReady>s.time)){
        const patient=this.nearest(b,[hero,...(s.others||[])].filter(h=>h.hp>0&&h.hp<h.maxHp),this.reach(b));
        if(patient){
          this.healHero(patient,20);
          s.clinicReady=s.time+30-5*(b.level-1);
          this.floatText(patient,'의무소 +1','#ff99aa');
        }
      }
      if(b.type==='workshop')this.support(b,s.buildings,this.reach(b),12*b.level,dt);
      if(b.type==='barracks'&&b.queue.length&&s.friends.length<300){
        const job=b.queue[0];
        job.left-=dt*(1+((hero.role==='captain'||s.others?.some(h=>h.role==='captain'))?.5:0)+.25*(b.level-1)+.35*(s.items.gear||0)+(s.items.gear&&s.items.reactor?.5:0));
        if(job.left<=0&&this.spawn(b,'friends',job.type)){
          s.friends.at(-1).owner=job.owner;
          b.queue.shift();
          if(s.items.bloom)for(const v of s.friends)if(distance(v,b)<150)v.hp=Math.min(v.maxHp,v.hp+18*s.items.bloom);
          for(let n=0;n<(s.items.twin??0)&&this.armySize()<300;n++)this.spawn(b,'friends',job.type,n+1);
        }
      }
    }
    if(s.directedSky&&(s.dark!=null||s.throne)){weather(this,dt);if(!s.sky)s.directedSky=false;}
    if(s.dark!=null)nightSiege(this,core);
    else if(!s.throne){
      this.rush();
      // The 30th-wave lieutenant must spawn before the fort leaves the map.
      if(s.rules.ultra&&s.wave===marchWave(s.rules)&&!s.march)siege(this);
      invasion(this);weather(this,dt);siege(this);
    }
    bossStages(this);
    for(const base of s.bases){
      if(base.hp<=0)continue;
      base.cool=(base.cool??0)-dt;
      if(base.boss)for(const h of [hero,...(s.others||[])])if(distance(h,base)<25)this.hurtHero(h,base.finalForm);
      if(base.boss){
        const home=base.home,away=distance(base,home);
        const wider=base.finalForm&&(s.rules.clears||0)!==3,leash=size*(wider?20:18);
        const local=[hero,...(s.others||[]),...s.friends].filter(v=>v.hp>0&&distance(v,home)<=size*(citadelTiles+(wider?2:0)));
        const mark=this.nearest(base,local.filter(v=>v.type==='hero'),Infinity)||this.nearest(base,local,Infinity);
        if(mark)base.track={x:mark.x,y:mark.y,until:s.time+3};
        if(away>=leash||(!mark&&!(base.track?.until>s.time)))base.returning=true;
        if(away<16&&mark)base.returning=false;
        this.bossRecovery(base,dt);
        if(base.returning){
          base.sweep=0;base.wind=null;base.dash=0;base.repeatMove=null;base.mask=null;
          if(away>10)this.walk(base,home,dt,155,true);
          continue;
        }
        if(!mark&&(base.wind||base.sweep>0||base.dash>0)){hostile(this,base,null,dt);continue;}
        if(!mark){this.walk(base,base.track,dt,117,true);continue;}
        const close=this.nearest(base,s.buildings,39);
        if(!hostile(this,base,close||(distance(base,mark)<285?mark:null),dt)&&distance(base,mark)>72&&away<leash)
          this.walk(base,mark,dt,117*slowFactor(base),true);
        continue;
      }
      const target=this.nearest(base,[hero,...(s.others||[]),...s.friends,...s.buildings],base.boss?320:220);
      if(!base.boss)base.power=(base.id===-2?22:13)*(s.rules.trial?1:1.2+.07*(s.rules.clears||0));
      if(!s.rules.trial&&target&&s.time>=(base.reinforce||0)&&s.enemies.length<220){
        base.reinforce=s.time+14;
        const guards=s.enemies.filter(v=>v.guardBase===base.id).length;
        const group=base.rebuilt?salvagers:base.id===-2?['heavy','caster','sniperBot']:['heavy','caster'];
        for(let i=guards;i<group.length;i++)if(this.spawn(base,'enemies',group[i],i))s.enemies.at(-1).guardBase=base.id;
        this.floatText(base,'수비대 출격','#ff9070');
      }
      hostile(this,base,target,dt);
    }
    const parts=s.throne?.step==='fight'?s.enemies.filter(u=>u.part&&u.hp>0):[];
    const hands=parts.filter(u=>u.side);
    const armyTargets=s.enemies.concat(s.bases).filter(u=>!(u.part==='head'&&u.locked&&u.hp<=u.maxHp/2)),inReach=localTargets(armyTargets,192,s.friends.length);
    for(const unit of s.friends){
      unit.hp=Math.min(unit.maxHp,unit.hp+2*dt*(s.items.medic||0)*(s.items.twin?2:1));
      if(unit.type==='doctor')this.doctor(unit,core,dt);
      const order=unit.order;
      if(!order&&unit.cool>0)continue;
      if(order?.move&&distance(unit,order)>7){this.walk(unit,order,dt,unit.speed*(unit.iced>s.time?.65:1)*(s.sky==="폭설"?.72:s.sky==="폭염"?.85:1));continue;}
      const target=order?.imperial?this.nearest(unit,hands.length?hands:parts,Infinity):(order?.target!=null?armyTargets.find(u=>u.id===order.target&&u.hp>0):null);
      const attack=target||this.nearest(unit,inReach(unit,unit.range),unit.range);
      if(order?.move)unit.order=null;
      if(target&&distance(unit,target)>unit.range)this.walk(unit,target,dt,unit.speed*(unit.iced>s.time?.65:1)*(s.sky==="폭설"?.72:s.sky==="폭염"?.85:1));
      else if(target||attack){
        const victim=target??attack;
        if(!unit.jam48&&unit.cool<=0){
          const power=unit.power*(1+.25*(s.items.squad||0)+.3*this.aura(unit,'depot'))*(unit.type==='lancer'&&victim.id<0?3:1);
          this.hit(unit,victim,power,troops[unit.type].delay,true);
          if(unit.type==='bomber'){
            this.effects.push({kind:'burst',x:victim.x,y:victim.y,r:47,life:.24});
            for(const v of foes)if(v!==victim&&v.hp>0&&distance(v,victim)<47)this.damage(unit,v,power*.7,true,'impact');
          }
        }
      }
      else if(order?.follow){const leader=s.others?.find(v=>v.id===order.leader)||hero;if(distance(unit,leader)>36)this.walk(unit,leader,dt,unit.speed*(unit.iced>s.time?.65:1)*(s.sky==="폭설"?.72:s.sky==="폭염"?.85:1));}
      else if(order&&!order.imperial&&!order.follow&&distance(unit,order)>6)this.walk(unit,order,dt,unit.speed*(unit.iced>s.time?.65:1)*(s.sky==="폭설"?.72:s.sky==="폭염"?.85:1));
    }
    const heroes=[hero,...(s.others||[])],mobile=heroes.concat(s.friends),defenders=mobile.concat(s.buildings);
    const factories=s.buildings.filter(economyTarget);
    const nearDefense=localTargets(defenders,192,s.enemies.length);
    const nearMobile=localTargets(mobile,108,s.enemies.length);
    const adjacent=this.byCell.get(index(cell(hero.x),cell(hero.y)));
    for(const foe of s.enemies){
      if(foe.avatar54){drive54(this,foe,dt);continue}
      if(foe.dummy)continue;
      if(foe.orb33){
        if(s.time>=foe.expire||!foes.some(v=>v.id===foe.master&&v.hp>0)){foe.hp=0;continue;}
        const prey=this.nearest(foe,heroes,Infinity)||hero,d=distance(prey,foe)||1;
        this.move(foe,(prey.x-foe.x)*80*dt/d,(prey.y-foe.y)*80*dt/d);
        if(d<17){this.hurtHero(prey);foe.hp=0;}continue;
      }
      if(foe.hp>0&&foe.frozenKind&&!(foe.iceTime>s.time)){
        foe.iceTime=s.time+4;
        if(foe.frozenKind===4&&distance(foe,hero)<210){
          for(let i=0;i<6;i++){
            const x=hero.x+88*Math.cos(i),y=hero.y+88*Math.sin(i);
            if(this.passable(cell(x),cell(y))){foe.x=x;foe.y=y;break;}
          }
        }
        if(foe.frozenKind===5)for(const v of s.enemies)if(!v.boss&&distance(v,foe)<95)v.iceShield=s.time+2;
        if(foe.frozenKind===2)for(const f of s.friends)if(distance(f,foe)<165)f.iced=s.time+2;
      }
      if(foe.hp<=0)continue;
      if(foe.type==='remains'){
        if(foe.riseAt<=s.time){
          foe.type=foe.original;foe.hp=foe.maxHp=foe.fullHealth;foe.cool=.65;
          this.floatText(foe,'소생','#a9ff90');
        }
        continue;
      }
      for(const h of heroes)if(distance(foe,h)<(foe.boss?25:17))this.hurtHero(h,foe.finalForm||foe.part);
      if(foe.part){
        const prey=this.nearest(foe,heroes,455)||this.nearest(foe,s.friends,370);
        if(foe.side&&s.throne&&!foe.wind){
          const reach=prey&&distance(prey,s.throne)<160?148:70;
          const goal=s.throne.x+foe.side*reach;
          foe.x+=Math.max(-84*dt,Math.min(84*dt,goal-foe.x));
        }
        if(foe.part==='head'&&foe.retreat>s.time){
          if(s.enemies.some(v=>v.retainer===foe.id&&v.hp>0))continue;
          foe.retreat=0;
        }
        hostile(this,foe,prey,dt);continue;
      }
      if(foe.guardBase&&!s.bases.some(v=>v.id===foe.guardBase&&v.hp>0)){foe.hp=0;continue;}
      const pace=foe.speed*(s.sky==='질풍'?1.2:1)*slowFactor(foe);
      if(!foe.boss){
        if(foe.freeze>0||foe.stun>0||foe.root>0)continue;
        if(foe.charm>0){
          const victim=this.nearest(foe,s.enemies.filter(v=>v!==foe&&!(v.charm>0)),175);
          if(victim)this.hit(foe,victim,foe.power,.65,true);
          continue;
        }
        if(foe.fear>0){
          this.move(foe,Math.cos(foe.flee)*pace*dt,Math.sin(foe.flee)*pace*dt);
          continue;
        }
      }
      if(foe.type==='cleaner'){
        let goal=this.nearest(foe,factories,Infinity)||core||hero;
        if(core&&goal!==core&&this.field(cell(goal.x),cell(goal.y),true)[index(cell(foe.x),cell(foe.y))]<0)goal=core;
        if(distance(foe,goal)<36)this.hit(foe,goal,foe.power,.72);
        else this.walk(foe,goal,dt,pace,true);
        continue;
      }
      if(!foe.boss&&(foe.wind||foe.dash>0)&&hostile(this,foe,null,dt))continue;
      const radius=foe.cool>0?Math.min(36,foe.range):Math.max(foe.range,aggroRadius[foe.type]||0);
      const mark=this.nearest(foe,nearDefense(foe,radius),radius);
      const attack=adjacent?.type==='wall'&&distance(foe,adjacent)<foe.range?adjacent:
        mark&&distance(foe,mark)<foe.range?mark:null;
      if(foe.boss)this.bossRecovery(foe,dt);
      if(foe.boss){
        const locked=foe.march&&foe.aggroUntil49>s.time?heroes.find(h=>h.id===foe.aggroPlayer49&&h.hp>0):null;
        const wider=foe.finalForm&&(s.rules.clears||0)!==3;
        const prey=locked||this.nearest(foe,heroes,foe.march?(wider?280:240):(wider?410:360));
        if(prey){
          if(!hostile(this,foe,distance(foe,prey)<270?prey:null,dt)&&distance(foe,prey)>70)this.walk(foe,prey,dt,pace,true);
          continue;
        }
      }
      if(foe.march&&core&&distance(foe,core)>270&&!foe.wind&&!(foe.sweep>0)&&!foe.dash&&!this.nearest(foe,s.buildings,50)){this.walk(foe,core,dt,pace,true);continue;}
      if(hostile(this,foe,mark,dt))continue;
      if(attack&&distance(attack,foe)<36)this.hit(foe,attack,foe.power,.82);
      else {
        const guard=foe.guardBase&&s.bases.find(v=>v.id===foe.guardBase);

        const goal=foe.hunter?(this.nearest(foe,heroes,Infinity)||core):foe.march?core:guard?(distance(foe,guard)>205?guard:this.nearest(foe,defenders.filter(v=>distance(guard,v)<240),265)):this.nearest(foe,nearMobile(foe,108),108)??core??hero;
        if(!goal)continue;
        this.walk(foe,goal,dt,pace,true);
      }
    }
    siege(this);
    for(const u of [...s.enemies,...s.buildings,...s.bases].filter(u=>u.hp<=0)){
      if(u.avatar54){this.floatText(u,"강림 종료","#ffffff");continue}
      if(!s.rules.coop&&u.type==='mine'&&s.buildings.includes(u)&&!u.quakeExempt50){
        const loss=Math.max(0,s.ore*.1);s.ore-=loss;
        this.floatText(u,'채굴기 파괴 · 광물 −10% ('+loss.toFixed(1)+')','#ff947a');
      }
      this.effects.push({kind:'debris',x:u.x,y:u.y,life:.75});
      this.effects.push({kind:'ring',x:u.x,y:u.y,life:.5});
      if(u.frozenKind===6&&s.bolts.length<380)for(let i=0;i<8;i++)s.bolts.push({x:u.x,y:u.y,dx:Math.cos(i*Math.PI/4),dy:Math.sin(i*Math.PI/4),power:10,speed:125,left:112,color:'#a6ffff'});
      if(u.finalForm&&!u.directed&&s.dark==null)s.finalSite={x:u.x,y:u.y};
      if(u.boss&&u.id>0&&(!u.part||u.part==='head')){this.reward(u.title+' 격파');s.ore+=this.share(150);}
      if(['rotRush','rotSpit'].includes(u.type)&&(!u.guardBase||s.bases.some(v=>v.id===u.guardBase&&v.hp>0))){
        u.original=u.type;u.type='remains';u.fullHealth=u.maxHp;u.hp=u.maxHp=Math.ceil(u.fullHealth*.22);u.riseAt=s.time+4;u.wind=null;u.dash=0;
        this.floatText(u,'4초 후 소생','#bafca7');continue;
      }
      if(u.type==='outpost'&&!u.rebuilt&&s.wave<20)(s.ruins??=[]).push({id:u.id,x:u.x,y:u.y,maxHp:u.maxHp});
      if(u.type==='outpost'&&s.dark==null&&!s.march&&!s.throne&&!s.portal){
        s.retaliation=(s.retaliation||0)+1;
      }
      if(u.type==='outpost'){s.ore+=this.share(105);this.reward('전초기지 점령');}
      if(!u.orb33&&u.id>0&&s.enemies.includes(u)&&(!u.guardBase||s.bases.some(v=>v.id===u.guardBase&&v.hp>0))){
        if(this.random()<.07)s.drops.push({x:u.x,y:u.y,part:this.random()<.5?'알약':'기어'});
        s.kills++;s.ore+=this.share(1+2*(s.items.scrap||0));
        if(s.items.scrap&&s.items.drill)s.metal+=this.share(1);
        if(s.kills%5===0)s.wood+=this.share(6*(s.items.mulch||0)*(s.items.spruce?2:1));
        if(s.kills%10===0)s.metal+=this.share(6*(s.items.shardsmith||0));
      }
    }
    for(const list of ['buildings','bases']){
      const survivors=s[list].filter(u=>u.hp>0);
      if(survivors.length!==s[list].length){s[list]=survivors;this.grid();}
    }
    s.enemies=s.enemies.filter(u=>u.hp>0);
    s.unresolved=s.unresolved.filter(wave=>{
      if(wave>=15&&wave<=18&&s.sweepUntil>s.time)return true;
      if(s.pending.some(o=>o.wave===wave)||s.enemies.some(u=>u.wave===wave))return true;
      if(s.dark!=null){s.next=s.restUntil=s.time+25;s.ore+=this.share(400);s.wood+=this.share(80);}
      if(!s.rules.trial&&s.wave===wave&&s.dark==null){
        const half=s.rules.hexes?.includes('정비 시간 절반');
        const weekly=wave%7===0;
        s.next=Math.max(s.next,s.time+(weekly?105:30));
        if(half)s.next=s.time+(s.next-s.time)/2;
        s.restUntil=s.next;
        if(weekly){this.openMarket();s.wood+=this.share(35);s.metal+=this.share(15);}
        this.floatText(s.hero,weekly?'정비 · 목재 +35 합금 +15':'방어 성공');
      }
      return false;
    });
    if(s.throne?.step==='fight'&&!s.enemies.some(e=>e.id===s.throne.head))s.throne.step='defeated';
    s.friends=s.friends.filter(u=>u.hp>0);
    if(hero.hp<=0&&core?.hp>0&&(hero.revive||s.items.reviveKit)&&(s.dark==null||s.ore>=5000)){
      if(s.dark!=null){s.ore-=5000;s.metrics.spent+=5000;}
      const full=!!hero.revive;
      if(full)hero.revive=0;
      else if(--s.items.reviveKit===0)delete s.items.reviveKit;
      hero.hp=Math.ceil(hero.maxHp*(full?1:.5)/10)*10;hero.safe=s.time+4;
      for(const [dx,dy] of directions){
        if(this.passable(cell(core.x)+dx,cell(core.y)+dy,true)){
          hero.x=core.x+dx*32;hero.y=core.y+dy*32;break;
        }
      }
      this.floatText(hero,'부활 · 4초 무적','#afffcc');
    }
    this.teamRevive?.(core);
    if(s.rules.practice)return this.finishFrame(dt);
    if((hero.hp<=0&&!s.others?.some(h=>h.hp>0))||(s.built&&!s.buildings.some(u=>u.type==='core')))s.status='lost';
    else if(s.dark!=null){
      if(s.dark===10&&!s.unresolved.length){s.darkCleared=true;s.trueEnd=!s.rules.beginner;s.status='won';}
    }
    else if(!s.rules.endless&&((s.rules.trial&&s.time>=300)||((!s.throne||s.throne.step==='defeated')&&!s.bases.some(u=>u.type==='enemycore')&&!s.enemies.some(v=>v.boss&&(v.wave===30||v.wave===35||v.march))))){
      if(s.hiddenFight){
        s.hiddenEnding=true;
        if(core&&core.hp>0){s.portal=true;s.vote=null;s.unresolved=[];s.pending=[];s.market=null;}
        else s.status='won';
      }
      else if(s.rules.region==='ice'&&!s.rules.beginner&&!s.rules.superHard&&!s.rules.ultra&&!s.bases.length){
        const pos=s.finalSite||hero;
        const boss={id:s.id++,x:pos.x,y:pos.y,type:'heavy',speed:78,march:true,order:null};
        crownBoss(s,boss,true,'winterStar');boss.zone='빙하 협곡';boss.cool=2;
        s.enemies.push(boss);s.hiddenFight=true;s.march=true;s.vote=null;s.pending=[];
        this.floatText(hero,'빙하 아래에서 겨울별이 깨어났다','#87f7ff');
      }
      else if((s.rules.ultra||s.rules.superHard)&&(!core||core.hp<=0))s.status='lost';
      else if((s.rules.superHard||s.rules.ultra)&&!s.afterMask){
        const origin=s.finalSite||s.throne||hero;
        const mask={id:s.id++,x:origin.x,y:origin.y,type:'heavy',speed:94,march:true,order:null};
        crownBoss(s,mask,true,'flux');mask.zone='최후의 추격';mask.cool=2;
        s.enemies.push(mask);s.afterMask=true;s.march=true;s.bolts=[];s.vote=null;s.pending=[];
        this.floatText(mask,'천면인마 · 마지막 추격','#ff8af5');
      }
      else if(core&&core.hp>0&&!s.rules.trial&&(s.rules.ultra||s.rules.superHard||s.rules.beginner||s.rules.expedition)){
        s.portal=true;s.vote=null;s.unresolved=[];s.pending=[];s.market=null;
      }else s.status='won';
    }
    if(s.status==='lost'&&s.dark!=null){s.darkLost=true;if(!s.rules.ultra&&!s.rules.superHard)s.status='won';}
    this.finishFrame(dt);
  }
  finishFrame(dt){
    for(const e of this.effects)e.life-=dt;
    this.effects=this.effects.filter(e=>e.life>0);
    this.reveal();
  }
  gatheringProductionStopped(){
    const s=this.state,a=s.throne;
    return !!(a&&(a.troops!=null||(a.step==='seal'&&s.time>=a.opened+60)));
  }
  productionRate(b,level=b.level){
    if(this.gatheringProductionStopped())return 0;
    return this.baseProduction(b,level)*(this.state.rules.ultra?.75:1);
  }
  baseProduction(b,level){
    const m=this.state.items;
    if(b.type==='forge')return .48*level*(1+.5*(m.reactor||0));
    const scale=(b.type==='mine'?[0,1,1.3,1.6]:[0,1,1.25,1.5])[level];
    if(b.type==='mill')return .65*scale*(1+.4*(m.timber||0));
    const vein=terrainAt(this.map,cell(b.x),cell(b.y))===tiles.ore;
    return (vein?1.1:.55)*scale*(1+.35*(m.drill||0));
  }
  income(key='ore'){
    if(this.gatheringProductionStopped())return 0;
    const s=this.state;
    const facility={ore:'mine',wood:'mill',metal:'forge'}[key];
    let total=0;
    for(const b of s.buildings){
      if(b.type==='core')total+=({ore:.8,wood:.2,metal:.1})[key]*(s.rules.ultra?.75:1);
      if(b.type===facility)total+=this.productionRate(b);
    }
    return this.share(total);
  }
}

export function cameraFor(hero,zoom=1,vw=768,vh=512){
  const w=vw/zoom,h=vh/zoom;
  return {zoom,w,h,x:clamp(Math.floor(hero.x-w/2),0,width*size-w),y:clamp(Math.floor(hero.y-h/2),0,height*size-h)};
}

function direct54(b,c,announce){
 const s=b.state,h=s.hero,u=s.enemies.find(v=>v.avatar54);
 if(c.op==='recall'){
   s.enemies=s.enemies.filter(v=>!v.avatar54&&(!u||v.master!==u.id));
   b.walk54=null;if(u)announce('관리자가 전장을 떠났습니다');return true;
 }
 if(!s.built||s.portal||s.status!=='playing')return false;
 if(c.op==='descend'){
   if(u)return false;
   for(let i=0;i<72;i++){
     const a=i*2.4,r=148+(i%4)*24,x=cell(h.x+r*Math.cos(a)),y=cell(h.y+r*Math.sin(a));
     if(!inMap(x,y)||!b.passable(x,y))continue;
     const v={id:s.id++,avatar54:true,directed:true,x:center(x),y:center(y),type:'heavy',boss:'ram',hp:50000,maxHp:50000,
       title:'관리자 강림',tint:'#ecffff',aim:0,cycle:0,stage:2,range:450,speed:190,cool:0,power:46,order:null};
     s.enemies.push(v);b.walk54=null;b.effects.push({kind:'burst',x:v.x,y:v.y,r:92,life:.55,color:'#ffffff'});
     announce('✦ 관리자 강림 ✦');return true;
   }
   return false;
 }
 if(!u||u.hp<=0)return false;
 if(c.op==='drive'){
   b.walk54={x:c.x,y:c.y,end:performance.now()+420};return true;
 }
 if(c.op==='spell'){
   const id=c.form,k=c.skill;
   if(!(id==='gauntlet'||Object.hasOwn(monarchs,id))||!spells54(id,monarchs[id]?.[2]||'').includes(k))return false;
   if(u.wind||u.sweep>0||u.dash>0||u.cool>0||u.repeatMove)return false;
   const target=b.nearest(u,[h,...(s.others||[])].filter(v=>v.hp>0),Infinity)||h;
   u.tint=monarchs[id]?.[1]||'#ffeebb';
   cast54(b,u,target,id,k);return true;
 }
 return false;
}
 const mobs='dart42 hook42 drum42 raider heavy runner caster sniperBot gyro boneBlade boneThrow siegebot medusa stalker forker echoBot cleaner rotRush rotSpit'.split(' ');
 const climates=['맑음','폭우','질풍','지진','폭염','유성우','자기 폭풍','폭설','우박','혹한','크레바스'];
 function field54(b,c,announce){
   if(["drive","spell","descend","recall"].includes(c.op))return direct54(b,c,announce);
   const s=b.state,h=s.hero;
   if(c.op==='notice'){announce(c.text,c.all);return true}
   if(!s.built||s.portal)return false;
   if(c.op==='sky'&&climates.includes(c.id)){
     s.strikes=[];s.sky=c.id==='맑음'?null:c.id;s.lastSky=s.sky;
     s.skyEnd=s.time+c.duration;s.nextStrike=s.time+2;s.nextSky=s.skyEnd+82;
     s.directedSky=!!s.sky;
     announce('기후 변경 · '+c.id+(s.sky?' '+c.duration+'초':''));return true;
   }
   if(c.op==='module'&&Object.hasOwn(modules,c.id)&&!modules[c.id].retired41){
     if(h.focus||h.pendingFocus||s.caches.length>=100)return false;
     s.caches.push({id:c.id,x:h.x,y:h.y,reason:'관리자 보급'});
     b.effects.push({kind:'ring',x:h.x,y:h.y,life:.8});
     announce(modules[c.id].name+' · 개척자 위치에 보급');return true;
   }
   const boss=Object.hasOwn(monarchs,c.id);
   if(c.op!=='mob'||(!boss&&!mobs.includes(c.id))||s.enemies.length+c.count>350||
      (boss&&(c.count!==1||s.enemies.filter(v=>v.directed&&v.boss).length>=3)))return false;
   const spots=[];
   for(let i=0;i<64&&spots.length<c.count;i++){
     const a=i*2.4,r=210+30*(i%5),x=cell(h.x+Math.cos(a)*r),y=cell(h.y+Math.sin(a)*r);
     if(!inMap(x,y)||!b.passable(x,y))continue;
     const spot={x:center(x),y:center(y)};
     if([...spots,...s.enemies,...s.friends].some(v=>distance(spot,v)<28))continue;
     spots.push(spot);
   }
   if(spots.length<c.count)return false;
   for(const spot of spots){
     if(!b.spawn({x:spot.x+size,y:spot.y},'enemies',boss?'heavy':c.id))return false;
     const u=s.enemies.at(-1);Object.assign(u,spot,{directed:true});
     delete u.frozenKind;delete u.title;u.type=boss?'heavy':c.id;
     if(boss){
       const red=s.red;
       crownBoss(s,u,['flux','riders','static34','umbra','eclipse','omega','winterStar'].includes(c.id),c.id);
       s.red=red;u.range=205;u.speed=54;
     }
     u.hp=u.maxHp=Math.max(1,Math.round(u.maxHp*c.strength/100));u.power*=c.strength/100;
     u.cool=1.5;b.effects.push({kind:'ring',...spot,life:.8});
   }
   announce((monarchs[c.id]?.[0]||'적 병력')+' × '+c.count+' · '+c.strength+'% 소환');return true;
 }

export {field54};
function signal54(b){
 const s=b.state,u=s.enemies.find(v=>v.avatar54&&v.hp>0);
 if(!u)return null;
 const t=b.nearest(u,[s.hero,...(s.others||[])].filter(h=>h.hp>0),Infinity)||s.hero;
 return [Math.ceil(u.hp),Math.ceil(Math.max(0,u.cool||0,u.wind?.left||0,u.dash||0,u.sweep||0)*10),Math.round(t.x-u.x),Math.round(t.y-u.y),u.wind||u.repeatMove?1:0];
}
export {signal54};
