import {index,width,height,inMap} from './data.js';
// A unit edge cost and Manhattan distance keep both searches optimal.
export function route(b,start,end,breach,astar){
 const now=performance.now(),len=width*height;
 const parent=new Int32Array(len).fill(-1),g=new Int32Array(len).fill(1e8),closed=new Uint8Array(len);
 const open=[],ex=end%width,ey=Math.floor(end/width);
 let head=0,expanded=0;
 function push(id){
   if(!astar){open.push(id);return;}
   let j=open.length;
   const cost=g[id]+Math.abs(id%width-ex)+Math.abs(Math.floor(id/width)-ey);
   const node={id,key:cost*(len+1)-g[id]};
   while(j>0){
     const k=(j-1)>>1;
     if(open[k].key<=node.key)break;
     open[j]=open[k];j=k;
   }
   open[j]=node;
 }
 function pop(){
   if(!astar)return open[head++];
   const first=open[0],last=open.pop();
   if(open.length){
     let i=0;
     while(2*i+1<open.length){
       let j=2*i+1;
       if(open[j+1]?.key<open[j].key)j++;
       if(open[j].key>=last.key)break;
       open[i]=open[j];i=j;
     }
     open[i]=last;
   }
   return first.id;
 }
 g[start]=0;push(start);
 while(head<open.length){
   const v=pop();
   if(closed[v])continue;
   closed[v]=1;expanded++;
   if(v===end)break;
   const x=v%width,y=Math.floor(v/width);
   for(const [a,c] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
     const u=index(a,c);
     if(!inMap(a,c)||closed[u]||g[u]<=g[v]+1)continue;
     if(u!==end&&!b.passable(a,c)&&!(breach&&b.byCell.get(u)?.id>0))continue;
     parent[u]=v;g[u]=g[v]+1;push(u);
   }
 }
 const path=[];
 if(closed[end])for(let i=end;i!==-1;i=parent[i])path.push(i);
 path.reverse();
 const stats=b.state.metrics;
 stats.queries++;stats.nodes+=expanded;stats.ms+=performance.now()-now;
 if(path.length){stats.found++;stats.steps+=path.length-1;}
 return path;
}
export function nextStep(b,start,end,siege){
 const cache=b.routeCache,key=end*2+Number(siege);
 if(!cache.has(key)){
   if(cache.size>=48)cache.clear();
   cache.set(key,new Map());
 }
 const steps=cache.get(key);
 if(!steps.has(start)){
   let path=route(b,start,end,false,b.state.rules.astar);
   if(!path.length&&siege)path=route(b,start,end,true,b.state.rules.astar);
   if(!path.length)steps.set(start,null);
   for(let i=0;i+1<path.length;i++)steps.set(path[i],path[i+1]);
 }
 const id=steps.get(start);
 return id==null?null:[id%width-start%width,Math.floor(id/width)-Math.floor(start/width)];
}
