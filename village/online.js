// Loaded only by the VPS entry point. Inventory is private to each connection.
let aimCat=null
const peers=new Map(),onlineParts=[]
let ws,myId,boneNames,latest,lastMove=0,chatting=false,joints,chatTimer,playerCount=0
station.online=false
const sendLive=m=>{if(ws?.readyState===1&&myId)ws.send(JSON.stringify(m))}
let whisperBuffer,lastWhisper=-Infinity
async function prepareWhisper(){
 try{
  const response=await fetch('whisper.mp3')
  if(response.ok)whisperBuffer=await audio.decodeAudioData(await response.arrayBuffer())
 }catch{ /* The visual game and regular sounds remain available. */ }
}
function playCardWhisper(){
 if(!whisperBuffer||document.hidden||audio.state!=='running')return
 const t=audio.currentTime
 if(t-lastWhisper<2.5)return
 lastWhisper=t
 const source=audio.createBufferSource(),gain=audio.createGain()
 source.buffer=whisperBuffer
 gain.gain.value=.12
 source.connect(gain).connect(audio.destination)
 source.start()
}
const doorSounds=new Map()
async function loadDoorSound(name){
 try{
  const res=await fetch(name+'.mp3')
  if(res.ok)doorSounds.set(name,await audio.decodeAudioData(await res.arrayBuffer()))
 }catch{ /* Door movement still works without audio. */ }
}
function playDoorSound(d){
 const steel=d.type==='bunker'
 const buffer=doorSounds.get((steel?'steel':'wood')+(d.open?'-open':'-close'))
 if(!buffer||document.hidden||audio.state!=='running')return
 const distance=Math.hypot(p.x-d.x,p.y,p.z-d.z)
 const range=steel?16:12
 if(distance>=range)return
 const source=audio.createBufferSource(),gain=audio.createGain()
 source.buffer=buffer
 gain.gain.value=.16*(1-distance/range)**2
 source.connect(gain).connect(audio.destination)
 source.start()
}
function joinVillage(nick){
 ws=new WebSocket(location.hostname==='pvcstorefinder.vercel.app'
   ? 'wss://api.theyasked.co/village/live'
   : (location.protocol==='https:'?'wss://':'ws://')+location.host+'/live')
 const admin=new URLSearchParams(location.hash.slice(1)).get('admin')
 ws.onopen=()=>ws.send(JSON.stringify({type:'join',nick,admin}))
 ws.onclose=ev=>{
  if(chatting)closeChat(false)
  document.exitPointerLock?.()
  $('chatPanel').hidden=true
  const panel=$('endSession');panel.hidden=false
  $('exitReason').textContent=ev.reason||'Connection lost'
  myId=null;keys.clear();mode='offline'
 }
 ws.onmessage=ev=>{
  const m=JSON.parse(ev.data)
  if(m.type==='whisper'){if(m.kind==='card')playCardWhisper();return}
  if(m.type==='hello'){if(audio){
    prepareWhisper()
    for(const name of ['wood-open','wood-close','steel-open','steel-close'])loadDoorSound(name)
   }
   mapAdmin=m.admin===true;myId=m.id;p.fromArray(m.pos);boneNames=m.bones;return}
  if(m.type==='line'){chatLine(m);return}
  if(m.type==='teleported'){
   p.fromArray(m.pos);yaw=m.angle;pitch=0;sitting=null;shift.pose=0
   beam.intensity=coord(p.x,p.z)?0:124;say(area());return
  }
  if(m.type==='correct'){p.fromArray(m.pos);return}
  if(m.type==='grab'){
   if(chatting)closeChat(false)
   shift.pose=0;sitting=null;beam.intensity=0;modeTo('caught')
   $('caught').firstElementChild.hidden=true
   tone(105,34,.48,.34);return
  }
  if(m.type==='caught'){
   $('caught').firstElementChild.hidden=false
   $('caught').style.backgroundColor='#130305'

   if(chatting)closeChat(false)
   shift.pose=0;modeTo('caught');sitting=null;loseCards()
   p.fromArray(m.pos);yaw=pitch=0;beam.intensity=0;target=null
   setTimeout(()=>{if(myId){play();say('Safe at the lodge')}},900);return
  }
  if(m.type==='bag'){
   const old=shift.carried.size,prior=shift.saved.size
   shift.carried=new Set(m.cards);shift.saved=new Set(m.saved)
   shift.code=m.code||"";village.master=m.master;village.manor=m.manor
   for(const r of shift.records)r.mesh.visible=!ownsCard(r.id)
   if(old<m.cards.length){tone(420,740,.085,.17);say('Card collected · Deposit at the lodge PC')}
   if(mode==='desktop')openPC(prior<m.saved.length)
   return
  }
  if(m.type!=='world')return
  const prev=latest;latest=m
  const distCat=a=>Math.hypot(a.pos[0]-1.55,a.pos[2]-178.55)
  aimCat=new V().fromArray(m.players.reduce((best,a)=>distCat(a)<distCat(best)?a:best).pos)
  if(playerCount!==m.players.length){playerCount=m.players.length;$('count').textContent=playerCount+'/10'}
  m.doors.forEach(([open,remaining,slide],i)=>{
   const d=village.doors[i],changed=d.open!==!!open
   Object.assign(d,{open:!!open,remaining,slide})
   if(prev&&changed)playDoorSound(d)
  })
  tvOn=m.tv;station.offset=m.now-Date.now();tune(m.radio)
  remoteSwitches.forEach((set,i)=>set(!!(m.lights&(1<<i))))
  if(prev&&m.pet!==prev.pet)items.find(it=>it.cat).act()
  if(prev&&enemy.root){
   if(m.feet!==prev.feet)orwellFoot(enemy.root.position,!!m.target)
   if(m.taps!==prev.taps)paneTap(enemy.root.position,false)
   if(m.roars!==prev.roars)village.roarIn=0
   if(prev.target&&!m.target)stopRoar()
  }
  for(const [id,r] of peers)if(!m.players.some(a=>a.id===id)){
   for(const obj of r.extra)onlineParts.splice(onlineParts.indexOf(obj),1)
   scene.remove(r.model,r.lamp,r.lamp.target,r.tag);r.lamp.dispose()
   r.tag.material.map.dispose();r.tag.material.dispose()
   for(const obj of r.parts){obj.geometry.dispose();onlineParts.splice(onlineParts.indexOf(obj),1)}
   r.parts[0].material.map.dispose();r.parts[0].material.dispose();peers.delete(id)
  }
  for(const a of m.players)if(a.id!==myId){
   if(!peers.has(a.id))createPeer(a)
   peers.get(a.id).goal=a
  }
 }
}
function createPeer(a){
 const r={parts:[],phase:0,base:new V().fromArray(a.pos),goal:a}
 buildAvatar(a.name.startsWith('Guest_')?'':a.name,r,null,true)
 onlineParts.push(...r.parts)
 const lamp=r.lamp=new T.SpotLight(0xffedc9,0,38,.43,.68,1.42)
 const tag=r.tag=new T.Sprite(new T.SpriteMaterial({map:tex(512,88,c=>{
  c.fillStyle='#0b1116aa';c.fillRect(0,0,512,88);c.font='bold 46px monospace';c.fillStyle='#ffe3b1';c.textAlign='center';c.fillText(a.name,256,60,480)
 }),transparent:true,depthWrite:false}))
 tag.scale.set(1.6,.275,1);scene.add(lamp,lamp.target,tag)
 const torch=new T.Mesh(pole,mat(0x252932));torch.rotation.x=pi/2;torch.scale.set(.09,.32,.09)
 const lens=new T.Mesh(cube,light);lens.position.z=.17;lens.scale.set(.08,.08,.025)
 r.right.add(torch);r.torch=torch;torch.position.set(0,-.51,0);torch.rotation.x=0
 torch.add(lens);lens.position.set(0,-.16,0);lens.rotation.x=pi/2
 onlineParts.push(torch,lens);r.extra=[torch,lens]
 peers.set(a.id,r)
}
const goalVector=new V(),goalQuat=new T.Quaternion()
function drawPeer(r,dt,k){
 const a=r.goal,q=r.model,base=r.base
 goalVector.fromArray(a.pos)
 const gap=base.distanceTo(goalVector)
 base.lerp(goalVector,gap>4?1:k);q.position.copy(base);q.rotation.set(0,a.yaw+pi,0)
 const d=base.distanceTo(p)
 q.scale.setScalar(1);q.visible=d<82;r.tag.visible=d<18;r.tag.position.copy(base);r.tag.position.y+=a.sit?1.72:2.12
 for(const o of [r.right,r.left,r.head,r.body,r.lleg,r.rleg])o.rotation.set(0,0,0)
 const wave=Math.sin(r.phase)*Math.min(.87,gap*1.7)
 r.phase+=Math.min(gap*k,dt*8)*2.4
 r.lleg.rotation.x=wave;r.rleg.rotation.x=-wave;r.right.rotation.x=wave;r.left.rotation.x=-wave;r.head.rotation.x=-a.pitch
 if(a.sit){q.position.y-=.18;r.lleg.rotation.x=r.rleg.rotation.x=-1.52}
 if(a.pose){r.pose=a.pose;r.time=a.time;poseAvatar(r)}
 r.torch.visible=r.extra[1].visible=a.light&&!a.pose
 if(r.torch.visible)r.right.rotation.x=-pi/2-a.pitch
 r.lamp.visible=true;r.lamp.intensity=a.light&&d<48?88:0
 r.lamp.position.copy(base);r.lamp.position.y+=a.sit?1.16:1.52
 r.lamp.target.position.set(-Math.sin(a.yaw)*Math.cos(a.pitch),Math.sin(a.pitch),-Math.cos(a.yaw)*Math.cos(a.pitch)).add(r.lamp.position)
}
function netFrame(dt){
 if(!myId)return
 if(mode!=='caught'&&performance.now()-lastMove>=45){
  lastMove=performance.now()
  sendLive({type:'move',x:p.x,z:p.z,yaw,pitch,light:beam.intensity>0,sit:!!sitting,pose:shift.pose,run:keys.has('ShiftLeft')||keys.has('ShiftRight')||stickInput.run})
 }
 const m=latest,e=enemy,k=1-Math.exp(-dt*21)
 if(!m)return
 for(const r of peers.values())drawPeer(r,dt,k)
 if(!e.root)return
 if(!joints){joints=boneNames.map(n=>e.root.getObjectByName(n));e.root.position.fromArray(m.orwell)}
 e.root.visible=true;e.state=m.state;e.patrolling=!m.target
 goalVector.fromArray(m.orwell);e.root.position.lerp(goalVector,e.root.position.distanceTo(goalVector)>6?1:k)
 e.root.quaternion.slerp(goalQuat.setFromAxisAngle(T.Object3D.DEFAULT_UP,m.orwell[3]),k)
 joints.forEach((b,i)=>{
  if(!b)return
  b.position.lerp(goalVector.fromArray(m.joints,10*i),k)
  b.quaternion.slerp(goalQuat.fromArray(m.joints,10*i+3).normalize(),k)
  b.scale.lerp(goalVector.fromArray(m.joints,10*i+7),k)
 })
 captureFrame(m,k)
 $('danger').textContent=coord(p.x,p.z)?'SAFE INSIDE':m.target===myId?'ORWELL IS AFTER YOU':''
}
function chatLine(m){
 const row=document.createElement('div'),log=$('chatLog')
 row.textContent=(m.name?m.name+'  ·  ':'')+m.text
 log.prepend(row)
 while(log.childElementCount>6)log.lastElementChild.remove()
 log.classList.add('recent')
 log.scrollTop=0
 clearTimeout(chatTimer);chatTimer=setTimeout(()=>log.classList.remove('recent'),7000)
}
function openChat(){
 if(mode!=='hud'||!myId)return
 chatting=true;keys.clear();resetStick();document.exitPointerLock?.()
 $('chatPanel').hidden=false;$('chatLog').classList.add('reading');$('chatText').focus()
 $('chatLog').scrollTop=0
}
function closeChat(relock=true){
 chatting=false;$('chatPanel').hidden=true;$('chatText').blur();$('chatLog').classList.remove('reading')
 if(relock)lock()
}
$('chatPanel').onsubmit=ev=>{
 ev.preventDefault()
 const box=$('chatText')
 if(box.value.trim())sendLive({type:'chat',text:box.value.trim()})
 box.value='';closeChat()
}
addEventListener('keydown',ev=>{
 if(chatting){ev.stopImmediatePropagation();if(ev.key==='Escape')closeChat();return}
 if(ev.code==='KeyT'&&mode==='hud'){ev.preventDefault();openChat()}
},true)

// The server sends the victim, mouth position and phase with the skeleton.
let maw,grabEye
function captureFrame(m,k){
 const g=m.grab
 if(!g){if(maw)maw.visible=false;grabEye=null;return}
 if(!maw){
  maw=new T.Mesh(new T.SphereGeometry(1,18,12),new T.MeshBasicMaterial({color:0x190309}))
  enemy.root.getObjectByName('Head').add(maw)
  maw.position.set(0,.145,.35)
  onlineParts.push(maw)
  for(const side of [-1,1])for(let j=-3;j<=3;j++){
   const tooth=new T.Mesh(new T.ConeGeometry(.113,.33+.12*Math.cos(j*4),5),new T.MeshBasicMaterial({color:0xe2c49b}))
   tooth.position.set(j*.23,side*(.72-j*j*.026),.64)
   tooth.rotation.z=side>0?pi:0
   maw.add(tooth);onlineParts.push(tooth)
  }
 }
 maw.visible=g.open>.03
 maw.scale.set(.32,.285*g.open,.125)
 const r=peers.get(g.id)
 if(r){
  const s=g.scale,w=Math.sin(21*g.t)
  r.model.rotation.set(0,m.orwell[3]+pi,.09*w*s)
  r.model.scale.setScalar(s);r.tag.visible=false
  r.model.visible=r.model.visible&&s>.025
  r.left.rotation.z=1.8+.53*w;r.right.rotation.z=-2+.48*w
  r.lleg.rotation.x=.66*w;r.rleg.rotation.x=-.66*w;r.head.rotation.x=-.38
 }else if(g.id===myId){
  const mouth=new V().fromArray(g.mouth),eye=new V().fromArray(m.players.find(a=>a.id===myId).pos)
  eye.y+=1.57*g.scale
  eye.add(new V(0,0,.24*(1-g.scale)).applyQuaternion(enemy.root.quaternion))
  if(!grabEye)grabEye=eye.clone()
  camera.position.copy(grabEye.lerp(eye,k));camera.lookAt(mouth)
  camera.rotateZ(.055*Math.sin(17*g.t))
  $('caught').style.backgroundColor='rgba(8,0,0,'+Math.min(1,(1-g.scale)**3)+')'
 }
}
