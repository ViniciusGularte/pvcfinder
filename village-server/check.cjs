const fs=require('fs'),vm=require('vm')
const noop=()=>{}
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop})
const dom={firstElementChild:{style:{}},classList:{remove:noop,toggle:noop},addEventListener:noop,style:{},getContext:()=>ctx,replaceChildren:noop,appendChild:noop}
Object.assign(global,{matchMedia:()=>({matches:false}),Audio:class{pause(){} play(){return Promise.resolve()}},noop,innerWidth:800,innerHeight:500,THREE:{...require('../village/three.min.js'),WebGLRenderer:class{setSize(){}setPixelRatio(){}}},document:{addEventListener:noop,getElementById:()=>dom,createElement:()=>({...dom}),querySelectorAll:()=>[]},devicePixelRatio:1,addEventListener:noop,requestAnimationFrame:noop})
global.gallopFS=fs
vm.runInThisContext(['world','portrait','interior','night','village','shift','roadside','merlin','radio','play'].map(s=>fs.readFileSync('../village/'+s+'.js','utf8')).join('\n').replace('finish();initNight()', 'finish()')+`
console.log('Arvores',trees.length,'objetos',chunks.length,'spawn',possible(p.x,p.z,0))
function go(x,z){let sx=p.x,sz=p.z,n=Math.ceil(Math.hypot(x-sx,z-sz)*15)
for(let j=1;j<=n;j++){if(!step(sx+(x-sx)*j/n,sz+(z-sz)*j/n))throw Error([p.x,p.y,p.z,'indo para',x,z].join(' '))}}
function assert(v,t){if(!v)throw Error(t)}
{
 const start=p.clone(),initial=beam.intensity
 mode='hud';key('KeyE');assert(beam.intensity!==initial&&mode==='hud','Flashlight E');key('KeyE')
 let gainAt=0,clips=[]
 audio={sampleRate:24000,createGain:()=>({gain:{setTargetAtTime(v){gainAt=v}},connect:noop}),createBufferSource:()=>({connect:noop,start:noop}),createBuffer(_,n){const a=new Float32Array(n);clips.push(a);return {getChannelData:()=>a}}}
 begun=true;p.set(1.55,0,179.9);yaw=0;pitch=-.33;move(0);merlin.tick(.05)
 assert(target?.cat&&possible(p.x,p.z,0),'Merlin interaction')
 elapsed+=1;key('KeyF');elapsed+=1.5;merlin.tick(.05)
 assert($('toast').textContent==='Merlin purrs.','Nearby purr caption')
 assert(merlin.eyes[0].scale.y<.1&&gainAt>.5,'Merlin response')
 assert(clips.length===2&&clips.every(a=>a.every(Number.isFinite)&&a.some(x=>x>.04)),'Cat audio')
 p.z+=9;merlin.tick(.05);assert(gainAt===0,'Distant cat')
 $('toast').textContent='Other message'
 p.set(135,0,147);elapsed+=4;items.find(it=>it.cat).act()
 assert($('toast').textContent==='Other message'&&clips.length===2,'Remote pet stays silent at the farm')
 p.copy(start);begun=false;audio=null;mode='title';pitch=0;elapsed=0
 console.log('Merlin interaction, animation, audio and E light OK')
}
// Check actual render geometry, including decorative meshes with no colliders.
const railClearance=[new T.Box3(new V(-345,0,tz-4.1),new V(345,7.3,tz+4.1)),new T.Box3(new V(63.3,0,tz-12.4),new V(71.7,3.5,tz-3.3))]
let intrusions=0
for(const o of chunks.filter(o=>o.material===rock&&(o.geometry===stone||o.geometry===cone))){
 const mat=new T.Matrix4(),vert=new V(),pos=o.geometry.attributes.position
 for(let i=0;i<o.count;i++){
  o.getMatrixAt(i,mat)
  const bounds=new T.Box3()
  for(let j=0;j<pos.count;j++)bounds.expandByPoint(vert.fromBufferAttribute(pos,j).applyMatrix4(mat))
  if(railClearance.some(b=>b.intersectsBox(bounds)))intrusions++
 }
}
console.log('Rock bounds inside railway or bunker',intrusions)
assert(!intrusions,'Railway rock intrusion')
const doors=village.doors
assert(doors.length===8,'Door count')
for(let d of doors)assert(!possible(d.x,d.z,0),'Door must block')
for(let d of doors.slice(1,5)){p.set(d.x,0,d.z+2);useDoor(d);assert(!d.open,'Bypassed lock')}
p.set(0,0,180.32);useDoor(doors[0]);villageFrame(.65)
go(0,190);go(0,180.32);console.log('Saída livre')
global.matchMedia=()=>({matches:true});global.window={}
const first=doors[5]
p.set(first.x,0,first.z+2)
useDoor(first);for(let k of '7777')pad(k);pad('OK');assert(!first.open,'Bad PIN')
for(let k of '0070')pad(k);pad('OK');villageFrame(.6)
go(first.x,first.z-5.68);items.find(i=>i.keyItem).act()
assert(village.master,'Key pickup');go(first.x,first.z+2)
for(let d of doors.slice(1,5)){p.set(d.x,0,d.z+2);useDoor(d)};assert(!doors[4].open,'Cabin key bypassed manor')
villageFrame(.65)
p.set(67.5,0,-184);useDoor(doors[6]);for(let k of '226644')pad(k);pad('OK');assert(doors[6].open,'Tunnel PIN')
villageFrame(.6)
go(67.5,doors[6].z-5.68);items.find(i=>i.keyItem==='manor').act();assert(village.manor,'Missing manor key');go(67.5,-184)
tickDoors(3.1,[p,{x:first.x,y:0,z:first.z}])
assert(first.open&&doors.every(d=>d===first||!d.open),'Auto-close / occupied doorway')
tickDoors(.8,[p]);villageFrame(.6)
assert(!first.open&&!possible(first.x,first.z,0),'Door collider')
for(let d of [first,doors[6]]){
 p.set(d.x,0,d.z+2);useDoor(d);assert(mode==='keypad'&&!d.open,'PIN must repeat');pad('Escape')
}
p.set(first.x,0,first.z-1);useDoor(first);assert(first.open,'Inside release')
for(let d of doors.slice(0,5)){p.set(d.x,0,d.z+2);useDoor(d);assert(d.open,'Reopen with key or free')}
villageFrame(.6)
p.set(-272,0,-44);useDoor(doors[7]);for(let k of '334666')pad(k);pad('OK');assert(!doors[7].open,'Old PIN');for(let k of '457912')pad(k);pad('OK');assert(doors[7].open,'B03');
console.log('4 and 6 digit PINs, key pickup, door locks OK')
for(let [name,x,z] of sites){p.set(x,0,z+11);go(x,z+(name=='Lodge'?3:0));console.log(name,p.toArray())}
p.set(81,0,-79)
go(81,-87);go(85.6,-87);go(85.6,-97);console.log('primeira escada',p.y);go(82,-97);go(82,-87);go(85.6,-87);go(85.6,-97);console.log('segunda escada',p.y);yaw=0;pitch=0;move(0);assert(target?.label==='Inspect blood writing','Missing top clue');const tunnelBefore=mapClues()
assert(!tunnelBefore.includes(bunkers[2].pin),'Manor code visible before inspection')
target.act();assert(mode==='note','Clue unavailable')
target.act()
assert(mapClues()===tunnelBefore+'\\nBunker 03　'+bunkers[2].pin,'Manor clue must appear once and preserve tunnel clues')
mode='hud';go(85.6,-87);go(82,-87);go(82,-97);go(85.6,-97);go(85.6,-87);console.log('volta',p.y)
p.set(-330,0,tz);go(330,tz);console.log('tunel',p.x)
console.log('bloqueios via',roads.filter(([x,z])=>!possible(x,z,0)).slice(0,8))
p.set(0,0,180.32);go(0,177.27);go(5.7,177.27);go(5.7,176.25)
if(!inBedroom())throw Error('Desk unreachable')
go(5.7,177.27);go(0,177.27);go(0,184);go(6.26,184);go(0,184)
go(0,179.9);go(-4.61,179.9);go(-4.61,175.3)
console.log('Bedroom, bath, kitchen accessible')
 p.set(-1.35,0,184.2);yaw=pi+.25;pitch=.26;mode="hud";move(0);assert(target?.label==="Read reminder","Exit notice")
for(const it of items.filter(i=>i.homeOnly&&['Sit in armchair','Sit at table','Inspect frame','Read the red book'].includes(i.label))){
 const offset=it.label==='Inspect frame'?(it.x>4?1:-1):it.label==='Read the red book'?1:0
 const dz=offset?0:it.label==='Sit at table'?(it.z<178.2?-1:1):-1.09
 p.set(it.x+offset,0,it.z+dz)
 yaw=Math.atan2(offset,dz);pitch=-Math.atan2(1.64-it.y,Math.hypot(offset,dz));mode='hud'
 move(0);assert(target===it,'Target '+it.label+' '+it.x+' '+it.z)
 const before=p.clone();key('KeyF')
 if(it.label.startsWith('Sit')){assert(sitting,'Seat');key('KeyF');assert(!sitting&&p.equals(before),'Stand')}
 else assert(mode==='inspect','Examine')
}
for(const it of items.filter(i=>i.homeOnly&&typeof i.label==='function'&&/tap|stove|reading lamp/.test(i.label()))){
 let name=it.label();it.act();assert(it.label()!==name,'On');it.act();assert(it.label()===name,'Off')
}
console.log('Lodge seating, framed prints, book and switches OK')
for(const [name,x,z,code] of sites.filter(s=>s[3])){
 const note=items.find(i=>i.canRead&&i.x===x)
 mode='hud';yaw=pi;pitch=-.3;p.set(x,0,z-4.35);move(0)
 assert(target!==note,'Window prompt');note.act();assert(!collected.has(code)&&mode==='hud','Exterior read')
 p.set(x,0,z-.6);yaw=0;pitch=-.52;move(0)
 assert(target===note&&!collected.has(code),'Must interact');key('KeyF')
 assert(!collected.has(code)&&mode==='hud','Card leaked code')
 const clue=items.find(i=>i.clue&&Math.abs(i.x-x)<4)
 p.set(clue.x,0,z-4.45);clue.act();updateFrames(.6)
 assert(!collected.has(code)&&!clue.clue.paint.visible,'Outside read')
 p.set(clue.x,0,z-2.44);yaw=0;pitch=-.09;move(0)
 assert(target===clue&&!clue.clue.paint.visible,'Hidden before interaction')
 key('KeyF');updateFrames(.6)
 assert(clue.clue.paint.visible&&collected.has(code),'Wall clue')
 p.set(x,0,z+5);updateFrames(.01);assert(!clue.clue.paint.visible,'Visible after exit')
}
console.log('Three cabin cards: blocked outside, F required inside')
p.set(-72,0,212);go(-72,203)
assert(p.y>3&&!possible(-70.65,203,p.y),'Stair railing')
go(-72,192.5);assert(Math.abs(p.y-7.2)<.01,'Tower climb')
assert(!possible(-68.6,193,7.2),'Deck rail')
go(-72,212);assert(p.y===0,'Tower descent')
assert(shift.records.length===12&&shift.carried.size===3,'Three cards count')
for(const r of shift.records){
 if(shift.carried.has(r.id))continue
 let ok=false
 for(let a of [0,pi/2,-pi/2,pi]){
  let x=r.x+Math.sin(a)*1.22,z=r.z+Math.cos(a)*1.22,y=r.id===7?3.35:r.id===10?7.2:0
  if(!possible(x,z,y))continue
  p.set(x,y,z);yaw=a;pitch=-.5;mode='hud';move(0)
  if(target?.card!==r.id)continue
  key('KeyF');ok=shift.carried.has(r.id);break
 }
 assert(ok,'Unreachable '+r.name)
}
assert(shift.carried.size===12,'Missing records')
 {const before=p.clone();p.set(5.71,0,175.1);openPC();assert(!shift.saved.size,"PC requires confirmation");depositCards();assert(shift.saved.size===12&&!shift.carried.size,"Save all");mode="hud";p.copy(before)}
assert(!coord(268,190)&&clearWay(268,204,268,175),'Orwell factory access')
assert(!possible(278,190,0)&&!possible(252,182,0),'Factory collisions')
buildAvatar('')
for(let j=1;j<=5;j++){
 key('KeyG');assert(mode==='emotes','Missing picker')
 key('Digit'+j);assert(mode==='hud','Picker still open');animatePose(.15);assert(shift.model.visible,'Gesture start')
 for(let k=0;k<30;k++)animatePose(.1)
 assert(!shift.pose&&!shift.model.visible,'Gesture return')
}
console.log('12 cards, plant access and five emotes OK')
for(let w of wrecks){assert(!possible(w.X,w.Z,0),'Wreck collision');console.log(w.kind,w.X,w.Z,streetLights.some(l=>Math.hypot(l.position.x-w.X,l.position.z-w.Z)<3))}
assert(scenery.every(o=>!possible(o.x,o.z,0)||o.type==="drums"),"Scenery collision")
console.log('Road props',scenery.reduce((a,o)=>{a[o.type]=(a[o.type]||0)+1;return a},{}))
console.log('Street lights',streetLights.length)
assert(streetLights.length>10,'Missing lamps')
vol={gain:{}};audio={createBufferSource:()=>({connect:noop,start:noop,stop:noop,disconnect:noop})}
tvOn=false;tvSound(1);assert(!staticSource&&vol.gain.value===0,'TV off')
tvOn=true;tvSound(1);assert(staticSource&&vol.gain.value>0,'TV on')
tvSound(11);assert(!staticSource&&vol.gain.value===0,'TV out of range')
tvSound(1);tvOn=false;tvSound(1);assert(!staticSource&&vol.gain.value===0,'TV mute')
audio=null
const fake={reset(){return this},fadeIn:noop,fadeOut:noop,play:noop}
enemy.root=new T.Group();enemy.actions={Idle:fake,Detect:fake,Run:fake,Reach:fake};enemy.mixer={stopAllAction:noop,update:noop}
p.set(0,0,180);hunt(.01)
let passed=new Set()
for(const origin of [[0,0,208],[-206,0,119],[223,0,132],[0,0,12]])for(let id=0;id<12;id++){
 const e=enemy
 e.root.position.set(...origin);e.tracks=[];e.returning=false;e.search=null;e.route=[];e.patrolling=true
 cardSignal(id)
 let ok=false
 for(let n=0;n<2000;n++){
  hunt(.1)
  if(e.search?.scan){ok=true;break}
  if(!e.search)break
 }
 assert(ok,"Investigation "+id)
 for(let k=0;k<2800&&(e.search||e.returning);k++)hunt(.1)
 assert(e.root.position.distanceTo(new V(...origin))<.6,"Return route "+id)
 console.log('check signal',id,ok,e.root.position.toArray().map(Math.round),e.search?.goals[0])
}
enemy.root.position.set(0,0,208);enemy.search=null;enemy.tracks=[];resumePatrol()
for(let j=0;j<7500;j++){hunt(.1);passed.add(enemy.index)}
console.log('Patrol',passed.size,enemy.loop.length,enemy.index,enemy.root.position)
assert(passed.size===enemy.loop.length,'Incomplete loop')
enemy.root.position.set(0,0,-184);enemy.root.rotation.y=pi/2;p.set(32,0,-184);beam.intensity=0
assert(!canSeePlayer(),'Dark range');beam.intensity=96;assert(canSeePlayer(),'Light range')
enemy.root.rotation.y=-pi/2;p.x=56;yaw=-pi/2;pitch=0
assert(!canSeePlayer(),'Beam facing away')
yaw=pi/2;pitch=1;assert(!canSeePlayer(),'Beam above target')
pitch=0;p.x=61;assert(!canSeePlayer(),'Beyond beam')
p.x=56;assert(canSeePlayer(),'Direct rear light')
const obstacle=block(24,1,-184,1,2,2)
assert(!canSeePlayer(),'Light through wall');obstacle.disabled=true
hunt(.02);assert(enemy.state==='Detect'&&Math.sin(enemy.root.rotation.y)>.99,'Rear alert and turn')
console.log('Rear flashlight, range, pitch and cover OK')
for(let h of houses){
 p.set(h.X,0,h.Z+h.D-.05);enemy.root.position.set(h.X,0,h.Z+h.D+1.12)
 enemy.patrolling=false;enemy.state='Reach';enemy.time=.44;hunt(.02)
 if(!enemy.patrolling||validEnemy(h.X,h.Z+h.D-.02))throw Error('Unsafe '+h.name)
}
console.log('All five houses safe')
p.set(0,0,-184);enemy.root.position.set(-16,0,-184);enemy.patrolling=false;enemy.last=[0,-184];enemy.root.rotation.y=pi/2;enemy.next=0;enemy.state='Run';enemy.root.visible=true;mode='hud'
global.setTimeout=()=>{};enemy.tracks=[[-16,-184]];enemy.index=87;enemy.returning=false
{
 const glb=Buffer.from(global.gallopFS.readFileSync('../village/assets.js','utf8').split('const orwellData="')[1].split('"')[0],'base64')
 const rig=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
 const nodes=rig.nodes.map(n=>{const o=new T.Group();o.name=n.name;o.position.fromArray(n.translation||[0,0,0]);return o})
 rig.nodes.forEach((n,i)=>{for(const c of n.children||[])nodes[i].add(nodes[c])})
 for(const i of rig.scenes[0].nodes)enemy.root.add(nodes[i])
 let peak=0
 for(let j=0;j<2200&&mode==='hud';j++){
  const prev=enemy.root.position.clone()
  p.x+=7.6/60;hunt(1/60)
  if(j<299)assert(!enemy.gallop,'Early gallop')
  if(enemy.gallop===1){
   peak=Math.max(peak,prev.distanceTo(enemy.root.position)*60)
   const height=name=>enemy.root.getObjectByName(name).getWorldPosition(new V()).y
   assert(height('Head')<1.85&&height('Head')>1.1,'Gallop posture')
   for(const part of ['HandL','HandR','FootL','FootR'])assert(height(part)>.05&&height(part)<.7,'Ground contact '+part)
  }
 }
 assert(Math.abs(peak-8.8)<.01&&!enemy.gallop,'Gallop speed and reset')
 console.log('Timed gallop, loaded GLB joints, speed, capture and reset OK')
}
if(mode!=='caught'||!coord(p.x,p.z))throw Error('Sprint chase failed')
assert(enemy.index===87&&enemy.returning&&enemy.root.visible,'Patrol cursor lost')
let atCapture=enemy.root.position.clone(),lastStep=atCapture.clone()
for(let j=0;j<144;j++){
 hunt(1/60)
 assert(enemy.root.visible&&lastStep.distanceTo(enemy.root.position)<.064,'Disappeared or jumped')
 lastStep.copy(enemy.root.position)
}
assert(lastStep.distanceTo(atCapture)>8.8,'Stopped on capture')
for(let j=0;j<4000&&enemy.returning;j++)hunt(1/60)
assert(!enemy.returning&&enemy.root.position.distanceTo(new V(-16,0,-184))<.1,'Failed to retrace chase')
for(const rail of [true,false])for(let i=0;i<4;i++){
 const w=footSample(48000,rail,i)
 assert(w.every(n=>Number.isFinite(n)&&Math.abs(n)<1)&&w.some(n=>n>.2),'Bad sample')
}
console.log('Footsteps, capture continuity and retracing OK')
p.set(268,0,183);beam.intensity=124;mode='hud'
enemy.root.position.set(268,0,203);enemy.root.rotation.y=pi;enemy.patrolling=true
for(let n=0;n<160;n++)hunt(1/60)
assert(inPlant(enemy.root.position.x,enemy.root.position.z)&&!enemy.patrolling,'Failed to pursue inside plant')
p.set(-72,7.2,192.55);enemy.root.position.set(-72,0,212)
enemy.root.rotation.y=pi;enemy.patrolling=true;enemy.returning=false;enemy.route=[];enemy.tracks=[];mode='hud'
for(let j=0;j<380&&mode==='hud';j++)hunt(1/60)
assert(mode==='caught'&&enemy.root.position.y>7,'Orwell tower chase')
for(let j=0;j<400&&enemy.returning;j++)hunt(1/60)
assert(enemy.root.position.y===0,'Orwell tower descent')
console.log('Tower stairs, pursuit, capture and return OK')
console.log('Orwell pursued a player inside Meat Works')
assert(fallen.length===4,'Missing survivor skins')
console.log('Players',fallen.map(r=>r.model.position.toArray().map(Math.round)))
{
 const e=enemy,q=e.root.position
 begun=true;mode='hud';p.set(0,0,180);q.set(0,0,204)
 e.search=null;e.returning=false;e.patrolling=true;e.tracks=[];e.signal=null;e.windowDelay=0
 e.spine=new T.Group();e.face=new T.Group()
 for(let j=0;j<48;j++)hunt(.1)
 assert(e.search?.kind==='watch'&&e.search.scan>0&&e.bend>.85&&q.z>187,'Watch at lodge')
 console.log('Window watch',q.toArray())
 for(let j=0;j<100;j++)hunt(.1)
 assert(!e.search&&e.bend<.01,'Watch ended')
 e.signal=null;q.set(0,0,207);setDoor(doors[0],!doors[0].open)
 assert(e.signal?.kind==='door','Nearby door')
 e.signal=null;q.set(0,0,245);setDoor(doors[0],!doors[0].open)
 assert(!e.signal,'Far door')
 e.hearDelay=0;p.set(0,0,200);q.set(0,0,213);keys.add('ShiftLeft');move(.04)
 assert(!e.signal,'Shift alone')
 keys.add('KeyW');move(.04);keys.clear()
 assert(e.signal?.kind==='run','Sprint sound')
 e.signal=null;e.state='Idle';e.recoveryDelay=0
 for(let j=0;j<90;j++)watchdog(.1)
 assert(q.z===213,'Idle recovery')
 e.state='Run';for(let j=0;j<80;j++)watchdog(.1)
 assert(e.recoveryDelay===30&&q.distanceTo(p)>34&&validEnemy(q.x,q.z),'Stuck recovery')
 console.log('Doors, sprint, idle, recovery OK')
{
 const e=enemy,q=e.root.position
 e.search=null;e.loop=null;e.signal=null;e.tree=null;e.treeDelay=11;e.windowDelay=6;e.tracks=[];e.returning=false;e.route=[];e.patrolling=true
 p.set(0,0,180.32);mode='hud';begun=true;beam.intensity=0
 let peek=false
 for(let n=0;n<420;n++){
  hunt(.05)
  if(e.bend>.95&&q.z>187&&q.z<189&&q.x<0)peek=true
 }
 assert(peek&&!e.search,'Initial front window peek')
 console.log('Spawn to lodge window and departure OK')
 e.actions.Walk=fake;e.windowDelay=1e4
 for(const climb of [true,false,true]){
  e.tree=null;e.search=null;e.signal=null;e.tracks=[];e.returning=false;e.patrolling=true;e.route=[]
  q.set(0,0,208)
  for(const [x,z] of e.loop){q.set(x,0,z);if(chooseTrunk(climb))break}
  assert(e.tree,'Tree selection')
  let peak=0,hang=0,prev=q.clone(),a=e.tree
  for(let n=0;n<900&&e.tree;n++){
   hunt(.025);peak=Math.max(q.y,peak)
   if(q.y>=a.rise-.01&&!a.jump)hang+=.025
   assert(q.distanceTo(prev)<.45&&validEnemy(q.x,q.z),'Tree path continuity')
   prev.copy(q)
  }
  assert(!e.tree&&q.y===0&&(!climb||peak>4&&hang>2.5&&a.landed),'Tree animation')
  const end=q.clone();hunt(.1);assert(q.distanceTo(end)>0,'Resume after landing')
 }
 console.log('Creep, perch, landing and patrol OK')
 e.tree=null;e.search=null;e.signal=null;e.tracks=[];e.returning=false;e.patrolling=true;e.route=[]
 for(const [x,z] of e.loop){q.set(x,0,z);if(chooseTrunk(true))break}
 const visit=e.tree
 for(let n=0;n<600&&q.y<2;n++)hunt(.025)
 assert(q.y>1.9,'Climb before alert')
 p.copy(visit.start)
 const delta=q.clone().sub(p)
 yaw=Math.atan2(-delta.x,-delta.z);pitch=Math.atan2(delta.y,Math.hypot(delta.x,delta.z));beam.intensity=124
 hunt(.025)
 assert(visit.sighting&&visit.jump,'Flashlight detection while climbing')
 for(let n=0;n<140&&e.tree;n++)hunt(.025)
 assert(!e.tree&&q.y===0&&visit.landed,'Alert landing')
 console.log('Mid-climb flashlight detection and early jump OK')
}
}
`)
;(async()=>{
 const {shift,getReward}=vm.runInThisContext('({shift,getReward})')
 shift.saved.delete(11)
 if(await getReward())throw Error('Reward before 12')
 shift.saved.add(11);shift.nick='test_a';shift.nonce='demo'
 const code=await getReward()
 if(!/^PVC-([0-9A-F]{4}-){4}[0-9A-F]{4}$/.test(code)||code!==await getReward())throw Error('Reward format')
 shift.nick='test_b';shift.code=''
 if(code===await getReward())throw Error('Nickname not hashed')
 console.log('Reward gated, stable and nick-specific')
})().catch(e=>{console.error(e);process.exitCode=1})
