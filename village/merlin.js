// Merlin faces the aisle between the sofas and television.
function makeMerlin(){
 const X=1.55,Z=178.55,parts=[],eyes=[],ears=[],toes=[],tail=[]
 const group=(parent,x,y,z)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 const root=group(scene,X,.69,Z);root.name='Merlin';root.rotation.y=-.68
 const ball=new T.SphereGeometry(1,16,12),tip=new T.ConeGeometry(1,2,5)
 function shape(parent,color,x,y,z,a,b,c,geo=ball){
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.23}))
  m.position.set(x,y,z);m.scale.set(a,b,c);parent.add(m);parts.push(m);return m
 }
 const black=0x242533,white=0xfff6e2,pink=0xe88686
 // Corduroy footstool with turned feet.
 block(X,.35,Z,1,.7,.94)
 for(let i of [-1,1])for(let j of [-1,1])box(log,X+i*.35,.22,Z+j*.32,.095,.41,.095)
 box(0x67362a,X,.45,Z,1,.22,.94)
 box(brass,X,.53,Z,1.01,.022,.95)
 shape(root,0x99513b,0,-.15,0,.61,.15,.59)
 shape(root,0x3b2424,0,0,0,.32,.013,.32)
 const body=shape(root,black,0,.236,-.043,.185,.245,.23)
 shape(root,black,0,.35,.051,.155,.225,.154).rotation.x=.29
 shape(root,white,0,.33,.145,.111,.19,.091).rotation.x=.26
 const head=group(root,0,.53,.107)
 shape(head,black,0,0,0,.211,.181,.173)
 shape(head,white,0,-.036,.153,.047,.107,.023,tip)
 const chin=shape(head,white,0,-.094,.136,.079,.042,.055)
 shape(head,0x451e29,0,-.081,.173,.05,.024,.017)
 shape(head,pink,0,-.035,.209,.026,.017,.013,tip).rotation.z=Math.PI
 shape(root,0xbc3826,0,.424,.076,.16,.044,.163)
 shape(root,0xffb83d,0,.389,.24,.033,.036,.018)
 for(const s of [-1,1]){
  shape(root,black,s*.132,.145,-.071,.097,.144,.153)
  shape(root,white,s*.153,.048,.021,.064,.045,.102)
  shape(root,black,s*.083,.194,.143,.056,.167,.066)
  toes.push(shape(root,white,s*.084,.053,.18,.063,.056,.086))
  const ear=group(head,s*.132,.116,0);ears.push(ear)
  shape(ear,black,0,.04,0,.108,.127,.074,tip)
  shape(ear,0xc07678,0,.055,.038,.067,.089,.038,tip)
  const eye=group(head,s*.089,.022,.149);eyes.push(eye);eye.rotation.y=s*.39
  shape(eye,0x9adb72,0,0,0,.046,.049,.021)
  shape(eye,0x090913,0,0,.014,.026,.044,.012)
  shape(eye,0xffffff,-.012,.019,.026,.009,.01,.004)
  shape(head,white,s*.039,-.058,.164,.059,.044,.043)
  for(let i=-1;i<=1;i++)shape(head,white,s*.147,-.06+i*.022,.184,.112,.0017,.002).rotation.z=s*i*.16
 }
 let joint=group(root,.077,.094,-.211)
 for(let i=0;i<13;i++){
  joint=group(joint,i?.056:0,0,0);tail.push(joint)
  shape(joint,i>10?white:black,.028,0,0,.055,.037,.037)
 }
 let pet=-10,voice=-10,bus,near=false
 function sing(purr){
  voice=elapsed
  if(!audio)return
  if(!bus){bus=audio.createGain();bus.gain.value=0;bus.connect(audio.destination)}
  const rate=audio.sampleRate,b=audio.createBuffer(1,rate*(purr?3.6:.71),rate),a=b.getChannelData(0)
  let phase=0
  for(let i=0;i<a.length;i++){
   const t=i/rate,u=t/.71,k=2*Math.PI
   phase+=k*(395+237*Math.sin(Math.PI*u**.72)-79*u+6*Math.sin(32*t))/rate
   if(u<1)a[i]=.116*Math.sin(Math.PI*u)**.7*(Math.sin(phase)+.47*Math.sin(2*phase)+.22*Math.sin(3*phase)*Math.sin(Math.PI*u)+.09*Math.sin(4*phase))
   if(purr&&t>.5){
    const v=t-.5,r=k*25*v+.65*Math.sin(v*5)
    a[i]+=.09*Math.sin(Math.PI*v/3.1)*(.68+.32*Math.cos(v*5))*(Math.sin(3*r)+.6*Math.sin(4*r)+.3*Math.sin(5*r))
   }
  }
  const source=audio.createBufferSource();source.buffer=b;source.connect(bus);source.start()
 }
 item(X,1.17,Z,'Pet Merlin',()=>{
  if(elapsed-pet<3.6)return
  pet=elapsed
  if(coord(p.x,p.z)!==houses[0]||Math.hypot(p.x-X,p.z-Z)>2.6)return
  sing(true);say('Merlin purrs.')
 })
 Object.assign(items.at(-1),{cat:true,homeOnly:true})
 function tick(dt){
  const dx=p.x-X,dz=p.z-Z,d=Math.hypot(dx,dz),t=elapsed
  root.visible=begun&&d<22
  const gain=begun?Math.max(0,1-d/6)**2:0
  if(bus)bus.gain.setTargetAtTime(gain,audio.currentTime,.045)
  if(d>4)near=false
  if(!root.visible)return
  if(!near&&d<2.1&&mode==='hud'){near=true;if(t-voice>9)sing(false)}
  const age=t-pet,happy=Math.max(0,Math.sin(Math.PI*Math.min(age/3.6,1)))
  const follow=typeof aimCat!=='undefined'&&aimCat?aimCat:p
  const angle=Math.atan2(follow.x-X,follow.z-Z)-root.rotation.y
  const look=Math.hypot(follow.x-X,follow.z-Z)<4?Math.max(-1,Math.min(1,Math.atan2(Math.sin(angle),Math.cos(angle)))):.26*Math.sin(t)
  head.rotation.y+=(look-head.rotation.y)*Math.min(1,dt*5)
  head.rotation.x=-.13-(d<4?.38:0)-happy*.21
  head.rotation.z=.065*Math.sin(t*1.6)+happy*.29*Math.sin(age*5)
  body.scale.y=.245+.005*Math.sin(t*3)
  chin.position.y=-.094-.026*Math.sin(Math.PI*Math.min(1,(t-voice)/.71))
  eyes.forEach((e,i)=>{
   e.scale.y=Math.max(.06,1-happy*1.6-Math.max(0,Math.cos(1.5*t))**80)
   ears[i].rotation.z=(i?1:-1)*(-.32-.29*Math.max(0,Math.cos(3*t+i))**24)
   toes[i].position.y=.053+happy*.034*(1+Math.sin(9*t+i*Math.PI))
  })
  tail.forEach((g,i)=>{g.rotation.y=-.19+.091*Math.sin(t*2-i*.29);g.rotation.z=i>8?.14+.08*Math.sin(t*3):0})
 }
 return {root,parts,tick,eyes}
}
