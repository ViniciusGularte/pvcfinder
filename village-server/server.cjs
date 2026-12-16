const {createHash}=require('node:crypto')
function isAdmin(token){
 return typeof token==='string'&&token.length===64&&
  createHash('sha256').update(token).digest('hex')===process.env.VILLAGE_ADMIN_HASH
}
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {WebSocketServer}=require('ws')
const room=require('./world-server.cjs')(),max=10
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mp3':'audio/mpeg','.txt':'text/plain'}
const server=http.createServer((req,res)=>{
 let file=req.url.split('?')[0].slice(1)||'index.html'
 if(file==='health'){res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({online:room.people.size,max}))}
 const type=mime[path.extname(file)],src=path.join(__dirname,'../village',file)
 if(!type||!/^[-\w.]+$/.test(file)||!fs.existsSync(src)){res.writeHead(404);return res.end()}
 const size=fs.statSync(src).size
 res.writeHead(200,{'Content-Type':type,'Content-Length':size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
 if(req.method==='HEAD')return res.end()
 fs.createReadStream(src).on('error',()=>res.destroy()).pipe(res)
})
const wss=new WebSocketServer({server,path:'/live',maxPayload:2048,perMessageDeflate:false})
let joinLog
if(process.env.STATE_DIRECTORY){
 joinLog=require('./joins.cjs')(process.env.STATE_DIRECTORY)
 server.on('close',()=>joinLog.close())
}
let count=0
function broadcast(obj){
 const data=JSON.stringify(obj)
 for(const s of wss.clients)if(s.user&&s.readyState===1&&s.bufferedAmount<96000)s.send(data)
}
wss.on('connection',(s,req)=>{
 if(req.headers.origin&&![process.env.VILLAGE_ORIGIN,'https://'+req.headers.host,'http://'+req.headers.host].includes(req.headers.origin))return s.close(1008,'Origin mismatch')
 s.alive=true;s.on('pong',()=>s.alive=true);s.on('error',()=>s.terminate())
 const timer=setTimeout(()=>{if(!s.user)s.close(1008,'Join timeout')},8000)
 let budget=60,last=Date.now(),chatAt=0
 s.on('message',buf=>{
  const now=Date.now()
  budget=Math.min(60,budget+(now-last)*.045);last=now
  if(--budget<0)return
  let m;try{m=JSON.parse(buf.toString())}catch{return}
  if(!m||typeof m.type!=='string')return
  if(!s.user){
   if(m.type!=='join'||typeof m.nick!=='string'||!/^\w{0,16}$/.test(m.nick))return s.close(1008,'Invalid nickname')
   if(room.people.size>=max)return s.close(1008,'Village full')
   const id=++count,name=m.nick||'Guest_'+id
   if([...room.people.values()].some(u=>u.name.toLowerCase()===name.toLowerCase()))return s.close(1008,'Nickname taken')
   s.user=room.join(id,name,data=>{if(s.readyState===1)s.send(JSON.stringify(data))},name.toLowerCase()==='sr_dbage'&&isAdmin(m.admin))
   try{joinLog?.record(name)}
   catch(err){console.error('Could not record Village join',err.code)}
   broadcast({type:'line',text:name+' joined'});return
  }
  if(m.type==='chat'){
   if(now-chatAt<650||typeof m.text!=='string')return
   const text=m.text.replace(/[\x00-\x1f\u202a-\u202e]/g,' ').trim().slice(0,160)
   if(text){chatAt=now;broadcast({type:'line',name:s.user.name,text})}
  }else room.action(s.user,m)
 })
 s.on('close',()=>{clearTimeout(timer);if(s.user){room.leave(s.user.id);broadcast({type:'line',text:s.user.name+' left'})}})
})
const ping=setInterval(()=>{for(const s of wss.clients){if(!s.alive)s.terminate();else{s.alive=false;s.ping()}}},15000)
let tick=0
const loop=setInterval(()=>{if(room.people.size){room.tick(1/30);if(++tick%2===0)broadcast(room.snapshot())}},1000/30)
server.on('close',()=>{clearInterval(loop);clearInterval(ping)})
if(require.main===module)server.listen(Number(process.env.PORT||3000),process.env.HOST||'0.0.0.0',()=>console.log('PVC Village listening on '+server.address().port))
module.exports={server,room,wss}
