// Start the local game service on port 8787, then run this with Playwright.
// Delay only outbound control events. Measure the hero position actually drawn,
// not the arrival time of server packets. The bundle on disk is never modified.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const c=await chromium.launch({executablePath:process.env.CHROME_BIN||(require('node:fs').existsSync('/tmp/newchrome')?'/tmp/newchrome':undefined),args:['--no-sandbox','--disable-gpu','--no-zygote','--disable-dev-shm-usage']});
try{
const a=await c.newPage({viewport:{width:844,height:390},hasTouch:true});
a.on('pageerror',e=>{throw e;});a.setDefaultTimeout(7000);
await a.addInitScript(delay=>{
 window.drawn=[];window.stops=[];window.records=[];
 const orig=WebSocket.prototype.send;
 WebSocket.prototype.send=function(data){if(JSON.parse(data).action==='keys'){setTimeout(()=>{if(this.readyState===1)orig.call(this,data)},delay)}else orig.call(this,data)};
 addEventListener('keyup',e=>{if('ws'.includes(e.key))window.stops.push([performance.now(),window.drawn.at(-1)?.[1],e.key])})
 addEventListener('keydown',e=>{if('ws'.includes(e.key))window.records.push([performance.now(),window.drawn.at(-1)?.[1],e.key])})
},+(process.env.DELAY||150));
await a.route('http://localhost:8787/',async route=>{
 const res=await route.fetch(),body=(await res.text()).replace('draw(ctx,screenMini,terrain,battle,camera,ui);','window.drawn.push([performance.now(),battle.state.hero.y,battle.state.time]); draw(ctx,screenMini,terrain,battle,camera,ui);');
 await route.fulfill({response:res,body});
});
await a.goto('http://localhost:8787/');
await a.click('#coop');await a.click('#createRoom');await a.waitForSelector('#number');
await a.evaluate(code=>{window.extra=[0,1,2].map(i=>{let w=new WebSocket('ws://localhost:8787/coop');w.onopen=()=>w.send(JSON.stringify({action:'join',compact:1,stream:2,code}));w.onmessage=e=>{const m=JSON.parse(e.data);if(m.state)w.send(JSON.stringify({action:'keys',keys:['arrowright']}))};return w})},await a.innerText('#number'));
await a.click('#launch');await a.waitForSelector('#talk');await a.waitForTimeout(900);
for(const k of ['s','w','s','w','s','w']){
 await a.keyboard.down(k);await a.waitForTimeout(380);await a.keyboard.up(k);await a.waitForTimeout(500);
}
const report=await a.evaluate(()=>{
 const h=window.drawn,delta=h.slice(11).map(([t],i)=>t-h[i+10][0]).sort((a,b)=>a-b);
 const events=records.map(([t,y,k])=>{const move=h.find(v=>v[0]>=t&&(k==='s'?v[1]-y:y-v[1])>=.75);return move?Math.round(move[0]-t):null});
 const extraTravel=window.stops.map(([t,y,k])=>Math.round(Math.max(...h.filter(v=>v[0]>=t&&v[0]<t+465).map(v=>Math.abs(v[1]-y)))*10)/10);
 return {events,extraTravel, fps:Math.round(delta.length*1000/(h.at(-1)[0]-h[10][0])),p95:delta[Math.floor(.95*delta.length)],positions:records.map(v=>Math.round(v[1])),gameSeconds:h.at(-1)[2]}
});
console.log(report);
assert(report.events.length===6&&report.events.every(Number.isFinite));
assert(report.extraTravel.every(Number.isFinite));
if((process.env.DELAY||150)==150){
 assert(report.events.filter(n=>n<100).length>=5,'late local motion');
 assert(report.extraTravel.filter(n=>n<24).length>=5,'late stop');
}
}finally{await c.close()}
})()
