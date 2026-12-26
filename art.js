import {upgrades} from './outpost.js';
import {pixelPet} from './wing.js';
import {size,width,height,index,buildings,resources,wallPath,troops} from './data.js';
const colors=['#304b44','#11354b','#282f3e','#203937','#2c4543','#413c41','#07152b'];
const hash=(x,y,n=0)=>((Math.imul(x+31,1597334677)^Math.imul(y+61,3812015801)^Math.imul(n+15,2654435761))>>>0)%997;
const block=(ctx,c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x|0,y|0,w,h);};
function stone(ctx,x,y,c='#676861'){
  block(ctx,'#292e2e',x,y+5,12,6);block(ctx,c,x+1,y+2,10,6);block(ctx,'#919080',x+3,y,6,3);block(ctx,'#444846',x+3,y+7,8,3);
}
function tree(ctx,x,y){
  block(ctx,'#10233088',x+2,y+16,19,7);block(ctx,'#655c48',x+9,y+12,3,9);
  const shade=hash(x,y)%2;
  for(let i=2;i>=0;i--){
    const w=5+i*2;
    for(let j=0;j<5;j++){
      const a=Math.round(w*(.36+j*.16)),dy=y-3+5*i+2*j;
      block(ctx,'#102731',x+10-a,dy,2*a+1,3);
      block(ctx,shade?'#246353':'#24524c',x+10-a,dy,2*a-2,2);
      block(ctx,shade?'#5d9569':'#41836a',x+10-a,dy,a,1);
    }
  }
  block(ctx,'#9dbb77',x+8,y-2,3,2);
}
export function terrainArt(map,region){
  const canvas=document.createElement('canvas');canvas.width=width*size;canvas.height=height*size;
  const ctx=canvas.getContext('2d');
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const a=x*size,b=y*size,t=map[index(x,y)];
    block(ctx,colors[t],a,b,32,32);
    for(let n=0;n<12;n++){
      const h=hash(x,y,n);
      const palette=t===1?['#345361','#2d4854','#496972']:['#38584d','#264039','#43685a','#325647'];
      block(ctx,palette[h%palette.length],a+h%28,b+(h>>4)%30,2+h%4,t===1?1:2);
    }
    if(t===0){
      for(let i=0;i<3;i++){
        const q=hash(x,y,i+25),gx=a+q%26,gy=b+(q>>3)%26;
        block(ctx,'#1d3638',gx,gy+4,6,2);
        block(ctx,'#558467',gx,gy+2,2,3);block(ctx,'#669472',gx+3,gy,1,4);
        if(q%19===0)block(ctx,'#e8c47d',gx+2,gy,3,2);
      }
    }
    if(t===1) {
      for(const d of [-1,1])if(map[index(x,y+d)]!==1){
        const edge=d===1?b+29:b;
        block(ctx,'#467471',a,edge,32,3);block(ctx,'#84b2a0',a,edge+1,32,1);
      }
      if(map[index(x-1,y)]!==1){block(ctx,'#706b51',a,b,3,32);block(ctx,'#496169',a+3,b,2,32);}
      if(map[index(x+1,y)]!==1){block(ctx,'#706b51',a+29,b,3,32);block(ctx,'#496169',a+27,b,2,32);}
    }
    if(t===2){stone(ctx,a+1,b+3);stone(ctx,a+15,b+7,'#555c5d');stone(ctx,a+9,b+20);}
    if(t===3){tree(ctx,a,b+1);tree(ctx,a+12,b+9);}
    if(t===4)for(let n=0;n<4;n++){
      const h=hash(x,y,n),u=a+3+h%22,v=b+3+(h>>4)%21;
      block(ctx,'#344e49',u-2,v+4,9,5);block(ctx,'#589e89',u,v,5,7);block(ctx,'#8ed2b4',u+1,v,2,4);
    }
    if(t===5){block(ctx,'#373936',a+2,b+3,27,23);block(ctx,'#68675a',a+3,b+4,24,4);block(ctx,'#5c5b50',a+3,b+9,4,13);block(ctx,'#696458',a+14,b+21,12,3);}
    if(t===0&&hash(x,y)%7===0)stone(ctx,a+7,b+12,'#5b604d');
  }
  if(region==='ice'){
    ctx.fillStyle='rgba(85,176,248,.29)';ctx.fillRect(0,0,canvas.width,canvas.height);
    for(let i=0;i<map.length;i++){
      const x=i%width*32,y=Math.floor(i/width)*32;
      if(map[i]===6){
        for(let j=0;j<8;j++){
          const fx=x+10+(j*7%12);
          block(ctx,'#91d4ec',fx-5,y+j*4,4,4);block(ctx,'#517aa4',fx+3,y+j*4,5,4);
        }
      }
      if(map[i]===1){block(ctx,'#95d9ef',x,y,32,4);block(ctx,'#dafaff',x+5,y+4,4,7);block(ctx,'#c3efff',x+20,y+4,3,4);}
      else if(i%3===0)block(ctx,'#cdfaff',x+i%23,y+i%19,4,2);
    }
  }
  return canvas;
}
function landmark(ctx,b,t){
 const ink='#101b28',steel='#586e83',shine='#b6cbd1',gold='#ffbd53',mint='#55f6d4',lv=b.level||1;
 ctx.save();ctx.translate(b.x,b.y);
 const r=(c,x,y,w,h)=>block(ctx,c,x,y,w,h);
 const panel=(x,y,w,h,c=steel)=>{
   r(ink,x,y,w,h);r(c,x+2,y+2,w-4,h-5);r(shine,x+2,y+2,w-5,2);r('#10182966',x+w-5,y+4,3,h-7);
 };
 const flag=(x,y,c)=>{
   r(ink,x,y,2,22);r(gold,x,y,2,2);
   for(let i=0;i<12;i++)r(c,x+i+2,y+2+Math.sin(t*5-i*.38),1,7-(i>8?i-8:0));
 };
 const pad=b.type==='core'?19:b.type==='turret'?10:14;
 r('#10162788',-pad+2,6,pad*2+3,10);
 if(b.type==='clearLand'){
   panel(-14,-10,28,21,'#d09239');r(ink,-12,-3,24,5);
   for(let i=-12;i<=6;i+=8)r('#ffc04a',i,-3,4,5);
   r(ink,-6,-16,12,6);r('#ffe3a5',-4,-14,8,3);
   r('#96fff9',-3,3,6,3);
 }else if(b.type==='core'){
   panel(-16,-13,32,27,'#287b83');
   for(const x of [-18,9]){
     panel(x,-17,10,30);r(mint,x+3,-12,4,7);r('#263549',x+3,2,4,8);
   }
   panel(-10,-26,20,24,'#1e5367');r(mint,-7,-20,14,5);r('#ebffff',-5,-20,7,2);
   r(ink,-6,0,12,13);r(gold,-4,1,8,2);
   for(let i=0;i<3;i++)r(steel,-6-i,7+i*3,12+i*2,2);
   flag(1,-40,gold);
 }else if(b.type==='barracks'){
   panel(-15,-6,30,20,'#7b432d');
   for(let i=0;i<6;i++){
     r(ink,-16+2*i,-5-i*2,32-4*i,4);
     r(i===5?'#ffd489':'#ec6943',-14+2*i,-5-i*2,28-4*i,2);
   }
   r(ink,-8,0,16,13);r('#fce395',-5,1,10,2);
   r('#ffb946',-1,-10,3,8);r('#ffb946',-4,-8,9,3);flag(-12,-23,'#fe6d4e');
 }else if(b.type==='mine'){
   panel(-14,5,28,10);
   for(const sign of [-1,1])for(let i=0;i<8;i++){
     r(ink,sign*(10-i)-3,5-i*3,6,5);r(gold,sign*(10-i)-1,5-i*3,3,3);
   }
   const y=-12+Math.round(Math.sin(t*6)*4);
   r(ink,-2,-17,4,23);r(mint,-3,y,6,9);r('#fffbd6',-1,y+8,2,4);
   panel(-8,-23,16,9,'#b57834');r(gold,-6,-20,12,3);
   for(let i=0;i<3;i++)r(mint,-10+i*7,9,4,2);
 }else if(b.type==='mill'){
   panel(-10,-15,19,28,'#b77947');
   for(let i=0;i<3;i++){
     r(ink,-14,1+4*i,19,5);r('#c68045',-13,2+4*i,15,3);r('#ffda8e',0,2+4*i,4,3);
   }
   ctx.save();ctx.translate(0,-12);ctx.rotate(t*1.5);
   for(let i=0;i<4;i++){r(ink,-1,-16,7,17);r('#ffe4ab',0,-15,4,11);r('#ac6143',0,-14,4,3);ctx.rotate(Math.PI/2);}
   r(gold,-2,-2,5,5);ctx.restore();
 }else if(b.type==='forge'){
   for(const x of [-12,3]){
     const y=x<0?-28:-21;
     panel(x,y,10,30,'#8b5044');r('#fe7e41',x+2,y+5,6,3);
     for(let i=0;i<3;i++){const k=(t*12+i*5)%16;r('#d5cbb080',x+3+k/3,y-3-k,3+k/4,3+k/4);}
   }
   panel(-14,-9,28,23,'#8b4351');
   r(ink,-10,-4,20,15);r('#f14e21',-8,0,16,8);
   for(let i=0;i<5;i++)r(i%2?gold:'#fff296',-7+i*3,4+Math.sin(t*9+i)*3,3,5);
 }else if(b.type==='mortar'){
   panel(-15,-4,30,17,'#92564d');
   for(const x of [-14,8])panel(x,-8,7,20);
   for(let i=0;i<5;i++)panel(-9+i,-9-i*3,17,11,'#a77853');
   r(ink,-2,-18,11,5);r('#ff7d43',0,-17,6,2);
 }else if(b.type==='rail'){
   panel(-13,-6,26,19,'#71528c');
   ctx.save();ctx.rotate(b.aim??-.82);
   for(const y of [-6,2]){r(ink,-7,y,32,5);r('#c78dff',-4,y+1,27,2);}
   panel(-11,-8,13,17,'#a685eb');r('#f0bcff',-5,-4,3,9);ctx.restore();
 }else if(b.type==='icegun'||b.type==='tesla'){
   const ice=b.type==='icegun',col=ice?'#55edff':'#ffe463';
   panel(-11,0,22,14,ice?'#258fbb':'#ae6759');
   panel(-6,-14,12,20);
   if(ice){
     const y=-15+Math.round(Math.sin(t*3)*2);
     for(let i=-8;i<=8;i++){const z=8-Math.abs(i);r(col,-z,y+i,2*z+1,1);r('#e0ffff',-z,y+i,z,1);}
     for(const side of [-12,8])r(col,side,-9,4,13);
   }else{
     for(let i=0;i<4;i++)r(col,-9+i,-3-i*5,18-2*i,3);
     r('#fff4cd',-2,-25,4,7);r(col,-5,-23,10,3);
     r('#fff',-5+Math.sin(t*9)*8,-29,3,3);
   }
 }else if(b.type==='heartPlant'){
   panel(-15,-2,30,16,'#345469');
   panel(-10,-21,20,22,'#133246');
   for(const x of [-15,10]){panel(x,-14,5,22,'#50839a');r('#dd9655',x,-11,5,4);}
   const y=-17+Math.round(Math.sin(t*4));
   ['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,j)=>{
     for(let i=0;i<7;i++)if(row[i]==='1')r(j<2?'#aaffff':'#47cbfa',i*2-7,y+j*2,2,2);
   });
   for(let i=0;i<3;i++)r(i===Math.floor(t*4)%3?'#beffff':'#37899d',i*5-7,6,4,3);
 }else if(b.type==='clinic'){
   panel(-15,-6,30,19,'#3e817e');panel(-10,-20,20,21,'#ffe6cf');
   r('#a33955',-2,-17,4,13);r('#ce4054',-6,-13,12,5);
   r(ink,-5,2,10,11);r('#81ece1',-3,3,6,4);
   for(const x of [-14,9])r(Math.sin(t*4)>0?'#affff1':'#48bcb7',x,-4,5,6);
 }else if(b.type==='beacon'){
   panel(-12,2,24,11);r(ink,-3,-26,6,30);r(mint,-1,-24,2,25);
   for(const k of [-1,1])for(let j=0;j<3;j++)r('#80ffd9',k*(5+j*4)-1,-20-j*2,2,6+4*j);
   r('#ffee9d',-3,-28,6,6);
 }else if(b.type==='depot'||b.type==='workshop'){
   const fix=b.type==='workshop';
   panel(-15,-7,30,21,fix?'#348576':'#a57843');panel(-11,-15,22,11);
   if(fix){r('#9fffc4',-3,-11,6,19);r('#9fffc4',-9,-5,18,6);}
   else{flag(5,-28,gold);for(let i=0;i<3;i++){panel(-12+i*8,0,9,12,'#c48c47');r(gold,-10+i*8,5,5,2);}}
 }else if(b.type==='turret'){
   panel(-10,-4,20,16);r(ink,-7,-12,14,16);
   ctx.save();ctx.translate(0,-4);ctx.rotate(b.aim??-.75);
   for(let j=0;j<lv;j++){
     const y=5*j-(lv-1)*2;
     r(ink,1,y-3,19,6);r(shine,3,y-2,16,2);r(gold,15,y-2,3,3);
     if(b.cool>.35)r('#fff6aa',20,y-2,6,4);
   }
   panel(-8,-8,15,16,'#48869b');r(mint,-5,-3,4,6);ctx.restore();
 }else{
   const n=b.type==='enemycore'?1.25:1;
   ctx.scale(n,n);
   for(let i=-1;i<=1;i++){
     const x=i*13,y=i===0?-31:-19;
     panel(x-6,y,13,14-y,'#75334f');
     for(let j=0;j<4;j++)r('#381c38',x-6+j,y-j*3,13-2*j,3);
     r('#ff3b53',x-3,y+5,7,10);r('#ffc39b',x-1,y+6,3,6);
   }
   r(ink,-9,0,18,14);r('#ff743c',-6,1,12,3);
 }
 if(lv>1){
   for(let i=0;i<lv;i++)r(lv===3?gold:mint,-6+i*5,10,3,4);
   for(const side of [-1,1]){
     const x=side*(pad-2)-2;
     panel(x-1,lv===3?-16:-4,7,lv===3?30:18);
     r(lv===3?gold:mint,x+1,lv===3?-11:0,3,8);
     if(lv===3)r('#fff8ad',x+1,-19,3,4);
   }
 }
 ctx.restore();
}
function structure(ctx,b,battle){
  if(b.type!=='wall')return landmark(ctx,b,battle.state.time);
  const x=b.x|0,y=b.y|0,enemy=b.id<0,wall=b.type==='wall';
  const light=enemy?'#eb826d':b.level>=3?'#e8c477':b.level===2?'#9be1c2':'#76c2ad';
  block(ctx,'#10192366',x-12,y+6,31,13);
  if(b.level>=2){
    for(const side of [-1,1]){
      const a=x+side*14-2;
      block(ctx,'#101d28',a-1,y-18,7,30);
      block(ctx,light,a,y-16,5,23);
      block(ctx,'#334452',a,y-12,5,12);
      if(b.level===3){
        block(ctx,'#ffca70',a-1,y-22,7,5);
        block(ctx,'#fff7c1',a+1,y-25,3,4);
      }
    }
  }
  if(wall) {
    block(ctx,'#232b2e',x-16,y-8,32,18);
    block(ctx,b.level>1?'#687a7c':'#565e5a',x-16,y-10,32,11);
    block(ctx,'#88948a',x-16,y-10,32,2);
    const tx=Math.floor(x/size),ty=Math.floor(y/size);
    for(const dy of [-1,1]){
      if(battle.byCell.get(index(tx,ty+dy))?.type==='wall'){
        block(ctx,'#232b2e',x-9,y+(dy<0?-16:0),18,16);
        block(ctx,'#677371',x-8,y+(dy<0?-16:0),13,16);
      }
    }
    for(const side of [-1,1]){
      const join=battle.byCell.get(index(tx+side,ty))?.type==='wall';
      const edge=x+side*12-2;
      block(ctx,'#263442',edge,y-11,5,20);
      block(ctx,join?'#94aaa9':light,edge+1,y-9,3,5);
      block(ctx,'#637c84',edge+1,y+2,3,5);
    }
    block(ctx,light,x-6,y-4,12,3);
  }
}
const suits={drifter:['#23618e','#9cefff','#fff8ad'],
  pioneer:['#422766','#62ffe0','#ffe6a3'],weaver:['#614a91','#f598fb','#beffff'],reaper:['#343047','#bf97ff','#faedff'],oracle:['#2c6178','#67f2ff','#fffbbe'],
  pyro:['#933836','#ffa045','#ffeeb8'],nomad:['#277a76','#acffb9','#ffffff'],wardenX:['#937432','#ffe588','#fffdca'],
  forker:['#782737','#ff7751','#fff7af'],gyro:['#733066','#ff83e2','#fff1aa'],echoBot:['#873e28','#ffae45','#ffffaf'],
  stalker:['#692657','#ff6995','#fffadc'],siegebot:['#5e2935','#ff722f','#ffdc91'],medusa:['#5c369d','#ab85ea','#dfff6c'],
  chemist:['#54946a','#b5ff7d','#ffffff'],
  builder:['#c05731','#ffe883','#b9ffea'],
  captain:['#74489d','#ffba73','#fffec6'],
  doctor:['#297d69','#c7ffee','#5afcb9'],
  bomber:['#ac4437','#ff9749','#feef90'],
  lancer:['#495978','#a1aefe','#ffce68'],
  sniperBot:['#a31751','#fe588e','#fff9cf'],

  guard:['#4165ac','#94cfff','#ffffbb'],
  scout:['#6b9336','#cbeb62','#d9ffff'],
  ranger:['#744bb3','#d6aeff','#ecff77'],
  warden:['#305a84','#a3dfff','#ffffff'],
  tracker:['#788743','#e6ff62','#ffffff'],
  hero:['#e59937','#ffdf83','#94ffff'],
  soldier:['#318c87','#7fe4ba','#defbf6'],
  heavy:['#a54346','#ff9166','#ffeb88'],
  cleaner:['#6a4253','#ffc639','#eaffff'],boneThrow:['#958997','#fff6c6','#ed6565'],boneBlade:['#625a72','#ffedd4','#ff6252'],
  rotSpit:['#437844','#a2ff67','#f3ff98'],rotRush:['#446661','#85ba5a','#ff9b72'],remains:['#513849','#b4d965','#ffffff'],
  runner:['#c35034','#ffb735','#ffedac'],
  caster:['#794989','#e495ff','#fcddff'],
  raider:['#9c3641','#eb6550','#ffe0b2']
};
// Bake repeated poses into a bounded sprite sheet. Heroes, bosses and
// continuously rotating units keep their full aim/animation precision.
const poses=new Map();
let poseSheet;
function drawUnit(ctx,u){
 if(u.type==='hero'||u.type==='gyro')return actor(ctx,u);
 const angle=(u.cool>0?u.aim:u.heading)??u.aim??Math.PI/2;
 const stride=Math.round(Math.sin((u.step??0)/5)*2);
 const key=u.type+':'+(u.variant||0)+':'+(u.chill>0)+':'+stride+':'+angle;
 let slot=poses.get(key);
 if(slot==null){
   if(!poseSheet){
     poseSheet=document.createElement('canvas');
     poseSheet.width=48*24;poseSheet.height=48*20;
   }
   slot=poses.size;
   if(slot>=480){
     const oldest=poses.keys().next().value;
     slot=poses.get(oldest);poses.delete(oldest);
   }
   poses.set(key,slot);
   const x=slot%24*48,y=Math.floor(slot/24)*48,c=poseSheet.getContext('2d');
   c.clearRect(x,y,48,48);
   actor(c,{...u,x:x+24,y:y+26});
 }
 ctx.drawImage(poseSheet,slot%24*48,Math.floor(slot/24)*48,48,48,Math.round(u.x)-24,Math.round(u.y)-26,48,48);
}
function actor(ctx,u){
  const [armor,trim,visor]=suits[u.role]||suits[u.type];
  const x=Math.round(u.x),y=Math.round(u.y);
  const heading=u.cool>0?u.aim:u.heading;
  const angle=heading??u.aim??Math.PI/2;
  const dx=Math.round(Math.cos(angle)),dy=Math.round(Math.sin(angle));
  const stride=Math.round(Math.sin((u.step??0)/5)*2);
  const size=u.type==='heavy'?3:u.type==='runner'?-1:0;
  const ink='#131d28';
  block(ctx,'#111a2477',x-9-size,y+5,20+size*2,6);
  ctx.save();ctx.translate(x,y-Math.abs(stride));
  const rect=(c,a,b,w,h)=>block(ctx,c,a,b,w,h);
  if(u.type==='remains'){
    rect(ink,-12,0,24,8);rect(trim,-10,1,7,5);rect(armor,-2,2,13,4);rect('#f3ffa1',-1,-9,2,8);rect('#f3ffa1',-4,-7,8,2);ctx.restore();return;
  }
  for(const side of [-1,1]){
    rect(ink,side*4-2,3+side*stride,5,7);
    rect('#566472',side*4-1,4+side*stride,3,3);
  }
  rect(ink,-8-size,-8,16+size*2,14);
  rect(armor,-6,-7,12,11);
  rect('#283348',-4,-4,8,7);
  rect(trim,-3,0,6,2);
  for(const side of [-1,1]){
    const shoulder=side*(7+size)-2;
    rect(armor,shoulder,-6,5,8);
    rect(trim,shoulder,-7,5,3);
    rect(ink,shoulder,2,5,2);
  }
  if(u.type==='caster'){
    rect('#582c65',-10,3,20,5);
    rect(trim,-8,6,16,2);
  }
  if(u.type==='hero'){
    rect('#a34828',-dx*9-5,-3,10,4);
    rect('#f77a3f',-dx*12-4,-2+stride,7,3);
  }
  ctx.translate(dx,-1);
  rect(ink,-7,-13-size,14,12+size);
  rect(ink,-5,-15-size,10,3);
  rect(armor,-6,-12-size,12,9+size);
  rect(trim,-4,-14-size,8,3);
  rect(trim,-6,-11-size,3,3);
  rect('#293544',-5,-9+dy*2,10,5);
  if(dy>=0)rect(u.chill>0?'#59dfff':visor,-4+dx*2,-8+dy*2,8,2);
  if(['raider','runner','heavy','caster','stalker','rotRush','rotSpit','forker'].includes(u.type)){
    const r=10+size,top=-19-size;
    const skin=u.type.startsWith('rot')?'#b3d07c':u.type==='caster'?'#c298d2':'#f49b89';
    rect(ink,-r,top+4,r*2,13+size);rect(ink,3-r,top+1,2*r-6,18+size);
    rect(ink,6-r,top,2*r-12,2);rect(armor,2-r,top+5,r*2-4,10+size);
    rect(trim,4-r,top+3,r*2-8,6);rect('#ffffff90',5-r,top+3,5,2);
    if(dy>=0){
      rect(skin,2-r,top+7,2*r-4,8+size);rect(skin,4-r,-6,2*r-8,4);
      for(const k of [-1,1]){
        const x=k*4+dx-2;
        rect('#241726',x,-11,4,5);rect('#ffdb63',x+1,-10,2,2);
        rect(ink,x-k,-12,4,2);
        rect('#b44a53',k*6-1,-5,2,1);
      }
      rect(ink,-2,-4,4,3);
      {rect('#fff4bd',-2,-4,1,2);rect('#fff4bd',1,-4,1,2);}
    }
    for(const k of [-1,1]){
      rect(ink,k*(r-2)-2,top-3,5,9);rect(trim,k*(r-2)-1,top-2,3,6);
      rect(ink,k*(r-1)-1,top-5,3,4);
    }
  }
  if(u.type==='doctor'){rect('#e84855',-2,-18,4,10);rect('#e84855',-5,-15,10,4);}
  if(u.type==='bomber'){rect('#412c30',-12,-9,6,15);rect('#ffae49',-11,-8,4,7);}
  if(u.type==='lancer'){rect('#b0b2f4',-12,-8,5,15);rect('#b0b2f4',7,-8,5,15);}
  if(u.type==='guard'){rect(ink,-11,-8,10,16);rect(trim,-10,-7,8,13);rect(armor,-8,-6,4,11);}
  if(u.type==='ranger'){rect(trim,-8,-14,16,2);rect(trim,4,-18,3,5);}
  if(u.type==='scout'){rect(trim,-9,-9,18,2);}
  if(u.role==='pioneer'){rect(trim,-10,-16,20,2);rect(visor,-2,-20,4,6);rect('#ab74e6',-11,-6,4,14);rect(trim,-12,7,6,2);}
  if(u.role==='chemist'){rect('#e6ffeb',-6,-16,12,4);rect('#ec425e',-1,-18,3,7);rect('#ec425e',-3,-16,7,3);}
  if(u.role==='builder'){rect('#ffba46',-9,-12,18,3);rect('#ffc54b',-2,-17,4,6);rect('#614137',-11,-6,4,10);}
  if(u.role==='captain'){rect('#452966',-9,-17,18,5);rect('#ffdb81',-6,-13,15,2);rect('#e64769',-10,-4,3,12);}
  if(u.role==='warden'){rect('#6aa0ea',-12,-7,6,15);rect('#eaffff',-10,-6,2,10);}
  if(u.role==='tracker'){rect('#d7f35a',-8,-11,16,2);rect('#87bd3a',-9,-17,3,9);}
  if(u.type==='forker')for(const k of [-1,1]){rect(trim,k*10-2,-20,4,17);rect(visor,k*13-2,-22,4,5);}
  if(u.type==='gyro')for(let i=0;i<8;i++){const a=i*Math.PI/4+(u.step||0)*.04;rect(trim,Math.cos(a)*14-2,Math.sin(a)*14-8,4,4);}
  if(u.type==='echoBot')for(let i=0;i<3;i++){rect(ink,6,-16+i*6,12,6);rect(trim,10,-15+i*6,8,3);}
  if(u.role==='weaver'||u.type==='medusa')for(let i=-2;i<=2;i++)rect(trim,i*4,-17+Math.abs(i)*2,2,6);
  if(u.role==='pyro'||u.type==='siegebot'){rect(ink,-12,-15,6,16);rect(trim,-11,-13,4,10);rect(trim,6,-15,7,7);}
  if(u.role==='reaper'||u.type==='stalker'){rect(trim,-10,-17,3,10);rect(trim,-7,-18,8,3);rect(ink,-5,-5,10,8);}
  if(u.role==='oracle'){rect(trim,-10,-20,20,2);rect(visor,-2,-22,4,6);}
  if(u.role==='nomad'||u.role==='wardenX')for(const k of [-1,1]){rect(trim,k*12-2,-14,5,7);rect(visor,k*12-1,-12,3,3);}
  if(u.skin==='halo')rect('#ffda64',-8,-19,16,2);
  if(u.skin==='ice'){rect('#83faff',-10,-13,3,8);rect('#83faff',7,-13,3,8);}
  if(u.variant){
    const color=['','#ffe161','#fc82b9','#94caff'][u.variant];
    for(const side of [-1,1])rect(color,side*7-1,-18,3,9);
    rect(color,-5,-10,10,3);
  }
  if(u.type==='sniperBot'){rect('#ff5184',-12,-10,24,3);rect('#fff',-2,-11,5,5);}
  if(u.type.startsWith('bone')){rect(trim,-7,-15,14,10);rect(ink,-5,-11,4,4);rect(ink,2,-11,4,4);rect(trim,10,-15,2,16);if(u.type==='boneThrow')rect(trim,8,-16,6,4);}
  if(u.type==='cleaner'){rect(trim,-9,-13,18,3);rect(trim,-6,-17,12,5);rect('#fffa94',-2,-16,4,4);rect(trim,10,-9,3,12);rect(trim,8,-10,7,3);}
  if(u.type==='rotSpit')rect('#b7ff35',-4,-6,8,6);
  if(u.type==='runner')rect(trim,-2,-18,4,6);
  if(u.type==='caster')rect(visor,-1,-18,2,3);
  if(u.type==='hero')for(const id of [u.winter,u.winter2]){
    if(!Number.isInteger(id))continue;
    const second=id===u.winter2;
    ctx.save();
    if(second){ctx.translate(0,-3);ctx.scale(-1,1);}
    const c=['#69ffc5','#ffc851','#88dcff','#ce9cff','#ffd6ec'][id%5],light='#fff6cf';
    if([2,9].includes(id))for(const side of [-1,1]){
      rect(c,side*4-3,7+stride*side,6,3);rect(light,side*4-2,6+stride*side,4,1);
    }else if([3,10].includes(id)){
      for(const k of [-1,1]){rect(ink,k*5-4,-12,8,8);rect(c,k*5-3,-11,6,5);rect(light,k*5-2,-11,2,2);}
      rect(c,-2,-9,4,2);
    }else if([21,23,4,15].includes(id)){
      for(const k of [-1,1])for(let j=0;j<4;j++){
        rect(ink,k*(10+j*3)-2,-3-j*4,5,12-j);rect(c,k*(10+j*3)-1,-2-j*4,3,9-j);rect(light,k*(10+j*3)-1,-2-j*4,2,2);
      }
    }else if([6,13,16,17,22].includes(id)){
      rect(ink,-10,-21,20,6);rect(c,-9,-20,18,4);
      for(const k of [-1,0,1]){rect(c,k*7-2,-24+Math.abs(k)*2,4,6);rect(light,k*7-1,-24+Math.abs(k)*2,2,2);}
      rect(id===22?'#f34268':light,-2,-19,4,4);
    }else{
      rect(ink,-15,-8,7,12);rect(c,-14,-7,5,9);rect(light,-13,-6,3,4);
      rect(c,-7,0,14,3);rect(light,-2,0,4,4);
    }
    if(second){rect(ink,-18,-14,7,7);rect(c,-17,-13,5,5);rect(light,-16,-12,2,2);}
    if((second?u.gearBoost2:u.gearBoost)>100)for(const k of [-1,1])rect('#fff791',k*13,-18+stride*k,3,3);
    ctx.restore();
  }
  ctx.translate(0,1);ctx.rotate(angle);
  rect(ink,5,-2,12,6);rect('#9daeb4',7,-1,9,2);
  if(u.type==='hero')for(const gun of [u.winter,u.winter2])if([0,7,11,12,18,20].includes(gun)){
    ctx.save();if(gun===u.winter2)ctx.translate(-3,7);
    rect(ink,7,-3,15,7);rect('#ffd06e',9,-2,12,4);rect('#fff6d1',11,-2,10,1);
    if([0,7].includes(gun))for(let k=-2;k<=2;k++)rect('#8cebdc',20-Math.abs(k)*2,k*4,3,4);
    else rect('#8cebdc',19,-3,5,6);
    ctx.restore();
  }
  if(u.cool>.29&&u.type==='hero')rect('#fff1ac',17,-2,5,5);
  ctx.restore();
}
function landscape(ctx,battle,cam){
  const t=battle.state.time;
  for(let y=Math.floor(cam.y/32);y<(cam.y+cam.h)/32;y++){
    for(let x=Math.floor(cam.x/32);x<(cam.x+cam.w)/32;x++){
      const tile=battle.map[index(x,y)],seed=hash(x,y);
      const a=x*32,b=y*32;
      const sway=Math.round(Math.sin(t*2+seed));
      if(tile===1){
        block(ctx,'#72b9bd',a+10+sway*4,b+seed%24,9,1);
        block(ctx,'#50848f',a+16+sway*3,b+seed%24+2,6,1);
      }else if(tile===4){
        block(ctx,'#cbffe4',a+13,b+9+sway,5,1);
        block(ctx,'#cbffe4',a+15,b+7+sway,1,5);
      }else if(tile===3||tile===0&&seed%3===0){
        const gx=a+seed%24,gy=b+8+seed%21;
        for(let i=0;i<3;i++){
          block(ctx,'#394939',gx+i*3,gy,2,4);
          block(ctx,tile===3?'#91b567':'#899758',gx+i*3+sway,gy-i,2,3);
        }
      }
    }
  }
}
function feedback(ctx,battle,inView){
  for(const e of battle.effects){
    if((e.kind!=='text'&&e.kind!=='debris')||!inView(e,160))continue;
    const age=1-e.life/.75;
    if(e.kind==='text'){
      const x=Math.round(e.x),y=Math.round(e.y-18-age*22);
      ctx.font='bold 12px monospace';ctx.textAlign='center';
      ctx.fillStyle='#141924';ctx.fillText(e.label,x+1,y+2);
      ctx.fillStyle=e.color;ctx.fillText(e.label,x,y);
      ctx.textAlign='left';
    }else{
      for(let i=0;i<10;i++){
        const r=(12+i)*age;
        block(ctx,i%2?'#ffa85e':'#534a46',e.x+Math.cos(i*4)*r,e.y+Math.sin(i*4)*r-30*age*(1-age),3,3);
        if(i<4)block(ctx,'#aab1a46b',e.x+i*4-7,e.y-age*38-i*2,5,6);
      }
    }
  }
}
// Render below actors. All motes are deterministic and never enter the network simulation.
function drawSeam(ctx,r,t){
 const age=Math.max(0,t-(r.born??t-1)),flare=Math.max(0,1-age*2.6);
 ctx.save();ctx.translate(Math.round(r.x),Math.round(r.y+5));
 const dot=(c,x,y,w,h)=>block(ctx,c,x,y,w,h);
 const rx=19+flare*5,ry=9+flare*3;
 for(let y=-10;y<=10;y++){
   const x=Math.round(rx*Math.sqrt(1-y*y/100));
   dot('#6149f53d',-x-5,y*1.3,x*2+10,2);
   dot('#150d37',-x,y,2*x,2);
   if(x>5)dot('#332062',-x+3,y,x*2-6,1);
 }
 for(let j=0;j<60;j++){
   const a=j*Math.PI/30+t*1.45,x=rx*Math.cos(a),y=ry*Math.sin(a);
   dot(j%10<5?'#7756f6':'#ac92ff',x-2,y-2,4,4);
   dot(j%10<3?'#f0fffc':'#4effe4',x-1,y-1,2,2);
   if(j%10===0){
     dot('#b297ff',x*1.32-2,y*1.45-1,5,2);dot('#ceffff',x*1.32,y*1.45-3,1,6);
   }
 }
 for(let j=0;j<22;j++){
   const x=j-11,y=Math.round(2*Math.sin(x*.55+t*3)-x*.28);
   dot('#0c061b',x,y-2,2,5);dot('#66ffec',x,y,1,1);
 }
 for(let j=0;j<7;j++){
   const f=(t*1.3+j/7)%1;
   dot(f<.5?'#72ffe5':'#b690ff',Math.cos(j*4+t)*15,-f*23-4,2,2);
 }
 if(flare>0){
   dot('#e0ffff',-2,-32*flare,4,32*flare);
   dot('#8affec',-29*flare,0,58*flare,2);
 }
 ctx.restore();
}
export function draw(ctx,mini,terrain,battle,cam,ui){
  const s=battle.state,startX=Math.floor(cam.x/size),startY=Math.floor(cam.y/size);
  const inView=(o,pad)=>o.x>=cam.x-pad&&o.y>=cam.y-pad&&o.x<=cam.x+cam.w+pad&&o.y<=cam.y+cam.h+pad;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(terrain,cam.x,cam.y,cam.w,cam.h,0,0,ctx.canvas.width,ctx.canvas.height);
  ctx.save();ctx.scale(cam.zoom,cam.zoom);ctx.translate(-cam.x,-cam.y);
  landscape(ctx,battle,cam);
  if(s.rink33?.until>s.time){
    const q=s.rink33;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,Math.PI*2);ctx.fillStyle='#8ee6ff64';ctx.fill();ctx.strokeStyle='#aef6ff';ctx.stroke();
    for(let i=0;i<32;i++)block(ctx,'#cafaff99',q.x+Math.sin(i*7)*q.r*.66,q.y+Math.cos(i*3)*q.r*.64,13,2);
  }
  for(const u of [...s.enemies,...s.bases]){
    if(u.body33){const {x,y}=u.body33;block(ctx,'#270e29',x-24,y-10,48,24);block(ctx,'#94284c',x-19,y-16,38,16);for(const k of [-1,1])block(ctx,'#451830',x+k*18-5,y+9,10,12);}
    if(u.pillars33?.end>s.time)for(const [x,y] of u.pillars33.points){
      if(u.pillars33.kind==='ice'){
        for(let i=0;i<11;i++){const w=13-Math.max(0,i-5)*2;block(ctx,'#49abc7',x-w,y-i*5,w*2,5);block(ctx,'#e2fcff',x-w,y-i*5,w,5);}
      }else for(let i=-6;i<7;i++){block(ctx,'#170e23',x+i*4,y+Math.sin(i)*6,7,9);block(ctx,'#ff783a',x+i*4,y+Math.sin(i)*6,4,4);}
    }
  }
  for(const [key,d,col] of [['wisp33',-24,'#bbffff'],['mask33',24,['#a9ffcc','#ff974a','#f09fff'][Math.floor(s.time/4)%3]],['kite33',Math.floor(s.time/.81)%2?34:-34,'#ffd582'],['dew33',-13,'#57bfff'],['fly33',0,'#eb9cff']]){
    if(!s.items[key])continue;
    const x=s.hero.x+d+(key==='fly33'?Math.cos(s.time*4)*31:0),y=s.hero.y+(key==='dew33'?15:-24)+4*Math.sin(s.time*4+d);
    block(ctx,'#15142c',x-7,y-6,14,12);block(ctx,col,x-5,y-5,10,9);
    for(const k of [-1,1]){block(ctx,'#15142c',x+2*k-1,y-2,2,3);if(key==='fly33'||key==='kite33')block(ctx,'#cdfbff',x+8*k-3,y-7,6,5);}
  }
  if(s.rules.training32&&s.step32!=null){
    const focus=ui.place?battle.planSpot(ui.place):null;
    const mark=focus?{x:focus.x*32+16,y:focus.y*32+16}:s.step32<3?s.drops.find(v=>v.resource==='ore'):s.step32===8?s.buildings.find(v=>v.type==='barracks'):s.step32===9?s.friends[0]:null;
    if(mark){
      const ax=mark.x,ay=mark.y-36+Math.round(4*Math.sin(s.time*5));
      block(ctx,'#373043',ax-5,ay-9,10,17);block(ctx,'#ffe05f',ax-3,ay-8,6,13);
      for(let j=0;j<4;j++)block(ctx,'#ffed83',ax-10+j*2,ay+3*j,20-j*4,3);
    }
  }
  if(s.rules.ultra||s.rules.superHard){
    const ultra=s.rules.ultra;
    ctx.fillStyle=ultra?'#27132f85':'#410b1c70';ctx.fillRect(cam.x,cam.y,cam.w,cam.h);
    for(let ty=Math.floor(cam.y/32);ty<(cam.y+cam.h)/32;ty++)for(let tx=Math.floor(cam.x/32);tx<(cam.x+cam.w)/32;tx++){
      const k=Math.abs(tx*179+ty*53+tx*ty);
      if(k%11)continue;
      const x=tx*32,y=ty*32;
      for(let j=0;j<5;j++)block(ctx,ultra?'#8d6b9355':'#f469415c',x+j*5,y+3*(j*k%4),6,3);
      block(ctx,ultra?'#dbaafc96':'#ffb26ba1',x+8,y-((s.time*14+k)%36|0),3,4);
    }
  }
  if(s.rules.region==='ice'){
    for(let i=0;i<(s.sky==='폭설'?185:55);i++){
      const x=cam.x+(i*71+s.time*(s.sky==='폭설'?96:16))%cam.w,y=cam.y+(i*139+s.time*(24+i%18))%cam.h;
      block(ctx,'#efffffbd',x|0,y|0,2+i%3,2);
    }
  }
  const dark=s.dark!=null?.56:.36*(1-Math.cos(s.time*Math.PI/60))/2;
  ctx.fillStyle='rgba(8,17,55,'+dark+')';
  ctx.fillRect(cam.x,cam.y,cam.w,cam.h);
  for(const b of s.buildings){
    if(!inView(b,56)||!['core','turret','forge'].includes(b.type))continue;
    const light=ctx.createRadialGradient(b.x,b.y,2,b.x,b.y,56);
    light.addColorStop(0,'rgba(255,205,114,'+(dark+.14)+')');
    light.addColorStop(1,'rgba(255,190,85,0)');
    ctx.fillStyle=light;ctx.fillRect(b.x-56,b.y-56,112,112);
  }
  if(s.dark!=null)block(ctx,'#390f484d',cam.x,cam.y,cam.w,cam.h);
  for(let i=0;i<46;i++){
    const x=cam.x+(hash(i,14)+s.time*(5+i%4))%cam.w;
    const y=cam.y+cam.h-((hash(i,3)+s.time*(6+i%9))%cam.h);
    if(dark>.13||s.dark!=null)block(ctx,s.dark!=null?'#ff80aa96':'#ffe98b80',x,y,2,i%2?2:3);
  }
  if(s.rift){
    const {x,y}=s.rift;
    for(let i=0;i<55;i++){
      const a=i*2.4+s.time,r=18+7*Math.sin(i+s.time*3);
      block(ctx,i%2?'#ff518d':'#fec5ac',x+Math.cos(a)*r,y+Math.sin(a)*r,4,4);
    }
  }
  const squad=s.friends.filter(u=>ui.selected.has(u.id)).sort((a,b)=>b.range-a.range);
  const lead=squad[0];
  if(lead){
    ctx.save();ctx.strokeStyle='#92f9d1';ctx.fillStyle='#70edb612';
    ctx.setLineDash([6,4]);ctx.beginPath();ctx.arc(lead.x,lead.y,lead.range,0,Math.PI*2);ctx.fill();ctx.stroke();
    if(lead.order?.x!=null){
      ctx.beginPath();ctx.moveTo(lead.x,lead.y);ctx.lineTo(lead.order.x,lead.order.y);ctx.stroke();
      block(ctx,'#8cf9e0',lead.order.x-4,lead.order.y-4,8,8);
    }
    ctx.restore();
  }
  if(s.throne&&s.throne.step!=='defeated'&&inView(s.throne,230))throneFloor(ctx,s.throne,s.time);
  for(const h of [s.hero,...(s.others||[])])if(h.hp>0&&h.lastRift&&inView(h.lastRift,42))drawSeam(ctx,h.lastRift,s.time);
  const hostileSet=new Set(s.enemies);
  const objs=[];
  for(const group of [s.drops,s.buildings,s.bases,s.friends,s.enemies])
    for(const u of group)if(inView(u,90))objs.push(u);
  objs.sort((a,b)=>a.y-b.y);
  objs.push(...(s.others||[]),s.hero);
  if(s.ping?.until>s.time){
    ctx.save();ctx.fillStyle='#ffeeb2';ctx.font='bold 14px Ash,monospace';ctx.textAlign='center';ctx.fillText(s.ping.label||'집결',s.ping.x,s.ping.y-28);ctx.strokeStyle='#ffd767';ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.ping.x,s.ping.y,12+12*(s.time%1),0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  if(ui.overview){
    structure(ctx,{x:355,y:435,type:'core',level:3,id:1},battle);
    structure(ctx,{x:400,y:459,type:'turret',level:2,id:2},battle);
  }
  for(const o of objs){
    if(o.x<cam.x-90||o.y<cam.y-90||o.x>cam.x+cam.w+90||o.y>cam.y+cam.h+90)continue;
    const i=index(Math.floor(o.x/size),Math.floor(o.y/size));
    if(!battle.visible[i]&&!ui.overview)continue;
    if(o.type==='hero'&&o.hp>0){
      pixelPet(ctx,o.pet,o.x-22,o.y-18,s.time);
      ctx.save();ctx.translate(o.x,o.y);
      if(o.evolved){ctx.strokeStyle='#ffdf72';ctx.beginPath();ctx.ellipse(-22,-31,8,3,0,0,7);ctx.stroke();}
      ctx.rotate(o.aim||0);
      if(o.weapon){ctx.fillStyle=upgrades.weapon[o.weapon]?.[3]||'#fff';ctx.fillRect(10,-3,13,5);}
      if(o.arcUntil>s.time){
        const r=o.arcRange,w=o.arcWidth||(o.blade?1.18:.516);
        if(o.blade){
          ctx.save();
          ctx.scale(1,o.swing||1);
          const t=Math.max(0,1-(o.arcUntil-s.time)/.23),angle=w*(1-2*(1-t)**2);
          ctx.globalAlpha=Math.min(1,(1-t)*5);
          for(let j=0;j<10;j++){
            const end=angle-j*w*.14;
            if(end<=-w)break;
            ctx.beginPath();ctx.arc(0,0,r-j*.75,Math.max(-w,end-w*.16),end);
            ctx.strokeStyle=j<2?'#f5ffff':'#43edff';ctx.lineWidth=3+j;
            ctx.globalAlpha=(1-j/10)*Math.min(1,(1-t)*5);ctx.stroke();
          }
          ctx.globalAlpha=Math.min(1,(1-t)*5);
          for(let i=0;i<11;i++){
            const a=w*(i/5-1);if(a>angle)break;
            const d=r+Math.sin(i*17)*6+t*9;
            ctx.fillStyle=i%2?'#ffdc85':'#abffff';ctx.fillRect(d*Math.cos(a),d*Math.sin(a),3,3);
          }
          ctx.rotate(angle);ctx.fillStyle='#193755';ctx.fillRect(8,-4,r-10,8);
          ctx.fillStyle='#50daff';ctx.fillRect(14,-3,r-16,6);
          ctx.fillStyle='#fff';ctx.fillRect(15,-3,r-15,3);
          ctx.fillStyle='#ffc452';ctx.fillRect(12,-9,4,18);ctx.restore();
        }else{
        ctx.fillStyle=o.hot?'#ff642060':'#58e3ff50';ctx.strokeStyle=o.hot?'#ffdb69':'#ddffff';ctx.lineWidth=4;
        ctx.beginPath();ctx.arc(0,0,r,-w,w);ctx.stroke();ctx.lineTo(0,0);ctx.fill();
        if(o.hot)for(let j=0;j<43;j++){
          const x=(j*31+s.time*210)%r;
          ctx.fillStyle=['#ff7632','#ffcf46','#fff5ba'][j%3];ctx.fillRect(x,x*Math.sin(23*j)*.44,7,5);
        }}
      }
      ctx.restore();
      if(o.reload>s.time||o.fuel>0){ctx.fillStyle='#231920';ctx.fillRect(o.x-16,o.y+18,32,4);ctx.fillStyle=o.reload>s.time?'#88cbff':'#ff9c34';ctx.fillRect(o.x-16,o.y+18,32*(o.reload>s.time?1-(o.reload-s.time)/(o.reloadSpan||2):(o.fuel||4)/(o.tankSize||4)),4);}
    }
    if(o.type==='hero'&&o.tag){
      ctx.save();ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.fillStyle=o===s.hero?'#ffdb86':'#76ffe2';
      const label=o.hp<=0?o.tag+' · 부활 대기':o.tag;
      ctx.strokeStyle='#101523';ctx.lineWidth=3;ctx.strokeText(label,o.x,o.y-27);ctx.fillText(label,o.x,o.y-27);ctx.restore();
      if(o.hp<=0)continue;
    }
    if(o.id<0){
      const phase=Math.floor(s.time*4)%2;
      block(ctx,'#371f26',o.x-12,o.y-24,24,5);
      block(ctx,o.rebuilt?'#abff74':phase?'#ffad76':'#f06157',o.x-11,o.y-23,22,3);
    }
    if(o.part&&!o.boss){
      const y=o.y+Math.round(Math.sin(s.time*4)*2);
      block(ctx,'#111929',o.x-8,y-6,16,12);
      block(ctx,o.part==='기어'?'#ffd876':'#fe799b',o.x-6,y-4,12,8);
      if(o.part==='기어'){
        block(ctx,'#ffd876',o.x-3,y-7,6,14);
        block(ctx,'#392b22',o.x-2,y-2,4,4);
      }else block(ctx,'#fff5df',o.x,y-4,6,8);
      continue;
    }
    if(o.resource){
      const blink=Math.floor(s.time*6)%3;
      block(ctx,'#2c342f',o.x-9,o.y-6,18,14);
      block(ctx,'#6d6351',o.x-8,o.y-7,16,11);block(ctx,'#f1c277',o.x-6,o.y-6,12,3);
      const tint={ore:'#6ff5c8',wood:'#ffb66f',metal:'#abcfff'}[o.resource];
      block(ctx,tint,o.x-7,o.y-6,14,3);
      block(ctx,tint,o.x-2,o.y-11-blink,4,4);
      block(ctx,'#282f34',o.x-6,o.y,12,3);
      block(ctx,tint,o.x-1,o.y-2,3,6);
    } else {
      if(o.type!=='wall'&&o.hp>0){
        const r=o.boss?31:o.level?17:10;
        block(ctx,'#060d1c6a',o.x-r+3,o.y+5,r*2,6);
        block(ctx,'#060d1c56',o.x-r+6,o.y+11,r*2-3,3);
      }
      if(o.orb33){block(ctx,'#dd5b9c',o.x-10,o.y-8,20,16);block(ctx,'#090317',o.x-8,o.y-10,16,20);block(ctx,'#cf9cff',o.x-5,o.y-6,4,4);}
      else if(o.boss)monarchArt(ctx,o,s.time);else if(o.level||o.id<0)structure(ctx,o,battle);else drawUnit(ctx,o);
      if(o.frozenKind){
        const c=o.iceShield>s.time?'#fff792':'#a0eeff';
        for(let j=-1;j<=1;j++)block(ctx,c,o.x+j*5-2,o.y-22+(j?3:0),4,4+o.frozenKind%5);
        block(ctx,'#508bc4',o.x-8,o.y-16,16,3);
        if(o.frozenKind===6)block(ctx,'#ff837d',o.x-3,o.y-7,6,6);
        if(o.frozenKind===5){block(ctx,'#5a7198',o.x+11,o.y-18,3,26);block(ctx,c,o.x+9,o.y-20,7,7);}
        if(o.frozenKind===7||o.frozenKind===3){block(ctx,'#335588',o.x-15,o.y-10,9,16);block(ctx,c,o.x-14,o.y-9,7,10);}
        if(o.frozenKind===2||o.frozenKind===1)for(let j=-1;j<=1;j++)block(ctx,c,o.x+12-Math.abs(j)*3,o.y-7+j*5,3,6);
        if(o.frozenKind===8||o.frozenKind===4)for(const k of [-1,1])block(ctx,c,o.x+k*6-1,o.y-7,3,7);

      }
      if(o.level&&o.type!=='wall'){
        const col=o.hp<o.maxHp*.32?'#ff603d':o.level===3?'#ffe299':'#68ebcf';
        for(let k=0;k<o.level;k++)block(ctx,col,o.x-11+k*5,o.y+10,3,2);
        if(o.hp<o.maxHp*.32)for(let i=0;i<4;i++){
          const rise=(s.time*18+i*9)%36;
          block(ctx,'#19212eb0',o.x+6*Math.sin(rise*.1),o.y-12-rise,5+i,6+i);
        }
      }
      if(o.type==='hero'&&!o.hp){block(ctx,'#ff9292',o.x-7,o.y-19,14,4);block(ctx,'#ff9292',o.x-2,o.y-24,4,14);}
      if(o.id===-2&&battle.shield()>0||o.safe>s.time){
        ctx.save();ctx.strokeStyle='#81f5ff';ctx.setLineDash([5,3]);ctx.beginPath();ctx.arc(o.x,o.y-6,o.id===-2?34:19,0,2*Math.PI);ctx.stroke();ctx.restore();
      }
      if(ui.selected.has(o.id)){
        ctx.strokeStyle='#9eeed1';ctx.strokeRect((o.x|0)-14,(o.y|0)-17,28,31);
        const range=buildings[o.type]?.range;
        if(range){ctx.strokeStyle='#8dd6b77a';ctx.beginPath();ctx.arc(o.x,o.y,battle.reach(o),0,2*Math.PI);ctx.stroke();}
      }
      if(s.arena&&o.arenaTeam!=null)block(ctx,o.arenaTeam?'#ff6256':'#4cdfff',o.x-11,o.y-25,22,4);
      if(o.hp<o.maxHp&&o.hp>0&&o.type!=='hero'){
        block(ctx,'#272c2c',o.x-12,o.y-19,24,3);
        block(ctx,o.id<0||hostileSet.has(o)?'#e97d6c':'#82cfac',o.x-12,o.y-19,Math.round(24*o.hp/o.maxHp),3);
      }
    }
  }
  ctx.save();
  function line(x,y,tx,ty,color,w){
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke();
  }
  if(s.sky){
    const wet=s.sky==='폭우',color=wet?'#3295c333':s.sky==='폭염'?'#eb702927':'#846abb16';
    block(ctx,color,cam.x,cam.y,cam.w,cam.h);
    for(let j=0;j<90;j++){
      const x=cam.x+(hash(j,3)+s.time*(wet?60:195))%cam.w,y=cam.y+(hash(3,j)+s.time*(wet?515:28))%cam.h;
      line(x,y,x+(wet?2:10),y+(wet?12:1),wet?'#74bffa99':'#ffe9b344',1);
    }
  }
  for(const p of s.strikes||[]){
    ctx.strokeStyle=p.quake?'#ff7546':'#ffff9c';ctx.lineWidth=2;
    for(const r of [p.r,p.r*Math.max(.01,Math.min(1,p.at-s.time))]){ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.stroke();}
  }
  for(const u of [...s.enemies,...s.bases]){
    if(!inView(u,u.wind?Math.max(300,u.wind.len||0):52))continue;
    if(u.fracture>0)block(ctx,'#c3ef6c',u.x+6,u.y-23,6,3);
    if(!u.boss){
      const status=u.freeze>0?'빙결':u.stun>0?'기절':u.charm>0?'매혹':u.fear>0?'공포':u.root>0?'속박':'';
      if(status){
        ctx.save();ctx.font='11px Ash,monospace';ctx.textAlign='center';
        block(ctx,'#10152ddc',u.x-14,u.y-38,28,13);
        ctx.fillStyle=u.freeze>0?'#92f5ff':u.charm>0?'#ff9ddc':'#ffdb72';
        ctx.fillText(status,u.x,u.y-28);ctx.restore();
      }
    }
    if(u.burn>0||u.acid>0)block(ctx,u.burn>0?'#ff6b35':'#bcff49',u.x-4,u.y-23,8,3);
    const w=u.wind;
    if(!w)continue;
    const red=w.type==='dash'?'#ffa63d':'#ff4160';
    const progress=1-w.left/w.time;
    if(w.kind33){
      const labels={ice:'얼음기둥',skate:'빙판',snow:'눈보라',flame:'화염 숨결',spin:'적월 회전',ride:'사방 돌격',pulse:'파동',quake:'지각 파열'};
      ctx.save();ctx.fillStyle='#fff';ctx.font='bold 14px Ash';ctx.fillText(labels[w.kind33],u.x-28,u.y-56);
      for(const [x,y] of w.points){ctx.beginPath();ctx.arc(x,y,w.kind33==='skate'?136:34,0,Math.PI*2);ctx.fillStyle='#ff58752f';ctx.fill();ctx.strokeStyle=u.tint;ctx.stroke();}
      if(w.kind33==='snow')line(w.x-215,w.y-215,w.x+215,w.y-215,'#b2ffff',4);
      ctx.restore();continue;
    }
    if(w.cast==='harvest'){
      for(let j=0;j<18;j++){
        const d=j*Math.PI/9+s.time*4,r=105*(1-progress)+12;
        orb(u.x+r*Math.cos(d),u.y+r*Math.sin(d),4,'#ff3951');
      }
      orb(u.x,u.y,5+progress*16,'#ff1644');
    }
    if(w.cast==='lattice'){
      for(let j=-5;j<=5;j++){
        const off=j*w.gap;
        line(w.x-310,w.y+off,w.x+310,w.y+off,'#ff4d7788',2);
        line(w.x+off,w.y-310,w.x+off,w.y+310,'#ffbc5988',2);
      }
      continue;
    }
    if(w.points){
      for(const [x,y] of w.points){
        if(w.type==='doubles'){
          ctx.save();ctx.globalAlpha=.38+.44*progress;
          monarchArt(ctx,{...u,x,y},s.time);ctx.restore();
          line(x,y,w.x,w.y,'#e992ff77',2);continue;
        }
        if(w.type==='collapse'){
          block(ctx,'#90ffff',x-4,y-4,8,8);line(x,y,w.x,w.y,'#49eaff55',2);continue;
        }
        const c=w.type==='pillars'?'#ffe084':'#ff604c';
        ctx.fillStyle='#260b1e90';ctx.strokeStyle=c;ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(x,y,w.r,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.strokeStyle='#fff5bb';ctx.beginPath();ctx.arc(x,y,w.r*progress,0,Math.PI*2);ctx.stroke();
        if(w.type==='stomp'){
          block(ctx,'#0b0615ce',x-22,y-31,44,47);block(ctx,'#0b0615ce',x-30,y+12,60,20);
          for(let k=-1;k<=1;k++)block(ctx,c,x+k*16-5,y+17,10,6);
          if(progress>.57)ironHeel(ctx,x,y-Math.round(120*(1-progress)/.43));
        }else{line(x-10,y,x+10,y,c,3);line(x,y-10,x,y+10,c,3);}
      }
      continue;
    }
    if(w.type==='vanish'||w.type==='seekers'||w.type==='pinwheel'){
      for(let j=0;j<12;j++){
        const d=j*Math.PI/6+s.time,rad=24+progress*51;
        block(ctx,w.type==='seekers'?'#acff8c':'#ff537f',u.x+Math.cos(d)*rad-3,u.y+Math.sin(d)*rad-3,6,6);
      }
      continue;
    }
    if(w.type==='blink'){
      ctx.strokeStyle='#c8ffff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(w.x,w.y,15+30*(1-progress),0,Math.PI*2);ctx.stroke();
      line(w.x-12,w.y,w.x+12,w.y,'#ff6486',3);line(w.x,w.y-12,w.x,w.y+12,'#ff6486',3);continue;
    }
    if(w.type==='swarm'||w.type==='tide'){
      ctx.save();ctx.fillStyle='#ffe9bf';ctx.font='bold 14px Ash,monospace';ctx.textAlign='center';
      ctx.fillText(w.type==='swarm'?'소환 + 탄막':'삼중 탄막',u.x,u.y-54);
      for(let i=0;i<32;i++)if(i%8>=2){
        const a=u.aim+i*Math.PI/16;
        block(ctx,u.tint,u.x+Math.cos(a)*(32+32*progress),u.y+Math.sin(a)*(32+32*progress),4,4);
      }
      ctx.restore();continue;
    }
    if(w.type==='fork'||w.type==='spiral'){
      const spin=w.type==='spiral';
      for(let j=0;j<(spin?(u.boss?24:8):2);j++){
        const side=j?1:-1,rate=spin?(u.boss?(j<12?.78:-.78):.85):-side*.87,speed=spin?(u.boss?104:95):142;
        const a=u.aim+(spin?(u.boss?j*Math.PI/6+(j>=12?.24:0):j*Math.PI/4):side*.58);
        for(let k=1;k<=12;k++){
          const end=a+rate*k*.16;
          block(ctx,k/12<progress?'#ffdd9c':red,u.x+(Math.sin(end)-Math.sin(a))*speed/rate,u.y+(Math.cos(a)-Math.cos(end))*speed/rate,3,3);
        }
      }
    }else if(w.type==='ring'){
      const rays=u.boss?18:10;for(let j=0;j<rays;j++)block(ctx,red,u.x+Math.cos(u.aim+j*Math.PI*2/rays)*(13+progress*12),u.y+Math.sin(u.aim+j*Math.PI*2/rays)*(13+progress*12),4,4);
    }else for(const d of w.rays?w.rays:u.boss&&w.type==='beam'?[-.36,0,.36]:w.type==='fan'?(u.boss?[-.96,-.64,-.32,0,.32,.64,.96]:[-.32,0,.32]):[0]){
      const x=u.x+w.len*Math.cos(u.aim+d),y=u.y+w.len*Math.sin(u.aim+d);
      line(u.x,u.y,x,y,red+'42',w.width?w.width*2:w.type==='dash'?26:w.type==='beam'?14:5);
      ctx.setLineDash([6,4]);line(u.x,u.y,x,y,progress>.75?'#fff1bc':red,2);ctx.setLineDash([]);
    }
    block(ctx,'#300e25',u.x-10,u.y-24,21,5);block(ctx,red,u.x-9,u.y-23,19*progress,3);
  }
  function orb(x,y,r,c){
    for(const [k,col] of [[1.6,c+'44'],[1,c],[.5,'#ffffde']]){
      const a=Math.max(1,Math.round(r*k)),h=Math.ceil(a*.55);
      block(ctx,col,x-a,y-h,a*2,h*2);block(ctx,col,x-h,y-a,h*2,a*2);
    }
  }
  if(battle.trading()){
    const {x,y}=s.market;
    tentArt(ctx,x-28,y-34);
    ctx.save();ctx.fillStyle='#ffcf75';ctx.font='bold 12px monospace';ctx.fillText('M',x-4,y-35);ctx.restore();
  }
  for(const h of [s.hero,...(s.others||[])]){
    if(s.time-h.diedAt<1.1)for(let i=0;i<18;i++){
      const t=s.time-h.diedAt;block(ctx,i%2?'#ffc97e':'#ff5469',h.x+Math.cos(i*2.4)*t*55,h.y-12+Math.sin(i*2.4)*t*55+25*t*t,5-3*t,5-3*t);
    }
    if(h.hp>0&&h.safe>s.time){
      for(let i=0;i<4;i++){const a=i*Math.PI/2+s.time*6;orb(h.x+19*Math.cos(a),h.y-6+19*Math.sin(a),2,'#a4ffff');}
    }
    if(h.hp>0&&h.charge){
      block(ctx,'#310e21',h.x-17,h.y-36,34,6);
      block(ctx,'#ff406b',h.x-16,h.y-35,Math.floor(32*h.charge),4);
      orb(h.x+18*Math.cos(h.aim),h.y+18*Math.sin(h.aim),2+6*h.charge,'#ff2457');
    }
    if(h.hp<=0||!h.cursor)continue;
    const {x,y,radius,ring,mark,blades}=h.cursor;
    if(radius){
      ctx.save();ctx.strokeStyle=ring?'#ff355c':'#57efff';ctx.fillStyle=ring?'#ff284d21':'#4dffff22';
      ctx.lineWidth=ring?6:2;ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);ctx.fill();ctx.stroke();
      ctx.lineWidth=1;ctx.strokeStyle='#fff3d8';ctx.stroke();ctx.restore();
      orb(x,y,7,ring?'#ff3048':'#52faff');
      if(blades)for(let i=0;i<6;i++){
        const a=s.time*4+i*Math.PI/3;
        ctx.save();ctx.translate(x+radius*Math.cos(a),y+radius*Math.sin(a));ctx.rotate(a);block(ctx,'#fff4ce',-3,-9,6,14);block(ctx,'#ff7e52',-5,5,10,3);ctx.restore();
      }
    }
    if(h.cursor.ion){
      orb(x,y,10,'#184c95');orb(x,y,6,'#60edff');orb(x,y,3,'#ffffff');
      for(let j=0;j<3;j++)orb(x+13*Math.cos(s.time*6+j*2.094),y+13*Math.sin(s.time*6+j*2.094),2,'#8bfbff');
    }
    if(mark)for(const k of [-1,1]){
      line(x+k*8,y,x+k*19,y,'#ffc342',3);line(x,y+k*8,x,y+k*19,'#ffc342',3);
    }
  }
  for(const p of [...battle.shots,...s.bolts]){
    if(p.delay>0||!inView(p,p.impactTime!=null?300:Math.max(40,p.r||0)))continue;
    const color=p.color||(p.ring?'#ff4285':'#ff3636');
    line(p.x,p.y,p.x-p.dx*15,p.y-p.dy*15,color+'82',p.r||6);
    if(p.impactTime!=null){
      ctx.save();ctx.strokeStyle='#ffb544';ctx.beginPath();ctx.arc(p.x,p.y,6+p.impactTime*55,0,Math.PI*2);ctx.stroke();ctx.restore();
      orb(p.x,p.y-p.impactTime*260,6,'#ff8132');continue;
    }
    if(p.knife){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.dy,p.dx));block(ctx,color,-4,-3,13,6);block(ctx,'#fffbdf',0,-2,13,3);block(ctx,'#ffba4b',-6,-6,3,12);block(ctx,'#692441',-12,-2,6,4);ctx.restore();continue;}
    if(p.blade){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(s.time*9);for(let i=-4;i<=4;i++)block(ctx,color,i*i*.6-8,i*3,6,4);ctx.restore();}
    else orb(p.x,p.y,p.r||6,color);
  }
  if(s.items.satellite)orb(s.hero.x+23*Math.cos(s.time*3),s.hero.y+23*Math.sin(s.time*3),5,'#58f6dc');
  for(const e of battle.effects){
    if(e.kind==='beam'){
      line(e.x,e.y,e.tx,e.ty,e.color+'50',e.r*3);
      line(e.x,e.y,e.tx,e.ty,e.color,e.r*2);
      line(e.x,e.y,e.tx,e.ty,'#fffce4',Math.max(1,e.r*e.life*6));
    }
    if(e.kind==='heel')ironHeel(ctx,e.x,e.y);
    if(e.kind==='pillar'){
      line(e.x,e.y-400,e.x,e.y,'#ffbb4980',e.r*2);
      line(e.x,e.y-400,e.x,e.y,'#fffbd9',e.r*e.life*3);
    }
    if(e.kind==='burst'&&inView(e,e.r+5)){
      ctx.lineWidth=2;ctx.strokeStyle=e.color||'#ffba5d';ctx.beginPath();ctx.arc(e.x,e.y,e.r*(1-e.life/.25),0,Math.PI*2);ctx.stroke();
    }
  }
  ctx.restore();
  for(const e of battle.effects){
    if(['text','debris','beam','burst','heel','pillar'].includes(e.kind))continue;
    ctx.strokeStyle={ring:'#f2c88d',shot:'#f7dc9a',red:'#dd7865',arc:'#8eeafa',split:'#b3e590',impact:'#ffe1a3'}[e.kind];
    ctx.beginPath();
    if(e.kind==='ring'){
      const radius=Math.max(4,27-e.life*28);
      for(let i=0;i<10;i++){
        const angle=i*Math.PI/5;
        block(ctx,i%2?'#ffd58e':'#ed9f68',e.x+Math.cos(angle)*radius,e.y+Math.sin(angle)*radius,2,2);
      }
    }
    else if(e.kind==='impact')ctx.arc(e.tx,e.ty,3+(1-e.life/.15)*7,0,2*Math.PI);
    else{ctx.moveTo(e.x,e.y);if(e.kind==='arc')ctx.lineTo((e.x+e.tx)/2+7,(e.y+e.ty)/2-7);ctx.lineTo(e.tx,e.ty);}
    ctx.stroke();
  }
  feedback(ctx,battle,inView);
  if(!ui.overview)for(let y=startY;y<Math.min(height,startY+Math.ceil(cam.h/32)+1);y++)for(let x=startX;x<Math.min(width,startX+Math.ceil(cam.w/32)+1);x++){
    const i=index(x,y);
    if(!battle.visible[i])block(ctx,s.seen[i]?'#10182187':'#10161de9',x*size,y*size,32,32);
  }
  if(s.throne&&s.throne.step==='seal'){
    const a=s.throne,d=Math.atan2(a.y-s.hero.y,a.x-s.hero.x);
    ctx.save();ctx.translate(s.hero.x,s.hero.y);ctx.rotate(d);
    ctx.fillStyle='#ffcf61';ctx.beginPath();ctx.moveTo(51,0);ctx.lineTo(33,-9);ctx.lineTo(38,0);ctx.lineTo(33,9);ctx.fill();ctx.restore();
  }
  if(ui.place){
    const sites=battle.sites();
    for(let y=startY;y<=Math.min(height-1,startY+Math.ceil(cam.h/32));y++)
      for(let x=startX;x<=Math.min(width-1,startX+Math.ceil(cam.w/32));x++){
        if(!battle.visible[index(x,y)])continue;
        if(battle.restricted(ui.place,x,y)){
          block(ctx,'#ff364534',x*32+1,y*32+1,30,30);
          block(ctx,'#ff727795',x*32+10,y*32+15,12,2);
          continue;
        }
        if(battle.canBuild(ui.place,x,y,sites))continue;
        const rich=ui.place==='mine'&&battle.map[index(x,y)]===4;
        block(ctx,rich?'#ffcc556e':'#53ecb615',x*32+1,y*32+1,30,30);
        ctx.strokeStyle=rich?'#ffdd66':'#8df8c347';
        ctx.strokeRect(x*32+1.5,y*32+1.5,29,29);
      }
    const spot=!buildings[ui.place].tool&&battle.planSpot(ui.place,sites);
    if(spot){
      ctx.strokeStyle='#fff4a4';ctx.lineWidth=2;
      ctx.strokeRect(spot.x*32+2,spot.y*32+2,28,28);ctx.lineWidth=1;
      block(ctx,'#fff4a4',spot.x*32+11,spot.y*32+15,11,2);
      block(ctx,'#fff4a4',spot.x*32+15,spot.y*32+11,2,11);
    }
  }
  if(ui.wallStart&&ui.pointer){
    let {ore,wood}=s;
    for(const {x,y} of wallPath(ui.wallStart,{x:Math.floor(ui.pointer.x/32),y:Math.floor(ui.pointer.y/32)})){
      const ok=!battle.canBuild('wall',x,y)&&ore>=buildings.wall.cost&&wood>=buildings.wall.wood;
      if(ok){ore-=buildings.wall.cost;wood-=buildings.wall.wood;}
      block(ctx,ok?'#78f1bc85':'#ff504e99',x*32+1,y*32+1,30,30);
      block(ctx,ok?'#defff1':'#ff9571',x*32+4,y*32+13,24,5);
    }
  }else if(ui.place&&ui.pointer){
    const x=Math.floor(ui.pointer.x/32),y=Math.floor(ui.pointer.y/32);
    const error=battle.canBuild(ui.place,x,y);
    if(buildings[ui.place].tool){
      ctx.strokeStyle=error?'#ff8577':'#ffd865';ctx.strokeRect(x*32-32,y*32-32,96,96);
    }
    block(ctx,error?'#d66b686b':'#78d2ac60',x*32,y*32,32,32);
    ctx.strokeStyle=error?'#ea8980':'#91e5bd';ctx.strokeRect(x*32+.5,y*32+.5,31,31);
    if(!error){
      ctx.save();ctx.globalAlpha=.72;
      structure(ctx,{type:ui.place,x:x*32+16,y:y*32+16,id:1,level:1},battle);
      ctx.restore();
    }
    const r=buildings[ui.place].range;
    if(r){ctx.beginPath();ctx.arc(x*32+16,y*32+16,r,0,Math.PI*2);ctx.stroke();}
  }
  if(s.caches.length){
    const c=s.caches[0],y=c.y-30+Math.round(2*Math.sin(s.time*4));
    block(ctx,'#282139',c.x-10,y-6,20,14);
    block(ctx,'#ffb449',c.x-8,y-5,16,10);
    block(ctx,'#ffefad',c.x-7,y-4,14,2);
    block(ctx,'#7e442a',c.x-2,y-1,4,6);
  }
  const drop=battle.nearbyPart()??(battle.cache()?null:battle.nearbyDrop());
  if(drop&&!ui.overview){
    ctx.font='bold 12px system-ui';
    const name=drop.part?'E  '+drop.part:'E  '+resources[drop.resource]+' +'+battle.bundle(drop);
    block(ctx,'#161c24',drop.x-4,drop.y-36,ctx.measureText(name).width+11,21);
    ctx.fillStyle='#f9d98e';ctx.fillText(name,drop.x+2,drop.y-21);
  }
  if(ui.drag&&ui.pointer){
    const a=ui.drag,b=ui.pointer;
    ctx.strokeStyle='#9ae6cb';ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
  }
  ctx.restore();
  // The minimap doesn't need a new 6,144-tile terrain pass per animation frame.
  const now=performance.now();
  if(battle.nextMini>now)return;
  battle.nextMini=now+100;
  if(s.rules.noMap){mini.clearRect(0,0,192,128);mini.fillStyle='#ffbd87';mini.fillText('저주 · 미니맵 봉인',35,66);return;}
  if(!mini.canvas.offsetWidth||!mini.canvas.offsetHeight)return;
  if(!battle.miniMap){
    const surface=document.createElement('canvas');
    surface.width=width;surface.height=height;
    battle.miniMap={layer:surface.getContext('2d'),pixels:new Uint8Array(width*height).fill(255)};
  }
  const {layer,pixels}=battle.miniMap;
  for(let i=0;i<pixels.length;i++){
    const value=s.seen[i]?battle.map[i]:254;
    if(pixels[i]===value)continue;
    pixels[i]=value;
    block(layer,value===254?'#202732':colors[value],i%width,Math.floor(i/width),1,1);
  }
  mini.save();mini.imageSmoothingEnabled=false;
  mini.drawImage(layer.canvas,0,0,192,128);
  mini.scale(48/width,32/height);
  for(const u of [...s.buildings,...s.bases,...s.enemies,...s.friends,...(s.others||[]),s.hero]){
    if(!battle.visible[index(Math.floor(u.x/32),Math.floor(u.y/32))])continue;
    block(mini,u===s.hero?'#f9c57a':u.id<0||hostileSet.has(u)?'#f48471':'#7bd1bd',u.x/8-1,u.y/8-1,3,3);
  }
  for(const u of s.enemies)if(u.boss)block(mini,u.tint,u.x/8-4,u.y/8-4,9,9);
  for(const base of s.bases){
    const x=base.x/8,y=base.y/8;
    block(mini,'#421f29',x-4,y-4,9,9);
    block(mini,base.id===-2?'#ff6057':'#ffa271',x-3,y-3,7,7);
    block(mini,'#421f29',x-1,y-1,3,3);
  }
  if(s.throne&&s.throne.step!=='defeated'){
    mini.strokeStyle='#ffe97a';mini.lineWidth=5;mini.beginPath();mini.arc(s.throne.x/8,s.throne.y/8,11,0,Math.PI*2);mini.stroke();
  }
  if(s.rift)block(mini,'#ff67db',s.rift.x/8-4,s.rift.y/8-4,8,8);
  if(s.ping?.until>s.time)block(mini,'#ffff50',s.ping.x/8-3,s.ping.y/8-3,6,6);
  mini.strokeStyle='#9ca8af';mini.strokeRect(cam.x/8+.5,cam.y/8+.5,cam.w/8-1,cam.h/8-1);mini.restore();
}

export function buildingIcon(type,battle,level=1,skin){
  const canvas=document.createElement('canvas');
  canvas.width=40;canvas.height=48;
  const ctx=canvas.getContext('2d');
  if(buildings[type]){ctx.translate(4,12);ctx.scale(.8,.8);structure(ctx,{type,x:20,y:27,id:1,level,cool:0},battle);}
  else{
    ctx.scale(1.5,1.5);
    actor(ctx,{type:troops[type]?type:'hero',role:type,skin,x:13,y:21});
  }
  return canvas;
}

// Hand-layered skyline for the landing screen.
export function skyline(canvas){
 const c=canvas.getContext('2d'),r=(t,x,y,w,h)=>block(c,t,x,y,w,h);
 const sky=c.createLinearGradient(0,0,0,220);
 ['#181c43','#585584','#d67977','#ffbd78','#4d466d'].forEach((v,i)=>sky.addColorStop(i/4,v));
 r(sky,0,0,480,270);
 for(let i=0;i<190;i++)r('#fff5bfaa',hash(i,0)%480,hash(0,i)%94,1,1);
 for(let y=-40;y<=40;y++){
   const w=Math.round(Math.sqrt(1600-y*y));
   r(y<2?'#ffefac':'#ffd589',345-w,109+y,w*2+1,1);
 }
 for(let i=0;i<44;i++){
   const x=hash(3,i)%480,y=54+hash(4,i)%95;
   r('#fba58877',x,y,hash(i,1)%86,2);r('#ffda9555',x+13,y-3,hash(i,2)%35,3);
 }
 for(let j=0;j<3;j++)for(let x=0;x<480;x++){
   const y=139+j*27+17*Math.sin(x/39+j)+7*Math.cos(x/12)+3*Math.cos(x/4)+hash(x,j)%3;
   r(['#865678','#594666','#303452'][j],x,y,1,270-y);
   if(j===1&&x%3===0)r('#594666',x,y-hash(x,3)%18,4,24);
 }
 function tower(x,y,w){
   r('#1b233a',x,y,w,240-y);r('#584155',x,y,5,240-y);
   r('#131e31',x-3,y-4,w+6,9);r('#df8164',x-3,y-4,w+3,2);
   for(let j=0;j<4;j++)r('#151a30',x+j*w/4,y-9,w/7,6);
   for(let k=0;k<4;k++)for(let i=0;i<w-7;i+=6)r(hash(i,k+x)%3?'#ffa953':'#34314a',x+5+i,y+10+k*9,2,4);
 }
 tower(393,122,29);tower(360,145,24);tower(427,156,18);tower(313,174,26);
 r('#161d33',401,73,2,42);
 for(let i=0;i<32;i++)r('#da4745',400-i,74+Math.sin(i*.2)*2,1,14-i*.24);
 for(let x=0;x<480;x++){
   const y=220+14*Math.sin(x/41)+6*Math.cos(x/17)+hash(x,6)%5;
   r('#10192a',x,y,1,270-y);
   if(x%8===0&&(x<295||x>438)){
     const h=hash(x,8)%41+12;
     for(let k=0;k<h;k++)r('#10192a',x-k*.21,y-h+k,1+k*.42,3);
   }
 }
 for(let i=0;i<85;i++)r('#ffba56',hash(i,7)%480,190+hash(i,8)%79,1,2);
 c.save();c.translate(302,211);c.scale(3,3);
 actor(c,{type:'hero',heading:-.35,x:0,y:0});c.restore();
}
function monarchArt(ctx,u,t){
 if(u.spinEnd33>t){
   ctx.save();ctx.translate(u.x,u.y);ctx.rotate((u.spinEnd33-t)*8.666);ctx.translate(-u.x,-u.y);
   monarchArt(ctx,{...u,spinEnd33:0},t);ctx.restore();return;
 }
 if(u.part)return emperorArt(ctx,u,t);
 if(u.wind?.type==='vanish')return;
 if(u.mask)u={...u,boss:u.mask,tint:({ram:'#dd9850',eye:'#a786ff',wasp:'#a6ef71'})[u.mask]};
 const wings=['dawn','wasp','flux'].includes(u.boss);
 const phase=u.stage===2||u.hp<u.maxHp*.45;
 const tint=phase&&!u.stage?'#ff4066':u.tint;
 const gold='#ffeab4',ink='#160f26',dark='#4c213c';
 const heart=u.boss==='heart',size=u.march?4:u.zone||u.wave===30||u.wave===35?3:2;
 ctx.save();ctx.translate(Math.round(u.x),Math.round(u.y)-Math.round(Math.sin(t*4)*3));ctx.scale(size,size);
 const px=(color,x,y,w,h)=>block(ctx,color,x,y,w,h);
 px('#100d2377',-10,5,20,3);
 if(u.stage===2){
   for(let i=0;i<48;i++){
     const a=i*Math.PI/24+t*.6,r=i%3?16:18;
     px(i%3?tint:gold,Math.round(r*Math.cos(a)),Math.round(r*Math.sin(a)),1,i%3?1:2);
   }
 }
 if(u.boss==='riders'&&phase){
   for(let i=-14;i<=14;i++){
     const y=Math.round(Math.sqrt(Math.max(0,196-i*i)));
     px(ink,i,-y,1,y*2);px('#28476e',i,1-y,1,2*y-3);
     px(tint,i,2-y,1,2);
     if(i%4===0)px('#43a6bb',i,y-3,2,Math.round(6+4*Math.sin(i+t*5)));
   }
   for(const k of [-1,1]){px(ink,6*k-4,-6,8,6);px(gold,6*k-1,-5,2,4);}
   px(ink,-7,2,14,6);
   for(let i=0;i<5;i++)px(tint,-6+i*3,3,1,4);
   ctx.restore();return;
 }
 if(u.boss==='omega'||u.boss==='umbra'||u.boss==='eclipse'){
   for(const k of [-1,1]){
     ctx.save();ctx.scale(k,1);
     for(let j=0;j<10;j++){
       const x=7+j,y=Math.round(-5-Math.pow(j,1.26));
       px(ink,x,y,5,7);px(j%3?tint:gold,x+1,y,3,4);
     }
     if(u.boss==='omega'||phase){
       const y=Math.round(1+Math.sin(t*3)*3);
       px(ink,13,y-4,9,10);px(tint,14,y-3,7,7);
       for(let i=0;i<4;i++)px(gold,14+i*2,y+1,1,6-i);
       px(ink,15,y-2,5,4);px(gold,17,y-1,2,2);
     }
     ctx.restore();
   }
 }
 if(u.boss==='riders'||u.boss.endsWith('Knight')){
   px(ink,-12,3,22,7);px(tint,-10,4,18,3);
   for(const x of [-10,-6,4,8])px(ink,x,7,2,6+Math.round(2*Math.sin(t*8+x)));
   px(ink,-14,-2,6,9);px(gold,-14,1,2,2);px(tint,11,-18,1,32);px(gold,10,-18,3,5);
 }
 for(const k of [-1,1]){
   ctx.save();ctx.scale(k,1);
   if(wings){
     for(let i=0;i<5;i++){
       const y=-6+i*2+Math.round(Math.sin(t*6+i*.3)*2);
       px(ink,4,y-1,13-i*2,4);px(tint,5,y,11-i*2,2);px(gold,13-i*2,y,3,1);
     }
   }else if(!heart){
     px(ink,3,-10,6,8);px(ink,7,-15,3,8);px(tint,8,-13,1,6);px(tint,5,-9,4,4);
     px(ink,7,0,4,6);px(tint,8,1,2,4);px(gold,9,4,1,3);
   }
   if(heart){px(dark,1,-12,3,9);px(tint,2,-13,3,6);px(ink,1,-8,6,9);px(tint,2,-7,4,7);}
   ctx.restore();
 }
 for(let i=-6;i<=5;i++){
   const w=heart?Math.min(7,7-i):Math.min(8,10-Math.abs(i));
   px(ink,-w-1,i,2*w+2,1);px(i<-3?tint:dark,-w,i,2*w,1);px(tint,-w,i,1,1);
 }
 if(u.boss==='omega')for(let j=-3;j<=3;j++){px(ink,j*2,-13+Math.abs(j),2,8);px(gold,j*2,-13+Math.abs(j),1,4);}
 if(u.boss==='flux'&&phase)for(const k of [-1,1]){
   const y=Math.round(-4+4*Math.sin(t*4+k));
   px(ink,k*12-4,y,8,7);px('#c0c0ff',k*12-3,y+1,6,5);px(ink,k*12-2,y+2,4,2);
 }
 if(u.boss==='ram'||u.boss==='eclipse')for(let i=-2;i<=2;i++)px(gold,i*3,-10+Math.abs(i),1,5);
 if(u.boss==='dawn'||u.boss==='eye'){px(gold,-7,-11,14,1);px(gold,-5,-13,10,1);}
 px(ink,-6,-4,12,6);px(tint,-5,-3,10,4);px(gold,-2,-4,4,6);px(ink,-1,-3,2,4);
 for(let i=-2;i<=2;i++)px(phase?gold:tint,i*2,3,1,2);
 if(u.boss==='flux'||phase)for(let i=0;i<6;i++)px(tint,Math.round(12*Math.cos(t*2+i*1.05)),Math.round(11*Math.sin(t*2+i*1.05)),2,2);
 ctx.restore();
}

export function tentArt(ctx,x,y){
 ctx.save();ctx.translate(x,y);
 const r=(c,a,b,w,h)=>block(ctx,c,a,b,w,h);
 const ink='#171627',wood='#9f5541',gold='#ffca66',cloth='#ec674a';
 r('#11112888',2,37,52,7);r(ink,5,10,46,30);r(wood,7,14,42,23);r('#352134',10,14,36,17);
 for(let j=0;j<7;j++){
   const col=j%2?'#ffdda4':cloth;
   r(ink,4+j*6,2,12,9);r(col,7+j*6,4,6,8);
   r(ink,1+j*7,10,12,8);r(col,3+j*7,10,7,6);r(j%2?'#dca05f':'#a33541',4+j*7,16,5,3);
 }
 r(ink,19,17,18,14);r('#37a18d',21,17,14,11);r('#92e6b3',24,17,8,2);r(ink,23,21,10,6);
 r(gold,24,22,2,2);r(gold,30,22,2,2);r(ink,4,29,48,11);r(wood,6,31,44,7);r(gold,6,30,44,2);
 for(const a of [10,39]){r(gold,a,23,5,6);r('#fff6be',a+1,22,2,6);r(ink,a,33,7,2);}
 r('#3dbbaf',25,32,6,5);r('#90ffdc',27,31,2,4);ctx.restore();
}

// Segmented bronze greave with three talons. The shadow stays at the locked target.
function ironHeel(ctx,x,y){
 ctx.save();ctx.translate(x,y);
 for(let j=0;j<7;j++){
   const h=-128+j*17,r=15+j;
   block(ctx,'#160e24',-r,h,2*r,19);
   block(ctx,'#77343e',-r+3,h+2,r*2-6,12);
   block(ctx,'#e48647',-r+3,h+2,r*2-6,3);
   block(ctx,'#ffcd71',-5,h+4,10,8);
 }
 block(ctx,'#170e1e',-30,-17,60,45);
 block(ctx,'#a84936',-26,-14,52,33);
 block(ctx,'#f79a41',-24,-10,48,7);
 block(ctx,'#fff4b5',-6,-9,12,12);
 for(let j=-1;j<=1;j++){
   block(ctx,'#291629',j*19-9,9,18,24);
   block(ctx,'#d88338',j*19-7,11,14,17);
   block(ctx,'#ffeb9e',j*19-5,22,10,8);
 }
 ctx.restore();
}

// A brass reliquary split into three independently targetable silhouettes.
function emperorArt(c,u,time){
 const dark='#150d20',red='#822138',gold='#ffa849',bone='#fff1b1',hot=u.stage===2?'#ff3627':'#ff567b';
 c.save();c.translate(Math.round(u.x),Math.round(u.y+Math.sin(time*3+(u.side||0))*3));
 if(u.retreat>time)c.globalAlpha=.65;
 const p=(color,x,y,w,h)=>block(c,color,x*3,y*3,w*3,h*3);
 if(u.side){
   c.scale(u.side,1);
   p(dark,-7,-6,15,14);p(red,-6,-6,13,13);
   p(gold,-6,5,13,3);p(bone,-4,5,9,1);
   for(let i=0;i<4;i++){
     const x=-7+i*4,y=-10+Math.abs(i-1);
     p(dark,x,y,4,9);p('#ba4a42',x+1,y+1,3,7);
     p(gold,x+1,y+1,3,2);p(bone,x+1,y+1,1,1);
     p(red,x+1,y+4,3,1);
   }
   p(dark,-10,-4,6,7);p(gold,-9,-3,4,5);p(bone,-9,-3,1,3);
   p(dark,-5,-3,11,6);p(u.tint,-4,-2,9,4);p(dark,-1,-2,3,4);p(bone,0,-1,1,2);
   p(gold,-2,7,5,2);p(u.tint,-1,8,3,2);
 }else{
   const open=u.stage===2;
   for(let j=0;j<18;j++){
     const a=j*Math.PI/9+time*.34;
     p(j%3?hot:bone,Math.round(Math.cos(a)*19),Math.round(Math.sin(a)*18),1,1);
   }
   p(dark,-13,-9,27,18);p(dark,-9,6,19,7);p(open?'#deb67c':red,-12,-8,25,15);
   for(const side of [-1,1]){
     c.save();c.scale(side,1);
     for(let j=0;j<6;j++){
       p(dark,10+j,-6-j*2,5,7);p(gold,11+j,-5-j*2,3,5);p(bone,13+j,-5-j*2,1,3);
     }
     for(let j=0;j<4;j++)p(open?'#c74733':'#e58a3f',8-j,3+j*2,5,2);
     p(dark,2,-5,10,5);p(hot,3,-4,8,3);p(bone,4,-4,5,2);p(dark,6,-4,1,3);
     p(gold,1,-6,6,2);p(gold,7,-8,5,3);
     if(open){p(hot,10,-3,1,6);p(bone,11,2,2,4);}
     c.restore();
   }
   p(dark,-10,-12,21,5);p(gold,-10,-11,21,3);
   for(let j=-2;j<=2;j++){
     const y=-18+Math.abs(j)*2;
     p(dark,4*j-2,y,5,-11-y);p(gold,4*j-1,y+1,3,-11-y);p(bone,4*j,y,1,4);
   }
   p(dark,-2,-12,5,6);p(hot,-1,-11,3,4);p(bone,0,-11,1,2);
   const jaw=open?14:9;
   p(dark,-8,1,17,jaw);p(red,-6,4,13,jaw-5);p(dark,-5,5,11,jaw-7);
   for(let j=-3;j<=3;j++){
     p(bone,2*j,1,1,2+Math.abs(j)%3);p(gold,2*j,jaw-2,1,2);
   }
   p(gold,-6,jaw,13,1);
   if(open){
     p(hot,-4,6,9,4);p(bone,-2,7,5,2);
     for(const side of [-1,1]){
       p(dark,side*7-4,-5,8,5);p(hot,side*7-2,-4,4,3);p(bone,side*7,-4,1,2);
       for(let k=0;k<3;k++)p(bone,side*(8+k),1+k,2,4-k);
     }
     p(dark,-1,-2,3,2);
   }
 }
 c.restore();
}
function throneFloor(c,a,t){
 const rising=a.step==='rising',age=rising?t-a.start:0,active=a.step==='fight';
 const radius=active?182:52+age*42,col=active?'#ff6547':'#ffcf71';
 c.save();c.translate(a.x,a.y);
 c.fillStyle=active?'#310c22a8':'#351137db';
 c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
 c.strokeStyle=col;c.lineWidth=2;
 for(const r of [radius,radius-7,active?138:39]){
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
 }
 c.save();c.rotate(t*(rising?1.9:.24));
 for(let j=0;j<12;j++){
   c.rotate(Math.PI/6);block(c,col,-2,radius-14,4,9);block(c,'#fff1c4',-4,radius-13,8,2);
   if(j%2===0){c.beginPath();c.moveTo(0,radius-16);c.lineTo((radius-16)*.866,-(radius-16)/2);c.stroke();}
 }
 c.restore();
 if(rising){
   for(let i=-5;i<=5;i++)block(c,'#ffab5344',i*17,-365,8,365);
   c.globalAlpha=Math.min(1,age/1.6);
   emperorArt(c,{x:0,y:-102-120*Math.max(0,1-age/2.4)},t);
   c.fillStyle='#fff0bf';c.font='bold 22px Ash, monospace';c.textAlign='center';c.fillText('대 식 의  황 제',0,56);
 }
 c.restore();
}
