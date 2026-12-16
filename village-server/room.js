// This file runs only on the Node server, in the shared game context.
;(()=>{
 const people=new Map(),e=enemy
 Object.assign(e,rig,{spine:rig.root.getObjectByName('Torso'),face:rig.root.getObjectByName('Head')})
 mode='hud';begun=true
 let focus=null,current=null,clock=0,feet=0,taps=0,pet=-10,radio=0,lights=0,roars=0,roarAt=0
 const sendBag=u=>u.send({type:'bag',cards:[...u.cards],saved:[...u.saved],master:u.master,manor:u.manor,code:u.code})
 function select(u){
  current=u;p.copy(u.pos);yaw=u.angle;pitch=u.pitch;sitting=u.seated;beam.intensity=u.light?124:0
 }
 orwellFoot=()=>feet++
 paneTap=()=>taps++
 let grab=null
 const ease=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 const spawn=()=>{for(const z of [180.32,181.27,182.22])for(const x of [0,-.88,.88,-1.74,1.74])
   if(![...people.values()].some(o=>Math.hypot(x-o.pos.x,z-o.pos.z)<.55))return new V(x,0,z)
   return new V(0,0,180.32)}
 caught=()=>{
  const u=current,q=e.root.position
  u.light=false;u.seated=false;u.pose=0;u.stun=Infinity
  grab={id:u.id,start:clock,from:u.pos.clone(),saved:rig.bones.map(b=>[b,b.position.clone(),b.quaternion.clone()])}
  e.root.rotation.y=Math.atan2(u.pos.x-q.x,u.pos.z-q.z)
  u.send({type:'grab'})
 }
 function release(){
  for(const [b,v,r] of grab.saved){b.position.copy(v);b.quaternion.copy(r)}
  grab=null;focus=null;resumePatrol()
 }
 // Solve both elbows in world coordinates, keeping each palm on the chest.
 function aim(b,v){
  b.quaternion.setFromUnitVectors(b.children.find(c=>/^(Forearm|Hand)/.test(c.name)).position.clone().normalize(),
   v.normalize().applyQuaternion(b.parent.getWorldQuaternion(new T.Quaternion()).invert()))
 }
 function devour(){
  const g=grab,u=people.get(g.id),t=clock-g.start
  if(t>=2.85){
   release();u.pos.copy(spawn());u.stun=clock+.9;u.cards.clear()
   u.send({type:'caught',pos:u.pos.toArray()});sendBag(u);return
  }
  const lift=ease(t,.43,1.65),bite=ease(t,1.78,2.49),reach=ease(t,0,.44),chew=ease(t,2.42,2.8)
  const bone=n=>e.root.getObjectByName(n)
  const turn=(name,x,y=0,z=0)=>bone(name).quaternion.copy(g.saved.find(a=>a[0].name===name)[2]).slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)),reach)
  const hips=bone('Hips')
  hips.position.lerpVectors(g.saved.find(a=>a[0]===hips)[1],new V(0,1.49+.15*lift,0),reach)
  turn('Torso',.52-.59*lift+.19*chew)
  turn('Head',.14-.43*lift+.55*chew,0,.13*Math.sin(t*4))
  for(const s of ['L','R']){turn('Thigh'+s,-.24);turn('Shin'+s,.46)}
  const mouth=bone('Head').localToWorld(new V(0,.15,.36))
  const scale=1-bite
  const center=e.root.localToWorld(new V(0,1.06+2.04*lift,1.39-.29*lift)).lerp(mouth,bite)
  u.pos.copy(g.from).lerp(center.clone().add(new V(0,-1.06*scale,0)),reach)
  for(const sign of [-1,1]){
   const side=sign<0?'L':'R',arm=bone('Arm'+side),fore=bone('Forearm'+side)
   const shoulder=arm.getWorldPosition(new V()),end=center.clone().add(new V(sign*(.31-.16*bite),0,0).applyQuaternion(e.root.quaternion))
   const axis=end.sub(shoulder),len=Math.min(axis.length(),1.82)
   const bend=new V(sign,-.65,-.22).applyQuaternion(e.root.quaternion)
   axis.normalize();bend.addScaledVector(axis,-bend.dot(axis)).normalize()
   const elbow=axis.clone().multiplyScalar(len*.5-.028/len).addScaledVector(bend,Math.sqrt(Math.max(0,.83-(len*.5-.028/len)**2)))
   aim(arm,elbow.clone());aim(fore,axis.multiplyScalar(len).sub(elbow))
   for(const b of [arm,fore])b.quaternion.slerp(g.saved.find(a=>a[0]===b)[2],1-reach)
   turn('Hand'+side,.04,sign*.4)
  }
  g.frame={id:u.id,t,scale,open:ease(t,1,1.72)*(1-chew),mouth:mouth.toArray()}
 }
 function join(id,name,send,admin=false){
  const u={id,name,send,admin,pos:spawn(),angle:0,pitch:0,pose:0,light:false,seated:false,stun:0,credit:1.8,cards:new Set(),saved:new Set(),master:false,manor:false}
  people.set(id,u);send({type:'hello',id,admin,pos:u.pos.toArray(),bones:rig.bones.map(b=>b.name)})
  if(admin){
   u.saved=new Set(shift.records.map(r=>r.id))
   u.code=reward(name)
   sendBag(u)
  }
  return u
 }
 function leave(id){
  people.delete(id)
  if(grab?.id===id)release()
  if(focus===id){focus=null;resumePatrol()}
 }
 const whisper=(u,kind)=>u.send({type:'whisper',kind})
 const occupiedByAnyone=d=>[...people.values()].some(u=>occupied(d,u.pos))
 function action(u,m){
  if(clock<u.stun)return
  select(u)
  const near=(x,z,d=3)=>Math.hypot(p.x-x,p.z-z)<d
  if(m.type==='teleport'){
   if(!u.admin||!Number.isInteger(m.index)||!dest[m.index])return
   const [,x,z,angle]=dest[m.index],pos=landingPoint(x,z)
   if(!pos)return
   u.pos.fromArray(pos);u.seated=false;u.pose=0;u.angle=angle;u.pitch=0
   u.send({type:'teleported',pos,angle})
   return
  }
  if(m.type==='move'){
   if(![m.x,m.z,m.yaw,m.pitch].every(Number.isFinite)||Math.abs(m.x)>345||Math.abs(m.z)>345)return
   u.angle=m.yaw%TAU;u.pitch=T.MathUtils.clamp(m.pitch,-1.48,1.48);u.light=!!m.light
   const d=Math.hypot(m.x-p.x,m.z-p.z)
   const sit=!!m.sit&&coord(p.x,p.z)===houses[0]&&items.some(i=>i.homeOnly&&typeof i.label==='string'&&i.label.startsWith('Sit')&&Math.hypot(i.x-m.x,i.z-m.z)<.8)
   if(sit&&!u.seated&&d<3){u.before=p.clone();p.set(m.x,0,m.z);u.seated=true}
   else if(!sit&&u.seated){p.copy(u.before);u.seated=false}
   else if(!u.seated&&d>.001){
    let ok=d<=u.credit+.01
    for(let k=1,N=Math.ceil(d/.1);ok&&k<=N;k++)ok=step(u.pos.x+(m.x-u.pos.x)*k/N,u.pos.z+(m.z-u.pos.z)*k/N)
    if(!ok){u.send({type:'correct',pos:u.pos.toArray()});return}
    u.credit-=d
    if(m.run&&d>.1&&hearOrwell('run',p.x,p.z,26))whisper(u,'run')
   }
   u.pos.copy(p)
   if(Number.isInteger(m.pose)&&m.pose>=0&&m.pose<=5){
    if(m.pose!==u.pose)u.gestureAt=clock
    u.pose=m.pose
   }
   return
  }
  const i=Number.isInteger(m.i)?m.i:-1
  if(m.type==='door'){
   const d=village.doors[i]
   if(!d||!near(d.x,d.z,3.45)||d.open===!!m.open)return
   if(d.open&&occupiedByAnyone(d))return
   if(!d.open&&!insideRelease(d,p)){
    if(d.type==='cabin'&&!u.master||d.type==='manor'&&!u.manor||d.type==='bunker'&&d.spec.pin!==m.pin)return
   }
   if(setDoor(d,!!m.open))whisper(u,'door')
  }
  if(m.type==='key'){
   const b=vault(p.x,p.z)
   if(b&&b!==bunkers[2]&&near(b.x,b.z-6.51,2.6)){u[b.tunnel?'manor':'master']=true;sendBag(u)}
  }
  if(m.type==='card'){
   const r=shift.records[i]
   if(!r||u.cards.has(i)||u.saved.has(i))return
   const item=items.find(o=>o.card===i)
   if(item?.canRead()){u.cards.add(i);cardSignal(i);sendBag(u);whisper(u,'card')}
  }
  if(m.type==='deposit'&&inBedroom()&&near(5.71,174.155,3)){
   u.cards.forEach(id=>u.saved.add(id));u.cards.clear();if(u.saved.size===12&&!u.code)u.code=reward(u.name);sendBag(u)
  }
  if(m.type==='radio'&&near(.82,176.24))radio=radio?0:Date.now()
  if(m.type==='tv'&&near(-1.1,176.61))tvOn=!tvOn
  if(m.type==='pet'&&near(1.55,178.55,2.6)&&clock-pet>=3.6)pet=clock
  if(m.type==='switch'&&i>=0&&i<4&&near(...[[-2,185.5],[-6.3,173.8],[5.7,182.1],[-8.7,174]][i]))lights^=1<<i
 }
 function tick(dt){
  clock+=dt;elapsed=clock
  const users=[...people.values()]
  for(const u of users)u.credit=Math.min(2,u.credit+dt*7.65)
  tickDoors(dt,users.map(u=>u.pos),d=>{
   for(const u of users)if(Math.hypot(u.pos.x-d.x,u.pos.y,u.pos.z-d.z)<5)whisper(u,'door')
  })
  for(const d of village.doors){
   d.slide=T.MathUtils.clamp(d.slide+(d.open?1:-1)*dt*2.25,0,1);d.collider.disabled=d.open&&d.slide>.97
  }
  if(!users.length)return
  if(grab){devour();return}
  const q=e.root.position
  let chosen=people.get(focus)
  if(chosen&&coord(chosen.pos.x,chosen.pos.z)){focus=null;chosen=null;resumePatrol()}
  // Keep the current target on ties and finish a committed reach.
  if(!chosen||e.state!=='Reach'){
   const sorted=users.slice().sort((a,b)=>a.pos.distanceToSquared(q)-b.pos.distanceToSquared(q))
   const limit=chosen?chosen.pos.distanceToSquared(q):Infinity
   for(const u of sorted){
    if(u.pos.distanceToSquared(q)>=limit)break
    if(u.stun>clock||coord(u.pos.x,u.pos.z))continue
    select(u)
    if(!canSeePlayer())continue
    if(chosen){e.route=[];e.next=0}
    chosen=u
    break
   }
   chosen??=sorted[0]
  }
  select(chosen);hunt(dt)
  if(grab){focus=grab.id;devour();return}
  focus=e.patrolling?null:chosen.id
  if(focus&&clock>=roarAt){roars++;roarAt=clock+11}
  if(!focus)roarAt=0
 }
 const round=x=>Math.round(x*1000)/1000
 function snapshot(){
  const q=e.root
  return {type:'world',grab:grab?.frame,now:Date.now(),target:focus,feet,taps,pet,roars,radio,lights,tv:tvOn,state:e.state,
   orwell:[...q.position.toArray(),q.rotation.y].map(round),
   joints:rig.bones.flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray(),...b.scale.toArray()]).map(round),
   doors:village.doors.map(d=>[+d.open,round(d.remaining),d.slide]),
   players:[...people.values()].map(u=>({id:u.id,name:u.name,pos:u.pos.toArray().map(round),yaw:round(u.angle),pitch:round(u.pitch),light:u.light,sit:u.seated,pose:u.pose,time:round(clock-(u.gestureAt||0))}))}
 }
 return {tick,snapshot,join,leave,action,enemy:e,people}
})()
