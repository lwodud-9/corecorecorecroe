import {size,width,height,index,buildings,resources,wallPath,troops} from './data.js';
const colors=['#45483a','#253c46','#32373b','#333e34','#414a43','#4b4940'];
const hash=(x,y,n=0)=>((Math.imul(x+31,1597334677)^Math.imul(y+61,3812015801)^Math.imul(n+15,2654435761))>>>0)%997;
const block=(ctx,c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x|0,y|0,w,h);};
function stone(ctx,x,y,c='#676861'){
  block(ctx,'#292e2e',x,y+5,12,6);block(ctx,c,x+1,y+2,10,6);block(ctx,'#919080',x+3,y,6,3);block(ctx,'#444846',x+3,y+7,8,3);
}
function tree(ctx,x,y){
  block(ctx,'#222e29',x+3,y+11,17,11);block(ctx,'#655c48',x+9,y+12,3,9);
  block(ctx,'#34483a',x+3,y+5,15,10);block(ctx,'#415743',x+5,y+2,11,11);
  block(ctx,'#53664a',x+7,y,6,8);block(ctx,'#5c6d4d',x+5,y+5,4,3);block(ctx,'#2c3c31',x+12,y+9,5,5);
}
export function terrainArt(map){
  const canvas=document.createElement('canvas');canvas.width=width*size;canvas.height=height*size;
  const ctx=canvas.getContext('2d');
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const a=x*size,b=y*size,t=map[index(x,y)];
    block(ctx,colors[t],a,b,32,32);
    for(let n=0;n<12;n++){
      const h=hash(x,y,n);
      const palette=t===1?['#345361','#2d4854','#496972']:['#515345','#393e35','#656452','#58594b'];
      block(ctx,palette[h%palette.length],a+h%28,b+(h>>4)%30,2+h%4,t===1?1:2);
    }
    if(t===1) {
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
  return canvas;
}
function structure(ctx,b,battle){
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
  } else {
    const big=b.type==='core'||b.type==='enemycore'||b.type==='outpost';
    block(ctx,'#252c2d',x-15,y-11,32,28);block(ctx,'#303d40',x-14,y-13,28,25);
    block(ctx,'#586767',x-12,y-12,24,18);block(ctx,'#86928a',x-11,y-11,22,2);
    block(ctx,light,x-10,y+8,20,2);block(ctx,'#293538',x-10,y-6,20,10);
    for(const side of [-13,9]){
      block(ctx,'#202d39',x+side,y+5,5,9);
      block(ctx,'#92a4a1',x+side,y+5,5,2);
    }
    if(big){
      block(ctx,'#17242f',x+6,y-25,2,14);
      block(ctx,light,x+8,y-24,8,5);
      block(ctx,light,x+15,y-23+Math.round(Math.sin(battle.state.time*4)),3,4);
      block(ctx,enemy?'#764945':'#466a62',x-8,y-16,16,18);
      block(ctx,light,x-6,y-15,12,3);block(ctx,light,x-3,y-9,6,7);
      for(const a of [-12,9]){block(ctx,'#1c2528',x+a,y-6,4,12);block(ctx,light,x+a,y-2,3,2);}
    }else if(b.type==='turret'){
      ctx.save();ctx.translate(x,y);ctx.rotate(b.aim??-.8);
      const recoil=Math.max(0,(b.cool-.32)*26);
      ctx.translate(-Math.round(recoil),0);
      if(recoil>1)block(ctx,'#ffec95',19,-3,6,6);
      if(b.level>1)block(ctx,'#acbabc',2,-6,16,3);
      block(ctx,'#262f33',-7,-7,15,14);block(ctx,'#818c88',-6,-6,13,10);block(ctx,light,0,-2,16+(b.level-1)*3,4);ctx.restore();
    }else if(b.type==='forge'){
      block(ctx,'#293641',x-10,y-17,6,16);
      block(ctx,'#a4b8be',x-10,y-17,6,3);
      block(ctx,'#ff8448',x-6,y-4,13,8);
      block(ctx,'#ffe384',x-4,y,9,3);
      for(let i=0;i<3;i++){
        const t=(Math.floor(battle.state.time*10)+i*5)%16;
        block(ctx,'#89948c',x-9+(t>>2),y-19-t,2+i,2+i);
      }
    }else if(b.type==='mill'){
      for(let i=0;i<3;i++){
        block(ctx,'#614637',x-12,y-9+i*5,20,5);
        block(ctx,'#dda569',x-11,y-9+i*5,16,2);
        block(ctx,'#f8ca89',x+5,y-8+i*5,4,3);
      }
      ctx.save();ctx.translate(x+6,y-8);ctx.rotate(battle.state.time*2);
      for(let i=0;i<4;i++){block(ctx,'#ced6cb',-1,-7,3,14);ctx.rotate(Math.PI/4);}
      block(ctx,'#364250',-2,-2,4,4);ctx.restore();
    }else if(b.type==='mine'){
      const phase=Math.floor(battle.state.time*8)%4;
      block(ctx,'#9c835a',x-10,y-11,5,16);block(ctx,'#9c835a',x+5,y-11,5,16);
      block(ctx,light,x-2,y-8+phase,4,11);
    }else{
      block(ctx,'#818884',x-10,y-9,20,7);block(ctx,'#1b282b',x-6,y-2,12,10);block(ctx,light,x-5,y-5,10,2);
    }
    if(!enemy&&b.level>1)for(let i=0;i<b.level;i++)block(ctx,light,x-6+i*5,y-13,3,2);
  }
}
const suits={
  guard:['#4165ac','#94cfff','#ffffbb'],
  scout:['#6b9336','#cbeb62','#d9ffff'],
  ranger:['#744bb3','#d6aeff','#ecff77'],
  warden:['#305a84','#a3dfff','#ffffff'],
  tracker:['#788743','#e6ff62','#ffffff'],
  hero:['#e59937','#ffdf83','#94ffff'],
  soldier:['#318c87','#7fe4ba','#defbf6'],
  heavy:['#a54346','#ff9166','#ffeb88'],
  runner:['#c35034','#ffb735','#ffedac'],
  caster:['#794989','#e495ff','#fcddff'],
  raider:['#9c3641','#eb6550','#ffe0b2']
};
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
  if(u.type==='guard'){rect(ink,-11,-8,10,16);rect(trim,-10,-7,8,13);rect(armor,-8,-6,4,11);}
  if(u.type==='ranger'){rect(trim,-8,-14,16,2);rect(trim,4,-18,3,5);}
  if(u.type==='scout'){rect(trim,-9,-9,18,2);}
  if(u.skin==='halo')rect('#ffda64',-8,-19,16,2);
  if(u.skin==='ice'){rect('#83faff',-10,-13,3,8);rect('#83faff',7,-13,3,8);}
  if(u.variant){
    const color=['','#ffe161','#fc82b9','#94caff'][u.variant];
    for(const side of [-1,1])rect(color,side*7-1,-18,3,9);
    rect(color,-5,-10,10,3);
  }
  if(u.type==='runner')rect(trim,-2,-18,4,6);
  if(u.type==='caster')rect(visor,-1,-18,2,3);
  ctx.translate(0,1);ctx.rotate(angle);
  rect(ink,5,-2,12,6);rect('#9daeb4',7,-1,9,2);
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
function feedback(ctx,battle){
  for(const e of battle.effects){
    if(e.kind!=='text'&&e.kind!=='debris')continue;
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
export function draw(ctx,mini,terrain,battle,cam,ui){
  const s=battle.state,startX=Math.floor(cam.x/size),startY=Math.floor(cam.y/size);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(terrain,cam.x,cam.y,cam.w,cam.h,0,0,768,512);
  ctx.save();ctx.scale(cam.zoom,cam.zoom);ctx.translate(-cam.x,-cam.y);
  landscape(ctx,battle,cam);
  const dark=.32*(1-Math.cos(s.time*Math.PI/60))/2;
  ctx.fillStyle='rgba(8,17,55,'+dark+')';
  ctx.fillRect(cam.x,cam.y,cam.w,cam.h);
  for(const b of s.buildings){
    if(!['core','turret','forge'].includes(b.type))continue;
    const light=ctx.createRadialGradient(b.x,b.y,2,b.x,b.y,56);
    light.addColorStop(0,'rgba(255,205,114,'+(dark+.14)+')');
    light.addColorStop(1,'rgba(255,190,85,0)');
    ctx.fillStyle=light;ctx.fillRect(b.x-56,b.y-56,112,112);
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
  const objs=[...s.drops,...s.buildings,...s.bases,...s.friends,...s.enemies].sort((a,b)=>a.y-b.y);
  objs.push(s.hero);
  if(ui.overview){
    structure(ctx,{x:355,y:435,type:'core',level:3,id:1},battle);
    structure(ctx,{x:400,y:459,type:'turret',level:2,id:2},battle);
  }
  for(const o of objs){
    const i=index(Math.floor(o.x/size),Math.floor(o.y/size));
    if(!battle.visible[i]&&!ui.overview)continue;
    if(o.id<0){
      const phase=Math.floor(s.time*4)%2;
      block(ctx,'#371f26',o.x-12,o.y-24,24,5);
      block(ctx,phase?'#ffad76':'#f06157',o.x-11,o.y-23,22,3);
    }
    if(o.part){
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
      if(o.level||o.id<0)structure(ctx,o,battle);else actor(ctx,o);
      if(ui.selected.has(o.id)){
        ctx.strokeStyle='#9eeed1';ctx.strokeRect((o.x|0)-14,(o.y|0)-17,28,31);
        const range=buildings[o.type]?.range;
        if(range){ctx.strokeStyle='#8dd6b77a';ctx.beginPath();ctx.arc(o.x,o.y,battle.reach(o),0,2*Math.PI);ctx.stroke();}
      }
      if(o.hp<o.maxHp&&o.hp>0&&!(o.id===0&&s.rules.blind)){
        block(ctx,'#272c2c',o.x-12,o.y-19,24,3);
        block(ctx,o.id<0||s.enemies.includes(o)?'#e97d6c':'#82cfac',o.x-12,o.y-19,Math.round(24*o.hp/o.maxHp),3);
      }
    }
  }
  for(const shot of battle.shots){
    block(ctx,'#d89e58',shot.x-shot.dx*5-1,shot.y-shot.dy*5-1,3,3);
    block(ctx,'#ffe1a3',shot.x-2,shot.y-2,5,4);
  }
  for(const e of battle.effects){
    if(e.kind==='text'||e.kind==='debris')continue;
    ctx.strokeStyle={ring:'#f2c88d',shot:'#f7dc9a',red:'#dd7865',arc:'#8eeafa',split:'#b3e590',impact:'#ffe1a3'}[e.kind];
    ctx.beginPath();
    if(e.kind==='ring'){
      const radius=Math.max(4,27-e.life*28);
      for(let i=0;i<10;i++){
        const angle=i*Math.PI/5;
        block(ctx,i%2?'#ffd58e':'#ed9f68',e.x+Math.cos(angle)*radius,e.y+Math.sin(angle)*radius,2,2);
      }
    }
    else if(e.kind==='impact')ctx.arc(e.x,e.y,3+(1-e.life/.15)*7,0,2*Math.PI);
    else{ctx.moveTo(e.x,e.y);if(e.kind==='arc')ctx.lineTo((e.x+e.tx)/2+7,(e.y+e.ty)/2-7);ctx.lineTo(e.tx,e.ty);}
    ctx.stroke();
  }
  feedback(ctx,battle);
  if(!ui.overview)for(let y=startY;y<Math.min(height,startY+Math.ceil(cam.h/32)+1);y++)for(let x=startX;x<Math.min(width,startX+Math.ceil(cam.w/32)+1);x++){
    const i=index(x,y);
    if(!battle.visible[i])block(ctx,s.seen[i]?'#10182187':'#10161de9',x*size,y*size,32,32);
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
  mini.save();mini.scale(48/width,32/height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=index(x,y);
    block(mini,s.seen[i]?colors[battle.map[i]]:'#202732',x*4,y*4,4,4);
  }
  for(const u of [...s.buildings,...s.bases,...s.enemies,...s.friends,s.hero]){
    if(!battle.visible[index(Math.floor(u.x/32),Math.floor(u.y/32))])continue;
    block(mini,u.id===0?'#f9c57a':u.id<0||s.enemies.includes(u)?'#f48471':'#7bd1bd',u.x/8-1,u.y/8-1,3,3);
  }
  for(const base of s.bases){
    const x=base.x/8,y=base.y/8;
    block(mini,'#421f29',x-4,y-4,9,9);
    block(mini,base.id===-2?'#ff6057':'#ffa271',x-3,y-3,7,7);
    block(mini,'#421f29',x-1,y-1,3,3);
  }
  mini.strokeStyle='#9ca8af';mini.strokeRect(cam.x/8+.5,cam.y/8+.5,cam.w/8-1,cam.h/8-1);mini.restore();
}

export function buildingIcon(type,battle,level=1,skin){
  const canvas=document.createElement('canvas');
  canvas.width=40;canvas.height=48;
  const ctx=canvas.getContext('2d');
  if(buildings[type])structure(ctx,{type,x:20,y:27,id:1,level,cool:0},battle);
  else{
    ctx.scale(1.5,1.5);
    actor(ctx,{type:troops[type]?type:'hero',role:type,skin,x:13,y:21});
  }
  return canvas;
}
