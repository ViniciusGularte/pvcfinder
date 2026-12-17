let firstRender=true
let tv,radioOn=false,tvOn=false,sitting=null,mode='title',yaw=0,pitch=0,target=null,elapsed=0,walkTime=0,toastTime=0,foot=0
const p=new V(0,0,180.32),keys=new Set(),collected=new Set()
let audio,vol,dialLamp,tvBuffer,staticSource
function tvSound(distance){
 const gain=tvOn&&distance<10?.36*(1-distance/10)**2:0
 if(gain&&!staticSource){
  staticSource=audio.createBufferSource();staticSource.buffer=tvBuffer;staticSource.loop=true
  staticSource.connect(vol);staticSource.start()
 }else if(!gain&&staticSource){
  staticSource.stop();staticSource.disconnect();staticSource=null
 }
 vol.gain.value=gain
}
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
function sound(){
 if(!audio&&window.AudioContext){
 audio=new AudioContext()
 loadSteps()
 prepareWhisper()
 for(const name of ['wood-open','wood-close','steel-open','steel-close'])loadDoorSound(name)
 const buf=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),a=buf.getChannelData(0)
 let f=0;for(let i=0;i<a.length;i++){f=.987*f+.013*(Math.random()*2-1);a[i]=f*2}
 tvBuffer=buf
 vol=audio.createGain();vol.gain.value=0;vol.connect(audio.destination)
 }
 if(audio)audio.resume().catch(()=>{})
}
const merlin=makeMerlin()
interiorInicial(0,180);buildVillage();factory();buildLookout();archives();dressRoads();lostPlayers();finish();initNight();bindVillage()
const chunks=scene.children.filter(o=>o.isInstancedMesh)
const groundFog=new T.SpriteMaterial({map:tex(128,64,c=>{c.scale(2,1);let g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#e1e8db');g.addColorStop(1,'#e1e8db00');c.fillStyle=g;c.fillRect(0,0,64,64)}),depthWrite:false,transparent:true,opacity:.049})
const wisps=Array.from({length:54},()=>{let o=new T.Sprite(groundFog);o.scale.set(14+rand()*21,1.6+rand()*4,1);scene.add(o);return {o,x:rand()*154-77,z:rand()*154-77,y:.31+rand()*2}})
function vault(x,z){return bunkers.find(b=>b.interior&&Math.abs(x-b.x)<4.38&&z<b.z&&z>b.z-8.84)}
function coord(x,z){return houses.find(h=>Math.abs(x-h.X)<h.W&&Math.abs(z-h.Z)<h.D)||vault(x,z)}
function area(){
 if(Math.abs(p.x-lookout.x)<4&&p.z>189&&p.z<214)return 'Fire Lookout'
 if(inPlant(p.x,p.z)||Math.hypot(p.x-268,p.z-201)<8)return "Meat Works"
 let h=coord(p.x,p.z)
 return h?h.name+(h.levels>1?' · '+(1+Math.floor((p.y+.01)/3.35))+ 'F':''):Math.abs(p.z-tz)<6?'Railway 09':Math.hypot(p.x-135,p.z-137)<34?'Farm':'Forest'
}
function floorAt(x,z,y){
 const level=lookoutFloor(x,z);if(level>0)return level
 let h=coord(x,z)
 if(!h||h.levels===1)return 0
 let r=stairs.find(r=>Math.abs(x-r.x)<1.57&&z>=r.z-3.2&&z<=r.z+3.2)
 if(r){
 let a=(r.z+3.2-z)/6.4*3.35
 return Math.abs(y-a)<Math.abs(y-a-3.35)?a:a+3.35
 }
 return Math.max(0,Math.min(2,Math.round(y/3.35)))*3.35
}
function possible(x,z,y){
 if(Math.abs(x)>345||Math.abs(z)>345)return false
 for(let b of grid.get(bucket(x,z))||[]){
 if(b.disabled||b.t<=y+.23||b.b>=y+1.81)continue
 let dx=Math.max(b.l-x,0,x-b.r),dz=Math.max(b.n-z,0,z-b.s)
 if(dx*dx+dz*dz<.305*.305)return false
 }
 return true
}
function step(x,z){
 let y=floorAt(x,z,p.y)
 if(Math.abs(y-p.y)>.29||!possible(x,z,y))return false
 p.set(x,y,z);return true
}
function say(t){$('toast').textContent=t;toastTime=elapsed+2.3}
function modeTo(m){
 mode=m;prev=null;keys.clear();villageMode(m)
 for(let k of ['title','emotes','note','inspect','map','hud','desktop','caught','keypad'])$(k).hidden=k!==m
 if(m!=='hud'&&document.pointerLockElement)document.exitPointerLock()
}
const canvas=$('game')
function lock(){
 if(!matchMedia('(pointer:coarse), (max-width:700px)').matches&&canvas.requestPointerLock&&!document.pointerLockElement){
 try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }}
let begun=false
let lockedAt=0
function play(){lockedAt=performance.now();begun=true;modeTo('hud');sound();unlockSound();unlockRadio();lock()}
$('start').onclick=startShift
function inspect(title,copy,src){
 $('artTitle').textContent=title;$('artCopy').textContent=copy
 $('art').hidden=!src;if(src)$('art').src=src
 modeTo('inspect')
}
const inspectedCodes=new Map()
function readNote(name,code){
 if(code.includes('_'))collected.add(code)
 else inspectedCodes.set(name,code)
 $('digits').textContent=code
 $('source').textContent=name+'  /  '+(code.includes('_')?'fragment':'code')
 modeTo('note')
}
function mapClues(){
 const tunnel=[0,1,2,3,4,5].map(i=>[...collected].find(s=>s[i]!=='_')?.[i]||'_').join('')
 return ['Tunnel　'+tunnel,...Array.from(inspectedCodes,([name,code])=>name+'　'+code)].join('\n')
}
function sit(x,z){
 sitting=p.clone();p.set(x,0,z);yaw=pitch=0
}
function chooseEmote(n){
 if(mode!=='emotes')return
 play();gesture(n)
}
function key(k){
 if(mode==='title'){if($('title').inert)return;if(k==='Enter')startShift();return}
 if(mode==='caught')return
 if(mode==='keypad'){pad(k.replace(/^(Digit|Numpad)/,''));return}
 if(mode==='desktop'){if(k==='Escape')closePC();return}
 if(mode==='emotes'){
  if(k==='KeyG'||k==='Escape')play()
  else if(/^(Digit|Numpad)[1-5]$/.test(k))chooseEmote(+k.at(-1))
  return
 }
 if(k==='KeyM'){if(mode==='map')play();else showMap();return}
 if(k==='Escape'){if(mode!=='hud')play();return}
 if(k==='KeyF'&&(mode==='note'||mode==='inspect')){play();return}
 if(mode!=='hud')return
 if(k==='KeyF'){
 if(sitting){p.copy(sitting);sitting=null}
 else if(target?.cat&&typeof sendLive==='function')sendLive({type:'pet'})
 else target?.act()
 }
 if(k==='KeyG'){
  if(sitting){say('Stand up to use emotes');return}
  shift.pose=0;modeTo('emotes')
 }
 if(k==='KeyE')beam.intensity=beam.intensity?0:124
}
addEventListener('keydown',e=>{if(mode==='title'&&e.target===$('nick')){if(e.code==='Enter')startShift();return}if(e.repeat)return;if(mode!=='desktop'){keys.add(e.code);if(e.code==='KeyF'||e.code==='KeyG'||e.code==='KeyE'||mode==='keypad')e.preventDefault()}key(e.code)})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{prev=null;keys.clear();resetStick()})
function turn(x,y){yaw-=x;pitch=Math.max(-1.48,Math.min(1.48,pitch-y))}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&mode==='hud'&&performance.now()-lockedAt>260&&Math.abs(e.movementX)+Math.abs(e.movementY)<320)turn(e.movementX*.0021,e.movementY*.0021)})
let prev=null
canvas.onpointerdown=e=>{
 if(typeof chatting!=='undefined'&&chatting)return
 if(mode!=='hud'||prev||e.pointerType==='mouse'&&target?.pc)return
 prev={id:e.pointerId,x:e.clientX,y:e.clientY}
 canvas.setPointerCapture(e.pointerId)
 if(e.pointerType==='mouse')lock()
}
canvas.onpointermove=e=>{
 if(!prev||prev.id!==e.pointerId||document.pointerLockElement||mode!=='hud')return
 const speed=e.pointerType==='touch'?2.6/Math.max(350,Math.min(innerWidth,innerHeight)):.005
 turn((e.clientX-prev.x)*speed,(e.clientY-prev.y)*speed)
 prev.x=e.clientX;prev.y=e.clientY
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(prev?.id===e.pointerId)prev=null}
for(let btn of document.querySelectorAll('[data-k]')){
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.k)}
 btn.onlostpointercapture=()=>keys.delete(btn.dataset.k)
}
let mapAdmin=false,markedPlace=-1
function landingPoint(x,z){
 for(let r=0;r<8;r+=.45)for(let t=0;t<TAU;t+=.4){
  const a=x+Math.cos(t)*r,b=z+Math.sin(t)*r
  if(possible(a,b,0))return [a,0,b]
 }
}
let dest=sites.map(([n,x,z],j)=>[n,x,z+(j===4?13:j===0?15:10),0])
dest.push(['Farm',135,147,0],['West tunnel',-299,tz,-pi/2],['East tunnel',299,tz,pi/2],['Bedroom PC',5.7,176.25,0])
bunkers.forEach(b=>dest.push([b.name,b.x,b.z+(b.tunnel?2.91:4.51),0]))
dest.push(['Meat Works',268,204,0],['Fire Lookout',-72,212,0])
dest.forEach(([name],i)=>{
 const button=document.createElement('button')
 button.textContent=String(i+1).padStart(2,'0')+'　 '+name
 button.onclick=()=>{
  if(mapAdmin){sendLive({type:'teleport',index:i});play();return}
  markedPlace=i
  drawMap()
 }
 $('places').appendChild(button)
})
function showMap(){
 modeTo('map')
 drawMap()
}
function drawMap(){
 Array.from($('places').children).forEach((button,i)=>{
  button.setAttribute('aria-pressed',String(i===markedPlace))
  button.title=mapAdmin?'Teleport':'Highlight on map'
 })
 const c=$('plot').getContext('2d');c.fillStyle='#d3c7a7';c.fillRect(0,0,800,800)
 c.save();c.translate(400,400)
 c.fillStyle='#646b50a0';for(let [x,z] of trees)c.fillRect(x,z,2,3)
 c.strokeStyle='#645e49';c.lineWidth=3;c.strokeRect(-346,-346,692,692)
 c.fillStyle='#786e55';c.fillRect(-289,tz-22,578,44)
 c.setLineDash([5,4]);c.strokeStyle='#241f18';c.beginPath();c.moveTo(-342,tz);c.lineTo(342,tz);c.stroke();c.setLineDash([])
 c.fillStyle='#ad935a';c.fillRect(112,116,46,42)
 for(let j=0;j<ways.length;j++){
 let line=new T.CatmullRomCurve3(ways[j].map(([x,z])=>new V(x,0,z)))
 c.beginPath();line.getPoints(120).forEach(({x,z})=>c.lineTo(x,z));c.strokeStyle='#7b5739';c.lineWidth=5;c.stroke()
 }
 c.font='bold 17px monospace';c.textAlign='center'
 c.fillStyle='#442d22';c.fillText('N  ↑',0,-361);c.fillText('RAILWAY',0,tz-33)
 function marker(i){
  let [,x,z]=dest[i]
  if(i<5)z=sites[i][2]
  if(i===5)z=137
  if(i===9)x-=14
  // Separate the bedroom PC from the lodge, which shares its location.
  if(i===8){
   c.strokeStyle='#442d22';c.lineWidth=2;c.beginPath();c.moveTo(x,z);x+=32;z-=32;c.lineTo(x,z);c.stroke()
  }
  const active=i===markedPlace
  c.save()
  if(active){c.shadowBlur=22;c.shadowColor='#ff9100';c.strokeStyle='#512908';c.lineWidth=4}
  c.fillStyle=active?'#ffba39':'#172b28'
  c.beginPath();c.arc(x,z,active?21:17,0,TAU);c.fill()
  if(active)c.stroke()
  c.fillStyle=active?'#271b0a':'#fff7dc'
  c.fillText(String(i+1).padStart(2,'0'),x,z+6)
  c.restore()
 }
 dest.forEach((_,i)=>{if(i!==markedPlace)marker(i)})
 if(markedPlace>=0)marker(markedPlace)
 c.translate(p.x,p.z);c.rotate(-yaw);c.fillStyle='#ce3d1a';c.beginPath();c.moveTo(0,-16);c.lineTo(10,11);c.lineTo(0,6);c.lineTo(-10,11);c.closePath();c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();c.restore()
 $('clues').textContent=mapClues()
}
let stepBuffer,stepVariant=0,sprinting=false
async function loadSteps(){
 try{
  const response=await fetch('footsteps.mp3')
  if(response.ok)stepBuffer=await audio.decodeAudioData(await response.arrayBuffer())
 }catch{ /* Movement remains available without audio. */ }
}
function playerStep(running){
 if(!stepBuffer||audio.state!=='running'||document.hidden)return
 // Three recordings per surface in 400 ms slots.
 const floor=vault(p.x,p.z)?3:coord(p.x,p.z)?1:inPlant(p.x,p.z)||Math.abs(p.z-tz)<4.4?2:0
 stepVariant=(stepVariant+1+Math.floor(Math.random()*2))%3
 const source=audio.createBufferSource(),gain=audio.createGain()
 source.buffer=stepBuffer
 source.playbackRate.value=(running?1.09:1)+Math.random()*.04
 gain.gain.value=running?.105:.073
 source.connect(gain).connect(audio.destination)
 source.start(0,(floor*3+stepVariant)*.4,.39)
}
function updateStride(distance,running){
 if(running!==sprinting){
  sprinting=running
  $('sprintKey').classList.toggle('active',running)
 }
 if(distance<.0001){foot=0;return}
 const stride=running?2.35:1.65
 if(!foot||foot+distance>=stride){
  playerStep(running)
  foot=0
 }
 foot+=distance
 walkTime+=distance*2.48
}
function move(dt){
 let distance=0
 let speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')||stickInput.run)?7.6:3.45
 let f=+keys.has('KeyW')-keys.has('KeyS'),s=+keys.has('KeyD')-keys.has('KeyA')
 f+=stickInput.y;s+=stickInput.x
 if((s||f)&&!sitting){
 const oldX=p.x,oldZ=p.z
 let n=Math.ceil(speed*dt/.088),d=speed*dt/Math.max(1,Math.hypot(s,f))/n
 for(let j=0;j<n;j++){step(p.x+(s*Math.cos(yaw)-f*Math.sin(yaw))*d,p.z);step(p.x,p.z-(f*Math.cos(yaw)+s*Math.sin(yaw))*d)}
 distance=Math.hypot(p.x-oldX,p.z-oldZ)
 if(typeof sendLive!=="function"&&speed>6&&distance>dt*4)hearOrwell("run",p.x,p.z,26)
 }
 updateStride(distance,speed>6&&distance>dt*4)
 camera.position.set(p.x,p.y+(sitting?1.16:1.64)+(distance?Math.sin(walkTime)*.034:0),p.z)
 camera.rotation.set(pitch,yaw,0,'YXZ')
 let dir=camera.getWorldDirection(new V()),best=.69;target=null
 for(let it of items){
 if(it.homeOnly&&(!coord(p.x,p.z)||((p.x>4)!==(it.x>4))))continue
 if(it.canRead&&!it.canRead())continue
 if(it.keyItem&&village[it.keyItem])continue
 if(it.door&&Math.abs(it.z-p.z)<1.55&&Math.abs(it.x-p.x)<1.12){target=it;best=1.01;continue}
 let delta=new V(it.x,it.y,it.z).sub(camera.position),dist=delta.length()
 if(dist>2.8||it.pc&&!inBedroom())continue
 let score=delta.normalize().dot(dir)-dist*.037
 if(it.cat){if(dist>2.25)continue;if(score>.75)score+=.21}
 if(it.card!==undefined&&score>.82)score+=.05
 if(it.card===10&&dist<1.6&&score>.48)score+=.25
 if(it.keyItem&&dist<1.8)score+=.42
 if(score>best){best=score;target=it}
 }
 const mobile=matchMedia('(pointer:coarse), (max-width:700px)').matches
 const action=sitting?'Stand up':target?(typeof target.label==='function'?target.label():target.label):''
 $('hint').textContent=action?(mobile?'': 'F  ·  ')+action:''
 $('use').classList.toggle('ready',!!action)
 $('use').textContent=sitting?'Stand':'Use'
 $('loc').textContent=area()+'   /   '+['N','NE','E','SE','S','SW','W','NW'][(Math.round(-yaw*4/pi)%8+8)%8]
}
let last=performance.now(),lastTV=0,inside=false
function frame(now){
 let dt=Math.min(.1,(now-last)*.001);last=now;elapsed+=dt
 if(mode==='hud')move(shift.pose||typeof chatting!=='undefined'&&chatting?0:dt)
 if(begun){if(typeof netFrame==="function")netFrame(dt);else hunt(dt)}
 updateFrames(dt);merlin.tick(dt)
 if(!begun){camera.position.set(-3+Math.sin(elapsed*.108)*.48,1.48,98);camera.lookAt(-.5,3.1,77);camera.fov=63;camera.updateProjectionMatrix()}
 else if(camera.fov!==72){camera.fov=72;camera.updateProjectionMatrix()}
 if(elapsed>toastTime)$('toast').textContent=''
 let q=camera.position,indoor=coord(q.x,q.z),under=Math.abs(q.z-tz)<4.4&&Math.abs(q.x)<290
 scene.fog.color.lerp(new T.Color(under?0x060a11:begun?0x0e1827:haze),.075)
 scene.background.copy(scene.fog.color)
 scene.fog.density+=((under?.052:indoor?.018:begun?.043:.033)-scene.fog.density)*.07
 sun.intensity+=((under?.075:indoor?.09:begun?.105:.49)-sun.intensity)*.09
 moonFill.intensity+=((!begun||indoor?.47:.132)-moonFill.intensity)*.09
 for(let lamp of points)lamp.visible=lamp.position.distanceTo(q)<38
 for(let o of chunks){let s=o.boundingSphere;o.visible=s.center.distanceToSquared(q)<(s.radius+96)**2}
 for(let f of wisps){let o=f.o;o.position.set(q.x+(((f.x+elapsed*.45-q.x+77)%154+154)%154)-77,f.y,q.z+(((f.z-q.z+77)%154+154)%154)-77);o.visible=!indoor&&!under&&o.position.distanceToSquared(q)>95}
 radioFrame()
 if(audio)tvSound(Math.hypot(q.x+1.22,q.z-176.572))
 if(now-lastTV>83){lastTV=now;let t=tv.material.map,c=t.image.getContext('2d');c.fillStyle='#171e1d';c.fillRect(0,0,192,144)
 if(tvOn){let a=c.createImageData(192,144);for(let k=0;k<a.data.length;k+=4){let v=rand()*207;a.data.set([v,v+10,v+3,255],k)}c.putImageData(a,0,0);c.fillStyle='#12211ddd';c.fillRect(32,55,128,27);c.fillStyle='#e1ecd9';c.font='14px monospace';c.fillText('NO SIGNAL',57,73)}
 t.needsUpdate=true}
 villageFrame(dt);updateNight();animatePose(dt);renderer.render(scene,camera)
 if(firstRender){
  firstRender=false
  requestAnimationFrame(revealVillage)
 }
 requestAnimationFrame(frame)
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)})
requestAnimationFrame(frame)
