const assert=require('node:assert/strict')
const {WebSocket}=require('ws'),{once}=require('node:events')
const {server,wss,room}=require('./server.cjs')
const clients=[]
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fn){
 for(let i=0;i<260;i++){if(fn())return;await wait(25)}
 throw Error('Timed out: '+fn)
}
async function connect(n){
 const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/live')
 clients.push(ws);ws.msg=m=>ws.send(JSON.stringify(m));ws.inbox=[]
 ws.on('message',raw=>{const m=JSON.parse(raw);ws[m.type]=m;ws.inbox.push(m)})
 await once(ws,'open');ws.msg({type:'join',nick:'Test'+n});return ws
}
async function run(){
 server.listen(0,'127.0.0.1');await once(server,'listening')
 for(let i=0;i<10;i++)await connect(i)
 const [a,b,c,d,f]=clients
 await until(()=>clients.every(s=>s.world?.players.length===10))
 const extra=await connect(11);assert.equal((await once(extra,'close'))[0],1008)
 a.msg({type:'chat',text:'Hello <name>'})
 a.msg({type:'move',x:0,z:180.32,yaw:0,pitch:.28,pose:4,light:true})
 await until(()=>f.line?.text==='Hello <name>'&&f.world.players[0].pose===4)
 assert(f.world.players[0].light&&f.world.players[0].pitch===.28)
 const players=[...room.people.values()]
 const [u,v,w]=players
 assert.deepEqual(b.world.joints.length,a.hello.bones.length*10)
 u.pos.set(0,0,185.8);v.pos.set(0,0,186.8)
 a.msg({type:'door',i:0,open:true})
 await until(()=>b.world.doors[0][2]>.98)
 a.msg({type:'door',i:0,open:false});await wait(150)
 assert(c.world.doors[0][0])
 v.pos.set(-1,0,180.32);u.pos.set(.82,0,176.24)
 a.msg({type:'radio'});await until(()=>d.world.radio>0)
 await until(()=>f.world.doors[0][0]===0)
 assert(!clients.some(s=>s.inbox.some(m=>m.type==='whisper')))
 u.pos.set(-206,0,93.4);v.pos.copy(u.pos)
 a.msg({type:'card',i:1});b.msg({type:'card',i:1})
 await until(()=>a.bag?.cards.includes(1)&&b.bag?.cards.includes(1))
 await until(()=>a.whisper?.kind==='card'&&b.whisper?.kind==='card')
 assert(!c.inbox.some(m=>m.type==='whisper'&&m.kind==='card'))
 v.pos.set(5.71,0,175);b.msg({type:'deposit'});await until(()=>b.bag?.saved.includes(1))
 const e=room.enemy
 e.root.position.set(0,0,-184);e.root.rotation.y=Math.PI/2;e.search=null;e.signal=null;e.route=[];e.tree=null;e.returning=false;e.patrolling=true
 u.pos.set(14,0,-184);w.pos.set(18,0,-184)
 await until(()=>d.world.target===u.id)
 w.pos.set(-6,0,-184) // closer but behind Orwell
 await wait(140);assert.equal(d.world.target,u.id)
 await until(()=>d.world.state==='Run')
 w.pos.set(9,0,-184)
 await until(()=>d.world.target===w.id&&f.world.target===w.id)
 assert.equal(d.world.state,'Run')
 u.pos.copy(w.pos)
 await wait(120);assert.equal(d.world.target,w.id)
 u.pos.set(6,0,-184);w.pos.set(18,0,-184)
 await until(()=>d.world.target===u.id&&f.world.target===u.id)
 await until(()=>clients.slice(0,10).every(s=>s.world.grab?.id===u.id&&s.world.grab.t>1.5))
 assert(d.world.players[0].pos[1]>1.5&&!a.caught)
 await until(()=>d.world.grab?.scale<.1)
 await until(()=>a.caught&&a.bag.cards.length===0)
 assert(!c.caught&&b.bag.saved.includes(1))
 await until(()=>c.world.target===w.id)
 c.close();await until(()=>a.world.players.length===9&&a.world.target!==w.id)
 const common=a.inbox.filter(m=>m.type==='world'&&m.target===u.id).at(-1)
 const same=f.inbox.find(m=>m.type==='world'&&m.now===common.now)
 assert.deepEqual(common.joints,same.joints);assert.deepEqual(common.orwell,same.orwell)
 console.log('10 live sockets: chat, avatar, flashlight, door occupancy, radio, private cards, identical rig, single target, capture and disconnect passed')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{clients.forEach(c=>c.terminate());wss.close();server.close()})
