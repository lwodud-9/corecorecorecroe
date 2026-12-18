// In-memory rotation only. No participants or measurements persisted.
let deck=[];
export function variant(manual=''){
 if(!deck.length){
   deck=['A','B','C','D'];
   for(let i=3;i>0;i--){
     const j=Math.floor(Math.random()*(i+1));
     [deck[i],deck[j]]=[deck[j],deck[i]];
   }
 }
 const group=['A','B','C','D'].includes(manual)?manual:deck.pop();
 return {trial:true,role:'hero',skin:'plain',group,adaptive:'CD'.includes(group),astar:'BD'.includes(group)};
}
export function summary(s){
 const m=s.metrics,n=m.queries||1;
 return [s.rules.group+'형 · '+(s.rules.adaptive?'적응형':'고정형')+' / '+(s.rules.astar?'A*':'BFS'),
 Math.floor(s.time)+'초 생존 · '+s.kills+' 처치 · 난이도 변경 '+m.changes+'회',
 '경로 탐색 '+m.queries+'회 · 평균 '+(m.nodes/n).toFixed(1)+'칸 · '+(m.ms/n).toFixed(3)+'ms',
 '평균 경로 '+(m.steps/(m.found||1)).toFixed(1)+'칸 · 광물 소비 '+m.spent+' · '+Math.round(m.frames/(m.elapsed||1))+' FPS'].join('\n');
}
