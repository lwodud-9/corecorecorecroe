import {randomBytes,createHmac} from 'node:crypto';
import {isIP} from 'node:net';
export function shield(){
 const salt=randomBytes(32),peers=new Map(),users=new Map();
 let until=0,minute=0,calls=0,denied=0,bytes=0,peak=0,warning=0;
 function roll(now){
   if(now-minute<60000)return;
   minute=now;calls=denied=bytes=0;users.clear();
   for(const [id,p] of peers){
     if(!p.live&&p.ban<=now&&now-p.last>120000)peers.delete(id);
     else p.http=p.ws=p.page=p.rank=0;
   }
 }
 function alert(now){
   if(now-warning>60000){warning=now;console.warn('Traffic surge', {calls,denied,bytes});}
 }
 function meter(n){const now=Date.now();roll(now);bytes+=n;peak=Math.max(bytes,peak);if(bytes>5000000)alert(now);}
 function reject(){if(++denied>=15)alert(Date.now());return false;}
 function permit(req,kind){
   const now=Date.now();roll(now);if(++calls>900)alert(now);
   const forwarded=process.env.RENDER&&req.headers['x-forwarded-for']?.split(',').at(-1)?.trim();
   const address=forwarded&&isIP(forwarded)?forwarded:req.socket.remoteAddress;
   const id=createHmac('sha256',salt).update(address||'unknown').digest('hex').slice(0,12);
   if(!peers.has(id)&&peers.size>=4096)return reject();
   let p=peers.get(id);
   if(!p){p={id,http:0,ws:0,page:0,rank:0,live:0,ban:0};peers.set(id,p);}
   p.last=now;
   if(p.ban>now)return reject();
   if(++p.http>480||kind==='ws'&&++p.ws>36||kind==='page'&&++p.page>40||kind==='rank'&&++p.rank>100){
     p.ban=now+60000;return reject();
   }
   if(kind==='ws'&&(p.live>=12||until>now))return reject();
   req.guardPeer=p;return true;
 }
 function account(name,path){
   let row=users.get(name);
   if(!row){row={requests:0,loads:0};users.set(name,row);}
   if(++row.requests>120||path==='/load'&&++row.loads>12)return reject();
   return true;
 }
 function monitor(ws,req){
   const p=req.guardPeer;p.live++;(p.connections??=new Set()).add(ws);
   let last=req.socket.bytesWritten;
   const sample=()=>{const n=req.socket.bytesWritten;meter(Math.max(0,n-last));last=n;};
   const timer=setInterval(sample,5000);timer.unref();
   ws.once('close',()=>{clearInterval(timer);sample();p.live--;p.connections.delete(ws);});
 }
 function admin({op,id},self){
   const now=Date.now();roll(now);
   if(op==='pause')until=now+15*60000;
   if(op==='open')until=0;
   if(op==='block'||op==='allow'){
     const p=peers.get(id);
     if(p&&p!==self){if(op==='block')for(const ws of p.connections||[])ws.terminate();p.ban=op==='block'?now+600000:0;if(!p.ban)p.http=p.ws=p.rank=p.page=0;}
   }
   const rows=[...peers.values()].sort((a,b)=>Number(b.ban>now)-Number(a.ban>now)||b.http-a.http);
   return {calls,denied,bytes,peak,alert:now-warning<120000,remaining:Math.max(0,Math.ceil((until-now)/1000)),live:rows.reduce((n,p)=>n+p.live,0),
     rows:rows.slice(0,30).map(p=>({self:p===self,id:p.id,calls:p.http,live:p.live,seconds:Math.max(0,Math.ceil((p.ban-now)/1000))}))};
 }
 return {permit,monitor,admin,account,meter,paused:()=>until>Date.now()};
}
