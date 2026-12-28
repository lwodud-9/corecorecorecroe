import {gzipSync,gunzipSync} from 'node:zlib';
import {winterAction,syncForge52} from './wing.js';
import {rooms} from './rooms.mjs';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {DatabaseSync} from 'node:sqlite';
const derive=promisify(scrypt);
const db=new DatabaseSync(process.env.DB_PATH||'goa.sqlite');
db.exec(`CREATE TABLE IF NOT EXISTS clans(name TEXT PRIMARY KEY,tag TEXT);
CREATE TABLE IF NOT EXISTS nickstyles(id INTEGER PRIMARY KEY,badge TEXT);
CREATE TABLE IF NOT EXISTS players(name TEXT PRIMARY KEY,salt TEXT,hash BLOB,score INTEGER DEFAULT -1);
CREATE TABLE IF NOT EXISTS coop_scores(name TEXT PRIMARY KEY,score INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,name TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,body TEXT,sent INTEGER);
CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,name TEXT,start INTEGER,score INTEGER);`);
const token=()=>randomBytes(32).toString('hex');
const digest=value=>createHash('sha256').update(value).digest('hex');
const origin=process.env.GAME_ORIGIN||'http://localhost:8787';
const limits=new Map();
setInterval(()=>{
  limits.clear();
  db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
  db.prepare('DELETE FROM runs WHERE start<?').run(Date.now()-86400000);
},60000).unref();
const allowed=o=>o===origin||(!!process.env.RENDER_EXTERNAL_URL&&o===process.env.RENDER_EXTERNAL_URL);
const remote=process.env.GOA_AUTH;
async function authenticate(action,name,password){
 const response=await fetch(remote,{method:'POST',headers:{'Content-Type':'application/json','x-game-key':process.env.GOA_KEY},body:JSON.stringify({action,name,password}),signal:AbortSignal.timeout(18000)});
 if(!response.ok)return 503;
 return (await response.json()).status;
}
db.exec('CREATE TABLE IF NOT EXISTS slots(name TEXT PRIMARY KEY, rev INTEGER, slot TEXT)');
async function record(op,player,payload={}){
 const res=await fetch(remote.replace(/goa-account$/,'goa-record'),{method:'POST',headers:{'Content-Type':'application/json','x-game-key':process.env.GOA_KEY},body:JSON.stringify({op,player,payload}),signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error('저장 서버 응답 오류');
 return res.json();
}
db.exec(`CREATE TABLE IF NOT EXISTS medals(name TEXT PRIMARY KEY,win INTEGER,loss INTEGER);
CREATE TABLE IF NOT EXISTS lobby_photos(id INTEGER PRIMARY KEY, image TEXT);`);
function medal(name,won,seconds){
 const col=won?'win':'loss';
 db.prepare('INSERT INTO medals(name,'+col+') VALUES(?,?) ON CONFLICT(name) DO UPDATE SET '+col+'=min(coalesce('+col+',excluded.'+col+'),excluded.'+col+')').run(name,seconds);
}
db.exec('CREATE TABLE IF NOT EXISTS weekly(name TEXT PRIMARY KEY,week INTEGER,score INTEGER)');
const koreaWeek=()=>Math.floor((Date.now()+9*3600000-4*86400000)/604800000);
function weekly(name,score){
 db.prepare('INSERT INTO weekly VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET week=excluded.week,score=CASE WHEN week=excluded.week THEN max(score,excluded.score) ELSE excluded.score END').run(name,koreaWeek(),score);
}
// Rank ties are determined before the leaderboard shortens long name lists.
let titleCache={kings:[],mutants:[]},freshUntil=0,readingTitles;
async function titleLeaders(){
 if(!remote){
   const kings=db.prepare('WITH scores AS (SELECT name,score FROM players UNION ALL SELECT name,score FROM coop_scores) SELECT DISTINCT name FROM scores WHERE score>=0 AND score=(SELECT max(score) FROM scores)').all();
   const mutants=db.prepare("WITH scores AS (SELECT name,json_extract(slot,'$.profile.clears') AS lv FROM slots) SELECT name FROM scores WHERE lv>0 AND lv=(SELECT max(lv) FROM scores)").all();
   return {kings:kings.map(v=>v.name),mutants:mutants.map(v=>v.name)};
 }
 if(Date.now()>=freshUntil&&!readingTitles){
   readingTitles=record('rank','',{mode:'chatTitles'}).then(rows=>{
     if(!Array.isArray(rows.kings)||!Array.isArray(rows.mutants))throw Error('Invalid leaders');
     titleCache=rows;freshUntil=Date.now()+30000;
   }).catch(()=>{freshUntil=Date.now()+5000}).finally(()=>{readingTitles=null});
 }
 if(readingTitles)await Promise.race([readingTitles,new Promise(resolve=>setTimeout(resolve,1600))]);
 return titleCache;
}
function titlePrefix(name,leaders){
 const badges=[];
 if(leaders.kings.includes(name))badges.push('고아의 왕');
 if(leaders.mutants.includes(name))badges.push('아고');
 if(name==='kjh2009')badges.push('고아');
 return badges.map(t=>'['+t+'] ').join('');
}
const lastVisit=new Map();
function onlinePlayers(now){
 const names=party.active();
 for(const [name,time] of lastVisit)if(now-time>150000)lastVisit.delete(name);else names.add(name);
 return [...names];
}
import {shield} from './shield.mjs';
const guard=shield();
const pageBody=gzipSync(readFileSync(new URL('./index.html',import.meta.url),'utf8').replace(/const API_ORIGIN='[^']*';/,"const API_ORIGIN=location.origin;"));
const server=createServer(async(req,res)=>{
  const page=req.method==='GET'&&['/','/index.html'].includes(req.url);
  if(!guard.permit(req,page?'page':req.url==='/rank'?'rank':'http')){
    if(allowed(req.headers.origin))res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
    res.writeHead(429,{'Retry-After':'60','Content-Type':'application/json'});return res.end('{"error":"요청이 많습니다. 잠시 후 다시 시도하세요."}');
  }
  if(page){
    const packed=/\bgzip\b/.test(req.headers['accept-encoding']||'');
    const payload=packed?pageBody:gunzipSync(pageBody);
    guard.meter(payload.length);
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, max-age=60','Vary':'Accept-Encoding',...(packed?{'Content-Encoding':'gzip'}:{})});
    return res.end(payload);
  }
  res.setHeader('Access-Control-Allow-Origin',allowed(req.headers.origin)?req.headers.origin:origin);
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization, Content-Encoding');
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  res.setHeader('Access-Control-Max-Age','3600');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type','application/json');
  function send(data,status=200){
    if(req.url==='/load'&&data?.rev!=null)data={...data,gzip:true};
    let body=JSON.stringify(data);
    if(body?.length>600&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){
      res.setHeader('Content-Encoding','gzip');body=gzipSync(body,{level:4});
    }
    guard.meter(Buffer.byteLength(body));res.writeHead(status);res.end(body);
  }
  function fail(error){send({error},400);}
  if(req.method==='OPTIONS')return send({});
  if(req.method!=='POST'||!allowed(req.headers.origin))return fail('접속 주소를 확인하세요.');
  try{
    if(guard.paused()&&!['/wake','/login','/load','/save','/logout','/finish','/manage','/shield'].includes(req.url))
      return send({error:'온라인 점검 중입니다. 잠시 후 다시 이용하세요.'},503);
    let body='';
    if(req.url==='/save'&&req.headers['content-encoding']==='gzip'){
      const chunks=[];let n=0;
      for await(const chunk of req){n+=chunk.length;if(n>550000)return fail('입력이 너무 깁니다.');chunks.push(chunk);}
      body=gunzipSync(Buffer.concat(chunks),{maxOutputLength:1650000}).toString('utf8');
      if(body.length>550000)return fail('입력이 너무 깁니다.');
    }else{
    req.setEncoding('utf8');
    for await(const chunk of req){body+=chunk;if(body.length>(req.url==='/save'?550000:req.url==='/send'?100000:2048))return fail('입력이 너무 깁니다.');}
    }
    const data=JSON.parse(body);
    const now=Date.now();
    if(req.url==='/wake')return send({ok:true,now});
    if(req.url==='/presence'&&(!req.headers.authorization||/^Bearer\s*$/i.test(req.headers.authorization)))return send({online:onlinePlayers(now)});
    if(req.url==='/rank'){
      const mode=['cores','honors','coop','mutation','easyMutation','weekly'].includes(data.mode)?data.mode:'solo';
      const me=db.prepare('SELECT name FROM sessions WHERE token=? AND expires>?').get(digest((req.headers.authorization||'').replace(/^Bearer /,'')),now)?.name||'';
      if(me)lastVisit.set(me,now);
      if(remote)return send(await record('rank',me,{mode}));
      if(mode==='weekly')return send(db.prepare('SELECT name,score FROM weekly WHERE week=? ORDER BY score DESC,name LIMIT 1').all(koreaWeek()));
      if(mode==='mutation'||mode==='easyMutation'){
        const path=mode==='mutation'?'$.profile.clears':'$.profile.easyClears';
        return send(db.prepare("SELECT name,json_extract(slot,?) AS score FROM slots WHERE score>0 ORDER BY score DESC,name LIMIT 100").all(path));
      }
      if(mode==='cores'){
        const list=db.prepare("SELECT p.name, coalesce(json_extract(s.slot,'$.profile.cores'),0) AS score FROM players p LEFT JOIN slots s ON p.name=s.name ORDER BY score DESC,p.name").all().map((v,i)=>({...v,pos:i+1}));
        const mine=list.find(r=>r.name===me);
        return send({rows:list.slice(0,100),count:list.length,self:mine?.pos,balance:mine?.score});
      }
      if(mode==='honors')return send([db.prepare('SELECT name,score FROM (SELECT name,score FROM players UNION ALL SELECT name,score FROM coop_scores) WHERE score>=0 ORDER BY score DESC,name LIMIT 1').get(),
        ...['win','loss'].map(col=>db.prepare('SELECT name,'+col+' AS score FROM medals WHERE '+col+' IS NOT NULL ORDER BY score,name LIMIT 1').get())]);
      const sql=mode==='coop'?'SELECT name,score FROM coop_scores':'SELECT name,max(score) AS score FROM runs WHERE score IS NOT NULL GROUP BY name';
      return send(db.prepare(sql+' ORDER BY score DESC,name LIMIT 30').all());
    }
    if(req.url==='/login'||req.url==='/register'){
      const {name,password}=data;
      if(typeof name!=='string'||!/^[가-힣a-zA-Z0-9_]{2,16}$/.test(name)||typeof password!=='string'||password.length<8||password.length>128)return fail('아이디는 한글·영문·숫자·밑줄 2~16자, 비밀번호는 8~128자입니다.');
      const key=process.env.RENDER?req.headers['x-forwarded-for']?.split(',').at(-1)?.trim()||req.socket.remoteAddress:req.socket.remoteAddress;
      limits.set(key,(limits.get(key)||0)+1);
      if(limits.get(key)>30)return fail('잠시 후 다시 시도하세요.');
      if(remote){
        if(Buffer.byteLength(password)>72)return fail('비밀번호는 72바이트까지 가능합니다.');
        const status=await authenticate(req.url.slice(1),name,password);
        if(status!==200){
          if(status===429||status>=500||status===403)return fail('계정 서버에 연결하지 못했습니다. 잠시 후 다시 시도하세요.');
          return fail(req.url==='/register'?'가입하지 못했습니다. 이미 가입한 아이디면 로그인을 눌러 주세요.':'아이디와 비밀번호를 확인하세요. 영문 대소문자를 구분합니다.');
        }
        db.prepare('INSERT OR IGNORE INTO players(name) VALUES(?)').run(name);
      }else{
      const user=db.prepare('SELECT * FROM players WHERE name=?').get(name);
      const salt=user?.salt||token();
      const hash=await derive(password,salt,64);
      if(req.url==='/register'){
        const result=db.prepare('INSERT OR IGNORE INTO players(name,salt,hash) VALUES(?,?,?)').run(name,salt,hash);
        if(!result.changes)return fail('이미 사용 중인 아이디입니다.');
      }else if(!user||!timingSafeEqual(hash,user.hash))return fail('아이디 또는 비밀번호를 확인하세요.');
      }
      const access=remote?await record('access',name):{};
      if(access.blocked)return fail('관리자가 이용을 정지한 계정입니다.');
      const session=token();
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(session),name,now+(data.remember===true?30:1)*86400000);
      lastVisit.set(name,now);
      return send({name,session,admin:access.admin===true});
    }
    const auth=digest((req.headers.authorization||'').replace(/^Bearer /,''));
    const user=db.prepare('SELECT name FROM sessions WHERE token=? AND expires>?').get(auth,now);
    if(!user)return send({error:'세션이 만료됐습니다. 다시 로그인하세요.'},401);
    if(!guard.account(user.name,req.url))return send({error:'요청이 많습니다. 잠시 후 다시 시도하세요.'},429);
    lastVisit.set(user.name,now);
    if(req.url==='/presence')return send({online:onlinePlayers(now)});
    if(req.url==='/clan'){
      if(remote){
        const out=await record('clan',user.name,data);
        return out.error?fail(out.error):send(out);
      }
      const {action,tag,target}=data,name=user.name;
      const find=()=>db.prepare('SELECT tag FROM clans WHERE name=?').get(name)?.tag;
      const members=t=>t?db.prepare('SELECT name FROM clans WHERE tag=? ORDER BY rowid').all(t).map(x=>x.name):[];
      const mine=find();
      if(action==='create'||action==='join'){
        if(mine||typeof tag!=='string'||!/^[가-힣a-zA-Z0-9_]{2,12}$/.test(tag))return fail('소속과 길드 이름을 확인하세요.');
        const n=members(tag).length;
        if(n>=24||Boolean(n)!==(action==='join'))return fail('이름 중복, 정원 또는 길드 유무를 확인하세요.');
        db.prepare('INSERT INTO clans VALUES(?,?)').run(name,tag);
      }else if(action==='leave')db.prepare('DELETE FROM clans WHERE name=?').run(name);
      else if(action==='kick'){
        if(!mine||members(mine)[0]!==name||target===name||typeof target!=='string')return fail('길드장만 가능합니다.');
        db.prepare('DELETE FROM clans WHERE tag=? AND name=?').run(mine,target);
      }
      return send({mine:find(),members:members(find()),listing:db.prepare('SELECT tag clan,count(*) size FROM clans GROUP BY tag ORDER BY size DESC LIMIT 100').all()});
    }
    if(req.url==='/lab'){
      const rights=remote&&await record('access',user.name);
      return rights.admin&&!rights.blocked?send({allowed:true}):send({error:'관리자 전용입니다'},403);
    }
    if(req.url==='/exchange'){
      if(!remote)return fail('온라인 전용 기능입니다');
      if(!['list','sell','buy','take'].includes(data.action)||!Number.isSafeInteger(data.rev))return fail('거래 요청 오류');
      if(data.action==='sell'){
        const entry=await record('load',user.name);
        if(data.item>=22||data.kind==='pet'&&entry.slot?.profile?.evolved?.[data.item]||entry.slot?.profile?.smith?.[data.kind+'-'+data.item])return fail('귀속 물품은 등록할 수 없습니다.');
      }
      const result=await record('exchange',user.name,data);
      if(result.error)return fail(result.error);
      return send(result);
    }
    if(req.url==='/winter'){
      const row=remote?await record('load',user.name):db.prepare('SELECT rev,slot FROM slots WHERE name=?').get(user.name);
      if(!row?.slot||data.rev!==row.rev)return fail('저장 기록이 변경됐습니다. 새로고침 후 다시 시도하세요');
      const slot=remote?row.slot:JSON.parse(row.slot);
      const result=winterAction(slot.profile,data.op,Date.now());
      if(result.error)return fail(result.error);
      syncForge52(slot.profile,slot.state);
      const res=remote?await record('save',user.name,{rev:row.rev,slot}):
        {rev:db.prepare('UPDATE slots SET slot=?,rev=rev+1 WHERE name=? AND rev=?').run(JSON.stringify(slot),user.name,row.rev).changes?row.rev+1:null};
      if(res.rev==null)return fail('다른 기기에서 저장했습니다. 새로고침하세요');
      if(res.bonus)slot.profile.cores+=res.bonus;
      return send({...result,rev:res.rev,profile:slot.profile,now:Date.now()});
    }
    if(req.url==='/manage'||req.url==='/shield'){
      if(!remote)return send({error:'온라인 전용 기능입니다.'},403);
      const {action,target,amount,request}=data;
      const rights=await record('access',user.name);
      if(!rights.admin||rights.blocked)return send({error:'관리 권한이 없습니다.'},403);
      if(!db.prepare('SELECT 1 FROM sessions WHERE token=? AND expires>?').get(auth,Date.now()))return send({error:'다시 로그인하세요.'},401);
      if(req.url==='/shield')return send(guard.admin(data,req.guardPeer));
      if(action==='list'){
        const rows=await record('manage',user.name,{action});
        const online=party.active();
        return send(rows.map(row=>({...row,playing:online.has(row.name)})));
      }
      if(!['grant','kick','ban','unban'].includes(action)||typeof target!=='string'||target===user.name||
         !/^[가-힣a-zA-Z0-9_]{2,16}$/.test(target)||typeof request!=='string'||!/^[a-f0-9-]{36}$/.test(request))return fail('대상 또는 작업을 확인하세요.');
      if(action==='grant'&&(!Number.isSafeInteger(amount)||amount===0))return fail('0이 아닌 정수를 입력하세요.');
      const result=await record('manage',user.name,{action,target,amount,request});
      if(!result.ok)return fail(result.error||'변경하지 못했습니다. 계정 목록을 확인하세요.');
      if(action==='ban'||action==='kick'){
        db.prepare('DELETE FROM sessions WHERE name=?').run(target);
        party.disconnect(target,action==='kick'?'관리자가 접속을 종료했습니다.':'관리자가 계정 이용을 정지했습니다.');
      }
      return send(result);
    }
    if(req.url==='/load'||req.url==='/save'){
      const write=req.url==='/save';
      if(write){
        const v=data.slot,p=v?.profile,s=v?.state;
        if(!Number.isSafeInteger(data.rev)||!p||!Array.isArray(p.owned)||![p.clears,p.cores,p.easyClears??0].every(n=>Number.isSafeInteger(n)&&n>=0)||s&&(![48,72,96].includes(s.cols)||s.rules?.coop||s.rules?.lab||s.status!=='playing'||s.land?.length!==s.cols*s.cols*2/3))return fail('저장 형식 오류');
      }
      if(remote)return send(await record(write?'save':'load',user.name,data));
      const row=db.prepare('SELECT * FROM slots WHERE name=?').get(user.name);
      const rev=row?.rev||0;
      if(!write)return send({rev,slot:row?JSON.parse(row.slot):null});
      if(data.rev!==rev)return send({rev:null});
      db.prepare('INSERT OR REPLACE INTO slots VALUES(?,?,?)').run(user.name,rev+1,JSON.stringify(data.slot));return send({rev:rev+1});
    }
    if(req.url==='/messages'){
      const lines=db.prepare('SELECT m.id,m.name,m.body,p.image,n.badge FROM messages m LEFT JOIN nickstyles n ON n.id=m.id LEFT JOIN lobby_photos p ON m.id=p.id WHERE m.id>? ORDER BY m.id DESC LIMIT 40').all(Number.isSafeInteger(data.after)?data.after:0).reverse();
      if(lines.length){
        const leaders=await titleLeaders();
        for(const line of lines)line.prefix=titlePrefix(line.name,leaders);
      }
      return send(lines);
    }
    if(req.url==='/send'){
      if(typeof data.body!=='string')return fail('메시지를 입력하세요.');
      const body=data.body.trim();
      const image=data.image;
      if(image!=null&&(typeof image!=='string'||image.length>96000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(image)))return fail('사진을 확인하세요.');
      if((!body&&!image)||body.length>120||/[\x00-\x1f]/.test(body))return fail('한 줄에 120자까지 입력하세요.');
      const last=db.prepare('SELECT sent FROM messages WHERE name=? ORDER BY id DESC LIMIT 1').get(user.name);
      if(last&&now-last.sent<1500)return fail('잠시 후 전송하세요.');
      const entry=db.prepare('INSERT INTO messages(name,body,sent) VALUES(?,?,?)').run(user.name,body,now);
      if(image)db.prepare('INSERT INTO lobby_photos VALUES(?,?)').run(entry.lastInsertRowid,image);
      if(['moon','sun','wave','aurora'].includes(data.badge))db.prepare('INSERT OR REPLACE INTO nickstyles VALUES(?,?)').run(entry.lastInsertRowid,data.badge);
      db.exec('DELETE FROM nickstyles WHERE id <= (SELECT max(id)-200 FROM messages)');
      db.exec('DELETE FROM lobby_photos WHERE id <= (SELECT max(id)-40 FROM messages)');
      db.exec('DELETE FROM messages WHERE id <= (SELECT max(id)-200 FROM messages)');
      return send({});
    }
    if(req.url==='/logout'){
      db.prepare('DELETE FROM sessions WHERE token=?').run(auth);lastVisit.delete(user.name);return send({});
    }
    if(req.url==='/start'){
      const id=token();
      if(remote)return send(await record('start',user.name,{id}));
      db.prepare('INSERT INTO runs VALUES(?,?,?,NULL)').run(id,user.name,now);
      return send({id});
    }
    if(req.url!=='/finish')return fail('요청 오류');
    const {id,wave,kills,won,seconds}=data;
    if(remote){
      if(typeof id!=='string'||![wave,kills,seconds].every(n=>Number.isSafeInteger(n)&&n>=0)||typeof won!=='boolean'||wave>seconds/3||kills>(wave+1)*1200||won&&seconds<12)return fail('기록 검증 실패');
      const result=await record('finish',user.name,{id,seconds,won,score:(won?5000:0)+wave*100+kills});
      return result.error?fail(result.error):send(result);
    }
    const run=db.prepare('SELECT * FROM runs WHERE id=? AND name=?').get(id,user.name);
    if(!run)return fail('작전 기록이 만료되었습니다.');
    if(run.score!==null)return send({score:run.score});
    const elapsed=(now-run.start)/1000;
    if(![wave,kills,seconds].every(n=>Number.isSafeInteger(n)&&n>=0)||typeof won!=='boolean'||seconds>elapsed*2+6||wave>Math.floor((seconds+1)/29)||kills>(wave+1)*240||won&&seconds<12)return fail('기록 검증 실패');
    const score=(won?5000:0)+wave*100+kills;
    db.exec('BEGIN IMMEDIATE');
    try{
      db.prepare('UPDATE runs SET score=? WHERE id=?').run(score,id);
      db.prepare('UPDATE players SET score=max(score,?) WHERE name=?').run(score,user.name);
      weekly(user.name,score);medal(user.name,won,seconds);db.exec('COMMIT');
    }catch(error){db.exec('ROLLBACK');throw error;}
    send({score});
  }catch{fail('요청을 처리하지 못했습니다.');}
});
const party=rooms(server,allowed,t=>db.prepare('SELECT name FROM sessions WHERE token=? AND expires>?').get(digest(t),Date.now()),(name,score,won,seconds)=>{
 if(remote)record('coop',name,{score,won,seconds}).catch(()=>console.warn('co-op score unavailable'));
 else db.prepare('INSERT INTO coop_scores(name,score) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET score=max(score,excluded.score)').run(name,score);
 if(!remote){weekly(name,score);medal(name,won,seconds);}
},async name=>titlePrefix(name,await titleLeaders()),guard,async name=>{
 const rights=remote&&await record('access',name);
 return rights?.admin===true&&!rights.blocked;
});
server.listen(Number(process.env.PORT||8787),'0.0.0.0');
