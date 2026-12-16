const inBedroom=()=>p.x>4&&p.x<10&&p.z>173&&p.z<181.42
canvasClick()
function canvasClick(){
 $('game').addEventListener('click',e=>{if(e.pointerType!=='touch'&&mode==='hud'&&target?.pc&&inBedroom())openPC()})
}
const enemy={root:null,meshes:[],state:'Hidden',time:0,wait:4,route:[],next:0,speed:8.2,seen:0}
function ghostParts(){return enemy.root?.visible?enemy.meshes:[]}
function initNight(){
 // Local GLB, including its original animation tracks
 const bytes=Uint8Array.from(atob(orwellData),c=>c.charCodeAt(0))
 new OrwellLoader().parse(bytes.buffer,'',g=>{
  const root=enemy.root=g.scene
  enemy.spine=root.getObjectByName("Torso");enemy.face=root.getObjectByName("Head")
  root.visible=false;root.name='Orwell';scene.add(root)
  enemy.mixer=new T.AnimationMixer(root)
  enemy.actions=Object.fromEntries(g.animations.map(c=>[c.name,enemy.mixer.clipAction(c)]))
  for(let n of ['Detect','Reach']){let a=enemy.actions[n];a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true}
  root.traverse(o=>{
   if(!o.isMesh)return
   enemy.meshes.push(o)
   let parent=o
   while(parent&&parent.name!=='Head')parent=parent.parent
   o.material=o.material.clone()
   if(parent){o.material.emissive.setHex(o.material.map?0x421806:0x100500);o.material.emissiveMap=o.material.map||null}
   if(!renderer.isWebGLRenderer){
    if(o.material.map){const img=o.material.map.image,a=document.createElement('canvas');a.width=img.width;a.height=img.height;a.getContext('2d').drawImage(img,0,0);o.material.map.image=a}
    else o.material.rgb=parent?[195,100,36]:[14,17,25]
   }
  })
  const aura=new T.PointLight(0xff6528,2.6,3.8);aura.position.set(0,3,1.2);root.add(aura)
 },e=>{console.error(e);$('danger').textContent='ORWELL COULD NOT LOAD'})
 // Porch lights
 for(let h of houses){
 let l=new T.PointLight(0xff9947,15,9,1.64)
 l.position.set(h.X+1.38,2.14,h.Z+h.D+.63);points.push(l);scene.add(l)
 }
}
function change(n){
 if(n===enemy.state)return
 if(n==='Detect')village.roarIn=0
 let old=enemy.actions[enemy.state]
 old?.fadeOut(.12)
 let a=enemy.actions[n].reset();if(old)a.fadeIn(.12);a.play()
 enemy.state=n;enemy.time=0
}
function validEnemy(x,z){
 if(vault(x,z)||houses.some(h=>Math.abs(x-h.X)<h.W+1.05&&Math.abs(z-h.Z)<h.D+1.05))return false
 return possible(x,z,lookoutFloor(x,z))
}
function clearWay(x,z,a,b){
 let steps=Math.ceil(Math.hypot(a-x,b-z)/.115)
 for(let j=1;j<=steps;j++)if(!validEnemy(x+(a-x)*j/steps,z+(b-z)*j/steps))return false
 return true
}
// Short-range grid path around trees, houses and fences
function trail(x,z,a,b,stride=.88){
 if(clearWay(x,z,a,b))return [[a,b]]
 const N=119,mid=59*N+59,q=[mid],prev=new Int32Array(N*N).fill(-1)
 prev[mid]=mid
 let best=mid,score=Infinity
 for(let j=0;j<q.length&&j<7500;j++){
  let id=q[j],u=id%N,v=Math.floor(id/N),X=x+(u-59)*stride,Z=z+(v-59)*stride
  let d=(X-a)**2+(Z-b)**2
  if(d<score){best=id;score=d;if(d<1)break}
  if(u<1||v<1||u>N-2||v>N-2)continue
  for(let off of [-1,1,-N,N,-N-1,-N+1,N-1,N+1]){
   let k=id+off
   if(prev[k]!==-1)continue
   let nx=x+(k%N-59)*stride,nz=z+(Math.floor(k/N)-59)*stride
   if(!validEnemy(nx,nz)){prev[k]=-2;continue}
   if(!validEnemy((X+nx)/2,(Z+nz)/2)||!validEnemy(.75*X+.25*nx,.75*Z+.25*nz)||!validEnemy(.25*X+.75*nx,.25*Z+.75*nz))continue
   q.push(k);prev[k]=id
  }
 }
 const r=[]
 while(best!==mid){r.push([x+(best%N-59)*stride,z+(Math.floor(best/N)-59)*stride]);best=prev[best]}
 while(r.length>1&&clearWay(x,z,...r[r.length-2]))r.pop()
 return r.reverse()
}
// Build one continuous circuit along the same splines used by the road meshes.
// Lodge -> Pines -> Quarry -> Manor -> Marsh -> farm -> Lodge, then the central road.
function patrolCircuit(){
 const path=[]
 function leg(i,start,end){
  let line=lanes[i]
  function nearest(point){
   if(!point)return 0
   const cost=([x,z])=>(x-point[0])**2+(z-point[1])**2
   return line.indexOf(line.reduce((a,b)=>cost(a)<cost(b)?a:b))
  }
  let a=nearest(start),b=end?nearest(end):line.length-1
  for(let k=a;;k+=Math.sign(b-a)){
   let v=line[k]
   if(validEnemy(...v)&&(!path.length||Math.hypot(v[0]-path.at(-1)[0],v[1]-path.at(-1)[1])>2.9))path.push(v)
   if(k===b)break
  }
 }
 const west=[-206,119],east=[223,132],quarry=[-140,-53],manor=[92,-38]
 leg(0);leg(0,lanes[0].at(-1),west);leg(5);leg(3,quarry);leg(3,lanes[3].at(-1),lanes[3][0])
 leg(4);leg(4,lanes[4].at(-1),manor);leg(6,manor,east);leg(7);leg(7,lanes[7].at(-1),lanes[7][0]);leg(1,east);leg(1,lanes[1].at(-1),lanes[1][0])
 leg(2);leg(2,lanes[2].at(-1),lanes[2][0]);leg(0,[0,208],[0,187])
 return path
}
function resumePatrol(){
 enemy.chaseRun=0;enemy.gallop=0;enemy.gaitPhase=0
 stopRoar()
 const e=enemy,q=e.root.position
 // Keep the original patrol cursor. Retrace the actual pursuit to the road.
 const back=e.tracks?.reverse()||[]
 e.tracks=[]
 if(!back.length){
 e.index=0
 let best=Infinity
 e.loop.forEach(([x,z],i)=>{let d=(x-q.x)**2+(z-q.z)**2;if(d<best){best=d;e.index=i}})
 }
 e.route=back;e.returning=back.length>0;e.next=0;e.patrolling=true;e.lost=0
 change('Run');e.actions.Run.timeScale=.49
}
function advanceRoute(left){
 let e=enemy,q=e.root.position
 while(left>.0001&&e.route.length){
  let [x,z]=e.route[0],dx=x-q.x,dz=z-q.z,len=Math.hypot(dx,dz)
  if(len<.01){e.route.shift();continue}
  let step=Math.min(left,len,.13),nx=q.x+dx*step/len,nz=q.z+dz*step/len
  const ny=lookoutFloor(nx,nz)
   if(Math.abs(ny-q.y)>.29||!validEnemy(nx,nz)){e.next=0;e.route=[];break}
  if((!e.patrolling||e.search)&&e.tracks){
    let last=e.tracks.at(-1)
    if(!last||Math.hypot(q.x-last[0],q.z-last[1])>.095)e.tracks.push([q.x,q.z])
   }
   e.root.rotation.y=Math.atan2(dx,dz);q.set(nx,ny,nz);left-=step
   e.stride=(e.stride||0)+step
   const spacing=e.patrolling?1.79:2.06-.31*(e.gallop||0)
   if(e.stride>=spacing){e.stride-=spacing;orwellFoot(q,!e.patrolling)}
 }
}
function canSeePlayer(){
 const q=enemy.root.position,dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz),a=enemy.root.rotation.y+(enemy.tree?.gaze||0)
 // Light on the torso can alert Orwell even outside his field of view.
 // Compare the camera's full 3D aim with the direction to his torso.
 if(d>(beam.intensity?beam.distance:23))return false
 const up=q.y+1.65-p.y-(sitting?1.16:1.64)
 const aim=(dx*Math.sin(yaw)+dz*Math.cos(yaw))*Math.cos(pitch)+up*Math.sin(pitch)
 const lit=beam.intensity>0&&aim>=Math.hypot(d,up)*Math.cos(beam.angle*.78)
 const facing=Math.sin(a)*dx+Math.cos(a)*dz
 if(!lit&&d>3&&(d>(beam.intensity?52:23)||facing<d*(beam.intensity?.07:.43)))return false
 const n=Math.ceil(d/.23)
 for(let j=1;j<n;j++)if(!possible(q.x+dx*j/n,q.z+dz*j/n,q.y+(p.y-q.y)*j/n))return false
 return true
}
function caught(){
 resumePatrol();modeTo('caught');loseCards();sitting=null;tvOn=false
 p.set(0,0,180.32);yaw=pitch=0;beam.intensity=0;target=null
 $('hint').textContent='';$('toast').textContent=''
 setTimeout(()=>{modeTo('hud');move(0);say('Safe at the lodge  ·  Click to look around')},2400)
}
function orwellStep(dt){
 const e=enemy
 if(!e.root)return
 const q=e.root.position
 if(!e.loop){
  e.loop=patrolCircuit();q.set(0,0,208);e.root.visible=true;resumePatrol()
 }
 const safe=coord(p.x,p.z),dist=()=>q.distanceTo(p)
 e.time+=dt;e.next-=dt
 if(!safe&&canSeePlayer()){
  e.last=[p.x,p.z];e.lost=0
  if(e.patrolling){
   if(!e.search)e.tracks=e.returning?e.route.slice().reverse():[]
   e.search=null;e.signal=null
   e.tracks.push([q.x,q.z]);e.returning=false;e.patrolling=false;e.actions.Run.timeScale=1;e.route=[];e.next=0;change('Detect')}
 }else if(!e.patrolling){
  e.lost+=dt
  if(safe||e.lost>4)resumePatrol()
 }
 if(e.patrolling){
  if(investigate(dt)){ $("danger").textContent=safe?"SAFE INSIDE":"";e.mixer.update(dt);return }
  if(e.returning&&e.route.length){
   advanceRoute(dt*3.75)
   $('danger').textContent=safe?'SAFE INSIDE':''
   e.mixer.update(dt);return
  }
  e.returning=false
  let v=e.loop[e.index]
  if(Math.hypot(q.x-v[0],q.z-v[1])<.48){
   e.index=(e.index+1)%e.loop.length;e.route=[];e.next=0;v=e.loop[e.index]
  }
  if(!e.route.length&&e.next<=0){
   e.route=trail(q.x,q.z,...v);e.next=.3
   if(!e.route.length)e.index=(e.index+1)%e.loop.length
  }
  advanceRoute(dt*3.75)
  $('danger').textContent=safe?'SAFE INSIDE':''
 }else{
  if(e.state==='Detect'){
   e.root.rotation.y=Math.atan2(e.last[0]-q.x,e.last[1]-q.z)
   if(e.time>1.15)change('Run')
  }
  if(e.state==='Run'){
   if(e.lost===0&&dist()<4)e.route=[e.last];else if(e.next<=0){e.route=trail(q.x,q.z,...e.last);e.next=.27}
   const startX=q.x,startZ=q.z
   advanceRoute(dt*(e.speed+.6*(e.gallop||0)))
   const travel=Math.hypot(q.x-startX,q.z-startZ)
   e.chaseRun=e.lost===0&&travel>dt*3?(e.chaseRun||0)+dt:0
   e.gaitPhase=((e.gaitPhase||0)+travel/3.5)%1
   if(dist()<1.54&&canSeePlayer())change('Reach')
  }
  if(e.state==='Reach'){
   if(e.time<=.36){e.route=[e.last];advanceRoute(Math.max(0,Math.min(e.speed*dt,dist()-.7)))}
   else if(dist()<2.16&&canSeePlayer()){caught();return}
   else if(e.time>.74)change('Run')
  }
  $('danger').textContent=e.state==='Detect'?'ORWELL SAW YOU':e.state==='Reach'?'TOO CLOSE':'RUN TO A HOUSE'
 }
 e.mixer.update(dt)
}
// Short, reusable mono samples. Heel impact, sole scrape, loose grit and
// a short metallic reflection on the railway. No continuously running source.
const footBank=new Map()
function footSample(rate,rail,variant){
 const id=rate+':'+rail+':'+variant
 if(footBank.has(id))return footBank.get(id)
 let seed=979+variant*137,lo=0,mid=0,prev=0
 const wave=new Float32Array(Math.ceil(rate*(rail?.53:.37)))
 for(let i=0;i<wave.length;i++){
  const t=i/rate,noise=(seed=Math.imul(1664525,seed)+1013904223|0)/2147483648
  lo+=Math.min(1,930/rate)*(noise-lo);mid+=Math.min(1,10400/rate)*(noise-mid)
  const heel=Math.sin(TAU*((47+variant*2)*t+1.7*(1-Math.exp(-38*t))))*.53*Math.exp(-17*t)
  const toe=Math.max(0,t-.067-variant*.004)
  const grit=(mid-prev*.69)*(.51*Math.exp(-58*t)+.3*Math.exp(-26*toe)*Math.min(1,toe*180))
  const ring=rail?(.12*Math.sin(2940*t)+.075*Math.sin(5190*t))*Math.exp(-10*t):0
  wave[i]=Math.tanh(heel+2.35*lo*Math.exp(-13*t)+grit+ring)*Math.min(1,t*580)*Math.min(1,(wave.length-i)/420)
  prev=mid
 }
 footBank.set(id,wave);return wave
}
function orwellFoot(q,running){
 if(!audio||audio.state!=='running'||document.hidden)return
 const ear=camera.position,d=ear.distanceTo(q),reach=running?43:32
 if(d>=reach)return
 const rail=Math.abs(q.z-tz)<4.2,indoors=!!coord(ear.x,ear.z)
 const wave=footSample(audio.sampleRate,rail,Math.floor(Math.random()*4))
 const buffer=audio.createBuffer(1,wave.length,audio.sampleRate)
 buffer.getChannelData(0).set(wave)
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
 src.buffer=buffer;src.playbackRate.value=(running?1.04:.93)+Math.random()*.075
 filter.type='lowpass';filter.frequency.value=indoors?510:600+6800*(1-d/reach)**2
 gain.gain.value=(running?.94:.7)*(indoors?.32:1)*(1-d/reach)**1.4/(1+d*.069)
 src.connect(filter).connect(gain)
 if(audio.createStereoPanner){
  const pan=audio.createStereoPanner(),right=new V(1,0,0).applyQuaternion(camera.quaternion)
  pan.pan.value=right.dot(q.clone().sub(ear).normalize())*.91
  gain.connect(pan).connect(audio.destination)
 }else gain.connect(audio.destination)
 src.start()
}
function updateNight(){
 if(mode==='caught'&&enemy.root&&typeof netFrame==='undefined'){
  const q=enemy.root.position
  camera.lookAt(q.x,q.y+1.65,q.z)
 }
}

// Card noise records a fixed destination, never the player's live position.
function cardSignal(id){
 const r=shift.records.find(o=>o.id===id)
 if(!r)return
 const h=houses.find(o=>Math.abs(o.X-r.x)<o.W&&Math.abs(o.Z-r.z)<o.D)
 const b=vault(r.x,r.z)
 let goal=h?[h.X,h.Z+h.D+2]:b?[b.x,b.z+2]:[r.x,r.z+1.35]
 if(id===5)goal=[67.5,tz]
 if(id===9)goal=[r.x,tz+1.6]
 enemy.signal={id,goal}
}
function investigate(dt){
 const e=enemy,q=e.root.position
 if(e.signal){
  const {id,goal,kind}=e.signal,via=[]
  if(!e.search){
   e.tracks=e.returning?e.route.slice().reverse():[]
   e.tracks.push([q.x,q.z])
  }
  if(q.y>0&&id!==10){if(q.z<196.5)via.push([-72,196]);via.push([-72,210])}
  const inside=Math.abs(q.z-tz)<4&&Math.abs(q.x)<291,rail=id===5||id===9||Math.abs(goal[1]-tz)<4
  if(inside!==rail){
   const x=(inside?goal[0]+q.x:q.x+goal[0])<0?-295:295
   via.push(...(inside?[[x,tz],[x,-155]]:[[x,-155],[x,tz]]))
  }
  if(id===7&&q.z>12)via.push([0,12])
  if(id===10&&q.y===0)via.push([-72,210],[-72,204])
  if(id===11&&!inPlant(q.x,q.z))via.push([268,201])
  e.search={id,kind,goals:[...via,goal],scan:0,ttl:230,stall:0}
  e.signal=null;e.returning=false;e.route=[];change('Run');e.actions.Run.timeScale=.8
 }
 const s=e.search
 if(!s)return false
 s.ttl-=dt
 if(s.ttl<=0||s.scan>=6||s.stall>3){
  e.search=null;resumePatrol();return true
 }
 const dest=s.goals[0]
 if(!dest){
  if(!s.scan){s.angle=e.root.rotation.y;if(e.actions.Idle)change('Idle');else e.actions.Run.timeScale=0}
  s.scan+=dt;e.root.rotation.y=s.kind==="watch"?pi+Math.sin(s.scan*1.7)*.13:s.angle+Math.sin(s.scan*1.6)*2.4
  return true
 }
 const d=Math.hypot(q.x-dest[0],q.z-dest[1])
 if(d<(s.kind==="watch"?.19:.92)){s.goals.shift();e.route=[];return true}
 if(!e.route.length){
  const scale=Math.min(1,34/d)
  e.route=trail(q.x,q.z,q.x+(dest[0]-q.x)*scale,q.z+(dest[1]-q.z)*scale,s.stride||.88)
 }
 const x=q.x,z=q.z
 advanceRoute(6.1*dt)
 s.stall=Math.hypot(x-q.x,z-q.z)<.001?s.stall+dt:0
 if(s.stall>.15&&e.tracks.length>3&&(s.retries||0)<10){
  s.retries=(s.retries||0)+1;e.route=e.tracks.slice(-12).reverse();s.stride=.62+.053*s.retries;s.stall=0
 }
 return true
}

// Sound is a snapshot. Seeing a player overrides clues and incidental noises.
function hearOrwell(kind,x,z,radius){
 const e=enemy
 if(!begun||!e.root||!e.patrolling||!e.loop)return
 const q=e.root.position
 if(Math.hypot(x-q.x,z-q.z)>radius)return
 if((e.signal?.id??-1)>=0||(e.search?.id??-1)>=0)return
 const h=coord(x,z)
 if(kind==='run'&&(e.hearDelay>0||h||e.signal?.kind==='door'||e.search?.kind==='door'))return
 const goal=kind==='door'?[x,z+2.14]:[x,z]
 e.signal={id:-1,kind,goal}
 e.hearDelay=2.6
 return true
}
function windowVisit(h){
 const e=enemy,q=e.root.position
 if(!h?.W||!e.patrolling||e.search||e.signal||e.returning||p.y>1||e.windowDelay>0)return
 const z=h.Z+h.D+1.54
 if(Math.hypot(q.x-h.X,q.z-z)>36)return
 const side=h===houses[0]?-1:p.x<h.X?-1:1
 for(let s of [side,-side]){
  const x=h.X+s*(1+.75*(h.W-1)-(h===houses[0]?1.18:.36))
  if(!validEnemy(x,z))continue
  e.signal={id:-2,kind:'watch',goal:[x,z]}
  e.windowDelay=75+Math.random()*65
  return
 }
}
function watchdog(dt){
 const e=enemy,q=e.root.position
 if(!e.loop||e.state!=='Run'||e.search?.scan||mode==='caught'){
  e.anchor=null;e.stuck=0;return
 }
 if(!e.anchor||q.distanceTo(e.anchor)>1.35){
  e.anchor=q.clone();e.stuck=0;return
 }
 e.stuck+=dt
 if(e.stuck<7||e.recoveryDelay>0)return
 // Choose a free roadside point well outside the camera and capture radius.
 let best=Infinity,spot
 for(let i=0;i<e.loop.length;i++){
  const [x,z]=e.loop[i],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),delta=Math.hypot(x-q.x,z-q.z)
  if(d<35||delta<5||delta>=best||!validEnemy(x,z))continue
  if(d<105&&(-dx*Math.sin(yaw)-dz*Math.cos(yaw))>-.1*d)continue
  best=delta;spot=i
 }
 if(spot===undefined)return
 const [x,z]=e.loop[spot]
 q.set(x,0,z);e.tracks=[];e.route=[];e.search=null;e.signal=null
 resumePatrol();e.index=(spot+1)%e.loop.length
 e.anchor=null;e.stuck=0;e.recoveryDelay=30
}
// Layer procedural poses after the GLB mixer, then undo them before its next tick.
function poseJoint(name,x=0,y=0,z=0){
 const e=enemy,b=e.root.getObjectByName(name)||(name==='Torso'?e.spine:name==='Head'?e.face:null)
 if(!b)return
 e.offsets.push([b,b.quaternion.clone(),b.position.clone()])
 b.rotateX(x);b.rotateY(y);b.rotateZ(z)
 return b
}
function lowPose(d){
 const hip=poseJoint('Hips')
 if(hip)hip.position.y-=.42*d
 for(const s of ['L','R']){
  poseJoint('Thigh'+s,-.74*d)
  poseJoint('Shin'+s,1.48*d)
  poseJoint('Foot'+s,-.74*d)
 }
}
const easeNight=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
function chooseTrunk(force){
 const e=enemy,q=e.root.position
 let best=Infinity,pick
 for(const [x,z,h,w] of trees){
  const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz)
  if(h<16||w<.63||d<5||d>15||d>=best||e.previousTree===x)continue
  const u=dx/d,v=dz/d,r=.88+.27*w
  const foot=new V(x-u*r,0,z-v*r)
  if(!clearWay(q.x,q.z,foot.x,foot.z))continue
  const side=new V(v,0,-u)
  const cover=foot.clone().addScaledVector(side,1.03).add(new V(.57*u,0,.57*v))
  if(!clearWay(foot.x,foot.z,cover.x,cover.z))continue
  const landing=q.clone().lerp(foot,Math.max(0,1-4.5/(d-r)))
  best=d;pick={start:q.clone(),foot,cover,landing,angle:Math.atan2(dx,dz),time:0,
   rise:Math.min(5.6,h*.27),duration:(d-r)/2.7,climb:force??(e.lastClimbed===false||Math.random()<.63),x}
 }
 if(!pick)return false
 e.tree=pick;e.previousTree=pick.x;e.lastClimbed=pick.climb
 e.route=[];e.anchor=null;e.next=0
 change(e.actions.Walk?'Walk':'Run')
 return true
}
function finishTree(){
 const e=enemy
 e.tree=null;e.treeDelay=32+Math.random()*34;e.anchor=null;e.route=[];e.next=0
 change('Run');e.actions.Run.timeScale=.49
}
function forestStep(dt){
 const e=enemy,a=e.tree,q=e.root.position
 const safe=coord(p.x,p.z),seen=!safe&&canSeePlayer()
 if(seen)a.sighting=[p.x,p.z]
 if((seen||e.signal)&&q.y===0&&!a.jump){
  finishTree();return false
 }
 const prev=a.time
 a.time+=dt
 const t=a.time-a.duration
 if(t<0){
  q.lerpVectors(a.start,a.foot,a.time/a.duration)
  e.root.rotation.y=a.angle
  e.mixer.update(dt)
  lowPose(.75);poseJoint('Torso',.48,0,.09*Math.sin(t*4));poseJoint('Head',-.35,.25*Math.sin(t*2))
  if(Math.floor(a.time*2)!==Math.floor(prev*2))orwellFoot(q,false)
  return true
 }
 change('Idle');e.mixer.update(dt)
 if(t<3.2){
  const lean=easeNight(t/.82)*easeNight((3.2-t)/.65)
  q.lerpVectors(a.foot,a.cover,lean)
  e.root.rotation.y=a.angle+lean*2.14
  lowPose(.75);poseJoint('Torso',.36,0,.32*lean)
  poseJoint('Head',-.34,.73*lean,.45*easeNight((t-1.46)/.22)*lean)
  poseJoint('ArmL',-1.22*lean);poseJoint('ForearmL',-.94*lean)
  return true
 }
 if(!a.climb){finishTree();return false}
 const up=t-3.2
 if(!a.jump&&(up>5.6||((a.sighting||e.signal)&&up>.68))){
  a.jump={y:q.y,time:a.time}
 }
 if(!a.jump){
  const phase=Math.min(up,2.55)*Math.PI*2.42,hold=easeNight((up-2.32)/.34)
  a.gaze=-2.32*hold
  q.copy(a.foot);q.y=a.rise*easeNight(up/2.55)
  e.root.rotation.y=a.angle
  poseJoint('Torso',.18,-.85*hold,.09*Math.sin(phase))
  poseJoint('Head',-.27+hold*.56,-1.47*hold,.29*hold)
  for(const [s,i] of [['L',1],['R',-1]]){
   const lift=.5+.5*i*Math.sin(phase)
   poseJoint('Arm'+s,-1.18-lift*1.18,0,-i*.22)
   poseJoint('Forearm'+s,-1.42+lift*.85)
   poseJoint('Thigh'+s,-.53-1.11*(1-lift))
   poseJoint('Shin'+s,.62+1.05*(1-lift))
  }
  if(up<2.5&&Math.floor(up*2.42)!==Math.floor((up-dt)*2.42))orwellFoot(q,false)
  return true
 }
 a.gaze=0
 const jump=a.jump,flight=(2+Math.sqrt(4+19.62*jump.y))/9.81
 const sec=a.time-jump.time,u=Math.min(1,sec/flight)
 q.lerpVectors(a.foot,a.landing,u)
 q.y=Math.max(0,jump.y+2*sec-4.905*sec*sec)
 e.root.rotation.y=a.angle+pi*easeNight(u*1.8)
 const spread=Math.sin(pi*u)
 for(const [s,i] of [['L',1],['R',-1]]){
  poseJoint('Arm'+s,-.31*spread,0,-i*1.45*spread)
  poseJoint('Thigh'+s,-spread*(.89+i*.35));poseJoint('Shin'+s,1.19*spread)
 }
 if(sec>=flight){
  if(!a.landed){orwellFoot(q,true);a.landed=true}
  const crouch=1-easeNight((sec-flight)/.63)
  lowPose(crouch);poseJoint('Torso',.72*crouch);poseJoint('Head',-.5*crouch)
  if(sec>flight+.64){
   finishTree()
   if(a.sighting&&!e.signal)e.signal={id:-1,kind:'sighting',goal:a.sighting}
  }
 }
 return true
}
function hunt(dt){
 const e=enemy
 if(!e.root)return
 for(const [b,r,pos] of (e.offsets||[]).reverse()){b.quaternion.copy(r);b.position.copy(pos)}
 e.offsets=[]
 e.windowDelay=(e.windowDelay??6)-dt
 e.hearDelay=(e.hearDelay||0)-dt
 e.recoveryDelay=(e.recoveryDelay||0)-dt
 e.treeDelay=(e.treeDelay??11)-dt
 if(begun&&e.loop&&!e.tree){
  const home=coord(p.x,p.z)
  windowVisit(home)
  const q=e.root.position
  if(!home&&e.treeDelay<=0&&e.patrolling&&!e.search&&!e.signal&&!e.returning&&q.y===0&&q.distanceTo(p)<62&&!canSeePlayer()){
   if(!chooseTrunk())e.treeDelay=3
  }
 }
 if(e.tree&&forestStep(dt)){e.anchor=null;e.stuck=0;return}
 orwellStep(dt)
 if(e.patrolling||e.state!=='Run')e.chaseRun=0
 const charging=e.chaseRun>=5
 e.gallop=T.MathUtils.clamp((e.gallop||0)+(charging?dt/.56:-dt/.29),0,1)
 gallopPose(e)
 const watch=e.search?.kind==='watch'&&e.search.scan>0
 const t=watch?e.search.scan:0
 if(watch)for(const hit of [2.32,2.71])if(t>=hit&&t-dt<hit)paneTap(e.root.position,hit>2.5)
 const lean=easeNight((t-.32)/.83)*easeNight((5.82-t)/.73)
 e.bend=lean*1.04
 if(lean){
  const look=easeNight((t-2.3)/.19)-easeNight((t-4.1)/.64)
  poseJoint('Torso',e.bend,0,.075*lean)
  poseJoint('Head',-.92*lean,.27*Math.sin(2*t)*lean,.48*look)
  poseJoint('ArmL',-.24*lean,0,-.18*lean)
  poseJoint('ForearmL',-1.35*lean)
 }
 watchdog(dt)
}

// Two dry taps against the pane, audible only in the immediate area.
function paneTap(q,second){
 if(!audio||audio.state!=='running'||document.hidden)return
 const level=.085*Math.max(0,1-q.distanceTo(camera.position)/19)**2
 if(!level)return
 const now=audio.currentTime
 for(const hz of [378,1120,1650]){
  const osc=audio.createOscillator(),env=audio.createGain()
  osc.frequency.value=hz*(second?.92:1)
  env.gain.setValueAtTime(level*(hz>500?.35:1),now)
  env.gain.exponentialRampToValueAtTime(.0001,now+(hz>500?.08:.16))
  osc.connect(env).connect(audio.destination);osc.start();osc.stop(now+.18)
 }
}

// Chase-only gallop. Blend absolute local poses over the GLB run clip.
// Phase follows real distance so a blocked step cannot advance the stride.
function gallopPose(e){
 const mix=e.gallop
 if(!mix)return
 const phase=e.gaitPhase||0,beat=phase*2*pi
 const hipY=1.04+.089*Math.cos(beat*2+.4)
 const lean=1.24+.062*Math.sin(beat*2)
 function angle(name,x,y=0,z=0){
  const joint=poseJoint(name)
  if(!joint)return
  const target=new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
  joint.quaternion.slerp(target,mix)
  return joint
 }
 const pelvis=angle('Hips',0)
 if(!pelvis)return
 pelvis.position.lerp(new V(0,hipY,-.46),mix)
 angle('Torso',lean,.025*Math.sin(beat),0)
 angle('Head',-lean+.06+.035*Math.cos(beat*2),0,.055*Math.sin(beat))
 // Solve shoulders and knees in the forward plane. During contact the
 // planted limb travels backwards at the same speed as the root.
 for(const side of ['L','R'])for(const front of [false,true]){
  const a=(phase+(front?.5:0)+(side==='R'?.16:0))%1
  const u=Math.max(0,(a-.32)/.68),lift=Math.sin(pi*u)**2
  const stride=a<.32?.56-3.5*a:-.56+1.12*easeNight(u)-.26*Math.sin(2*pi*u)
  const down=front?hipY+.04+.97*Math.cos(lean)-.136-.41*lift:hipY-.135-.34*lift
  const reach=stride+(front?.22:-.27)
  const l1=front?Math.hypot(.89,.08):.78,l2=front?Math.hypot(.92,.16):.78
  const flex=(front?-1:1)*Math.acos(T.MathUtils.clamp((down*down+reach*reach-l1*l1-l2*l2)/(2*l1*l2),-1,1))
  const first=-Math.atan2(reach,down)-Math.atan2(l2*Math.sin(flex),l1+l2*Math.cos(flex))
  if(front){
   const upper=first-Math.atan2(.08,.89),lower=first+flex+Math.atan2(.16,.92)
   angle('Arm'+side,upper-lean)
   angle('Forearm'+side,lower-upper)
   angle('Hand'+side,-pi/2-lower+.22*lift)
  }else{
   angle('Thigh'+side,first)
   angle('Shin'+side,flex)
   angle('Foot'+side,-first-flex+.32*lift)
  }
 }
}
