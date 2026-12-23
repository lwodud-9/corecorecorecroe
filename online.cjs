const {chromium}=require('playwright'),assert=require('assert/strict');
(async()=>{
const c=await chromium.launch({executablePath:process.env.CHROME_BIN||(require('node:fs').existsSync('/tmp/newchrome')?'/tmp/newchrome':undefined),args:['--no-sandbox','--disable-gpu','--no-zygote','--disable-dev-shm-usage']});
try{
const a=await c.newPage(),b=await c.newPage({viewport:{width:390,height:844},hasTouch:true});
for(const p of [a,b]){
 p.on('pageerror',e=>{throw e});p.setDefaultTimeout(5000);
 p.on('websocket',s=>{s.on('framereceived',e=>{const v=JSON.parse(e.payload);if(v.state){
   p.latest=v;
   if(v.packed.reset)p.structures=new Map();
   for(const row of v.packed.buildings)p.structures.set(row[0],row);
   for(const id of v.packed.removed||[])p.structures.delete(id);
 }else if(!v.ticket)console.log(v);});});
 await p.goto('http://localhost:8787');
}
await a.click('#rank');await a.fill('#nick','테스트');await a.fill('#secret','Testing_249');await a.click('[value=register]');await a.waitForSelector('#logout');await a.click('#logout');await a.fill('#secret','Testing_249');await a.click('[value=login]');await a.waitForSelector('#logout');await a.click('#dismiss');
await a.click('#coop');await a.click('#createRoom');await a.waitForSelector('#number');
await b.click('#coop');await b.selectOption('#role','warden');await b.fill('#code',await a.innerText('#number'));await b.click('#joinRoom button');await a.click('#launch');
await b.waitForSelector('#talk');await a.waitForSelector('#talk');
const x=b.latest.state.hero.x;await b.keyboard.down('d');await b.keyboard.down('ArrowRight');await b.waitForTimeout(750);
await b.keyboard.up('d');await b.keyboard.up('ArrowRight');
assert(b.latest.state.hero.x>x);assert(a.latest.packed.shots.length);assert.equal(b.latest.state.hero.hp,150);
await a.keyboard.press('Space');await b.waitForTimeout(350);assert(b.latest.state.suspended);
await a.keyboard.press('3');await a.click('#quick');await b.waitForTimeout(500);assert([...b.structures.values()].some(t=>t[1]==='turret'));
await a.click('#pause');await a.click('#summon');
await b.click('#ping');await b.click('#talk');await b.fill('#line','공격!');await b.click('#radioForm button');await b.click('#mute');
for(let i=0;i<100&&(!a.latest.state.enemyCount||b.latest.state.wave!==1);i++)await a.waitForTimeout(100);assert(a.latest.state.enemyCount);assert.equal(b.latest.state.wave,1);assert((await a.textContent('#log')).includes('공격!'));
console.log('passed');await a.click('#menu');await a.click('#quitRoom');await b.waitForSelector('#overlay');
}finally{await c.close()}
})()
