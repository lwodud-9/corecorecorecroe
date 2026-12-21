// Companions travel with their owner. Shared fixed palette for camp and field.
export const flock=[
 ['호박벌','ffbb48',0],['가시콩','94dc78',1],['이슬비','72e1ff',2],['불씨','ff8269',3],['밤나방','be96ff',4],['톱니쥐','91bfc8',5],['솜별','ffe2cc',6],
 ['쌍꼬리','fff479',1],['서리여우','8cbfff',2],['용암새','ff6952',3],['달토끼','cdadff',4],['청동매','73e9c1',5],['별가루','fff6dc',6],['소나기','53bcff',7],['잎도마뱀','adf560',8],['홍옥룡','ff7f93',9],['모래벌','ffc34a',0],
 ['천둥고래','4dfff3',7],['유성사자','ffc735',8],['백야룡','ff83ed',9],['빙하늑대','82acff',2],['태양불사조','ff573e',3]
].map(([name,color,kind],id)=>({id,name,color:'#'+color,kind,stars:id<7?1:id<17?2:3,
 skill:['속사','갈래탄','냉각','발화','연쇄','관통','구체 확산','낙뢰','회전 폭발','삼중 광선'][kind]}));
export function recruit(profile,random=Math.random){
 if(profile.cores<300)return null;
 const n=random(),stars=n<.75?1:n<.99?2:3,group=flock.filter(t=>t.stars===stars);
 const pet=group[Math.floor(random()*group.length)],owned=profile.pets??=[];
 const duplicate=owned.includes(pet.id);
 profile.cores-=duplicate?200:300;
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
export function assistWing(b){
 const s=b.state,h=s.hero,p=flock[h.pet];
 if(!p||h.hp<=0||s.rules.trial||h.petAt>s.time)return;
 const k=p.kind,t=b.nearest(h,s.enemies.concat(s.bases),165+32*p.stars);
 h.petAt=s.time+(t?(.98-.14*p.stars)*(k===0?.5:1):.18);
 if(!t)return;
 const power=[0,9,17,30][p.stars],radius=k===8?95:k===6?68:0;
 const origin={x:h.x-22,y:h.y-18};
 const hit=(u,mul)=>{b.damage(h,u,mul*power,true,'impact');b.effects.push({kind:'beam',x:origin.x,y:origin.y,tx:u.x,ty:u.y,color:p.color,r:p.stars,life:.16})};
 hit(t,k===5||k===7?1.6:1);
 if(k===2)t.chill=1.5;
 if(k===3){t.dotOwner=h.id;t.burn=3;hit(t,.45)}
 if(k===7)b.effects.push({kind:'beam',x:t.x-24,y:t.y-320,tx:t.x,ty:t.y,color:p.color,r:6,life:.21});
 if(radius)b.effects.push({kind:'burst',x:t.x,y:t.y,color:p.color,r:radius,life:.25});
 let left=[0,1,0,0,2,1,4,0,7,2][k];
 for(const u of s.enemies){
   if(!left)break;
   if(u===t||u.hp<=0)continue;
   const dx=t.x-h.x,dy=t.y-h.y;
   if(k===5&&(Math.abs((u.x-t.x)*dy-(u.y-t.y)*dx)>14*Math.hypot(dx,dy)||(u.x-t.x)*dx+(u.y-t.y)*dy<0))continue;
   if(Math.hypot(t.x-u.x,t.y-u.y)>(radius||130))continue;
   if(k===4){origin.x=t.x;origin.y=t.y}
   hit(u,k===9?1:.65);left--;
 }
}
