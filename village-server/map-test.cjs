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
 for(const [admin,nick,allowed] of [[null,'sr_dbage',false],['0'.repeat(64),'sr_dbage',false],[key,'Other',false],[key,'sr_dbage',true]]){
  const s=new WebSocket('ws://127.0.0.1:'+server.address().port+'/live')
  const send=m=>s.send(JSON.stringify(m))
  await once(s,'open')
  let bag
  s.on('message',data=>{
   const m=JSON.parse(data)
   if(m.type==='bag')bag=m
  })
  send({type:'join',nick,admin})
  const hello=JSON.parse((await once(s,'message'))[0])
  assert.equal(hello.admin,allowed)
  const replies=[]
  const done=new Promise(resolve=>s.on('message',data=>{
   const m=JSON.parse(data)
   if(m.type==='teleported')replies.push(m)
   if(m.text==='done')resolve()
  }))
  for(let index=-1;index<=14;index++)send({type:'teleport',index,admin:true})
  send({type:'chat',text:'done'})
  await done
  assert.equal(replies.length,allowed?14:0)
  if(allowed){
   assert.deepEqual([...bag.saved].sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i))
   assert.match(bag.code,/^PVC-/)
  }else{
   assert.equal(room.people.get(hello.id).saved.size,0)
   assert.equal(bag,undefined)
  }
  if(!allowed)assert.deepEqual(room.people.get(hello.id).pos.toArray(),hello.pos)
  s.close();await once(s,'close')
 }
 console.log('Map permissions and 14 destinations passed')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 for(const s of wss.clients)s.terminate()
 server.close()
})
