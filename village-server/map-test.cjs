const assert=require('node:assert/strict')
const {once}=require('node:events')
const {randomBytes,createHash}=require('node:crypto')
const WebSocket=require('ws')
const key=randomBytes(32).toString('hex')
process.env.VILLAGE_ADMIN_HASH=createHash('sha256').update(key).digest('hex')
const {server,room,wss}=require('./server.cjs')
async function test(){
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 for(const admin of [null,'1','0'.repeat(64),key]){
  const s=new WebSocket('ws://127.0.0.1:'+server.address().port+'/live')
  const send=m=>s.send(JSON.stringify(m))
  await once(s,'open')
  send({type:'join',nick:'Player'+room.people.size,admin})
  const hello=JSON.parse((await once(s,'message'))[0])
  assert.equal(hello.admin,admin===key)
  const replies=[]
  const done=new Promise(resolve=>s.on('message',data=>{
   const m=JSON.parse(data)
   if(m.type==='teleported')replies.push(m)
   if(m.text==='done')resolve()
  }))
  for(let index=-1;index<=14;index++)send({type:'teleport',index,admin:true})
  send({type:'chat',text:'done'})
  await done
  assert.equal(replies.length,admin===key?14:0)
  if(admin!==key)assert.deepEqual(room.people.get(hello.id).pos.toArray(),hello.pos)
  s.close();await once(s,'close')
 }
 console.log('Map permissions and 14 destinations passed')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 for(const s of wss.clients)s.terminate()
 server.close()
})
