// PVC Village | Runtime extensions. Game units are metres.
// Lock state stays with the current session, including after a capture.
const village={master:false,manor:false,doors:[],keyMeshes:[],active:null,input:'',roarIn:0}
const stickInput={x:0,y:0,run:false}
const theme=new Audio('menu.mp3'),roar=new Audio('roar.mp3')
theme.loop=true;theme.volume=.48;roar.volume=.22
let userMuted=false,roarGain=null
function nowMusic(){
 if(mode!=='title'||userMuted||document.hidden){theme.pause();return}
 theme.play().then(()=>{if(mode!=='title'||userMuted)theme.pause()}).catch(()=>{})
}
theme.onplaying=()=>$('music').textContent='♫　Mute music'
theme.onpause=()=>$('music').textContent='♫　Play music'
$('music').onclick=()=>{userMuted=!theme.paused;nowMusic()}
function unlockSound(){
 if(!audio||roarGain||!audio.createMediaElementSource)return
 // GainNode also works on devices where media element volume is fixed.
 try{let channel=audio.createMediaElementSource(roar);roarGain=audio.createGain()
 channel.connect(roarGain).connect(audio.destination);roar.volume=1;roarGain.gain.value=0
 roar.play().then(()=>{if(!village.roaring){roar.pause();roar.currentTime=0}}).catch(()=>{})}catch{}
}
function stopRoar(){roar.pause();village.roaring=false;village.roarIn=0}
function roarTick(dt){
 if(enemy.patrolling||!enemy.root?.visible||!['Detect','Run','Reach'].includes(enemy.state))return
 let d=Math.hypot(enemy.root.position.x-p.x,enemy.root.position.z-p.z)
 const gain=.05+.83/(1+(d/9)**2)
 if(roarGain)roarGain.gain.setTargetAtTime(gain,audio.currentTime,.075)
 else roar.volume=gain
 if(typeof sendLive==="function"&&d>64){stopRoar();return}
 village.roarIn-=dt
 if(village.roarIn<=0){
  village.roaring=true;roar.currentTime=0;roar.play().catch(()=>{})
  village.roarIn=9+Math.random()*6
 }else if(village.roaring&&roar.paused&&!roar.ended&&!document.hidden)roar.play().catch(()=>{})
}
function tone(a,b,d,duration=.15){
 if(!audio)return
 let v=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 v.type='triangle';v.frequency.setValueAtTime(a,t);v.frequency.exponentialRampToValueAtTime(b,t+duration)
 g.gain.setValueAtTime(d,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);v.connect(g).connect(audio.destination);v.start(t);v.stop(t+duration)
}
function villageMode(m){
 resetStick();nowMusic()
 if(m==='title')roar.pause()
}
document.addEventListener('visibilitychange',()=>{nowMusic();if(document.hidden){roar.pause();resetStick();keys.clear()}})
let stickFinger=null
function resetStick(){
 stickFinger=null
 stickInput.x=stickInput.y=0;stickInput.run=false
 $('stick').firstElementChild.style.transform='';$('sprint').classList.remove('active')
}
function bindVillage(){
 const stick=$('stick')
 function drag(e){
 let r=stick.getBoundingClientRect(),x=(e.clientX-r.left-r.width*.5)/(.35*r.width),y=(e.clientY-r.top-r.height*.5)/(.35*r.height),l=Math.max(1,Math.hypot(x,y))
 const amount=Math.max(0,Math.min(1,(Math.hypot(x,y)-.12)/.88))/Math.max(.001,Math.hypot(x,y))
 stickInput.x=x*amount;stickInput.y=-y*amount
 stick.firstElementChild.style.transform='translate('+x/l*83+'%,'+y/l*83+'%)'
 }
 stick.onpointerdown=e=>{if(stickFinger!==null)return;stickFinger=e.pointerId;e.preventDefault();stick.setPointerCapture(e.pointerId);drag(e)}
 stick.onpointermove=e=>{if(stickFinger===e.pointerId&&stick.hasPointerCapture(e.pointerId))drag(e)}
 stick.onpointercancel=stick.onlostpointercapture=e=>{if(stickFinger!==e.pointerId)return;stickFinger=null;stickInput.x=stickInput.y=0;stick.firstElementChild.style.transform=''}
 $('sprint').onclick=()=>{stickInput.run=!stickInput.run;$('sprint').classList.toggle('active',stickInput.run)}
 for(let val of ['1','2','3','4','5','6','7','8','9','⌫','0','OK']){
 let b=document.createElement('button');b.textContent=val;b.onclick=()=>pad(val);$('buttons').appendChild(b)
 }
 nowMusic()
}
// Multiplayer integration: run these transitions on the host, pass all player
// positions to tickDoors and validate each actor's key/PIN on the host.
// All entrances face +Z. The interior release only exists in playable rooms.
const CLOSE_DELAY=3
function occupied(d,actor){
 return Math.abs(actor.x-d.x)<1.31&&Math.abs(actor.z-d.z)<.62&&actor.y<2.6
}
function insideRelease(d,actor){
 return (d.type==='cabin'||d.type==='manor'||d.spec?.interior)&&actor.z<d.z
}
function setDoor(d,open){
 if(typeof sendLive==='function')return sendLive({type:'door',i:village.doors.indexOf(d),open,pin:village.input})
 const heard=open!==d.open&&hearOrwell("door",d.x,d.z,d.type==="bunker"?48:34)
 d.open=open
 d.remaining=open?CLOSE_DELAY:0
 d.collider.disabled=open&&d.slide>.97
 return heard
}
function tickDoors(dt,players,onHeard){
 for(const d of village.doors){
  if(!d.open||d.slide<1)continue
  if(players.some(a=>occupied(d,a))){d.remaining=Math.max(d.remaining-dt,.6);continue}
  d.remaining-=dt
  if(d.remaining<=0){
   if(setDoor(d,false))onHeard?.(d)
   if(Math.hypot(p.x-d.x,p.z-d.z)<9)tone(80,37,.18,.26)
  }
 }
}
function villageFrame(dt){
 $('torch').hidden=!beam.intensity
 if(beam.intensity){
  // Project the grip away from the crosshair through the exact bezel center.
  const torch=$('torch'),box=torch.getBoundingClientRect()
  const dx=box.left+box.width*83/310-innerWidth/2
  const dy=box.top+box.width*80/310-innerHeight/2
  const angle=-Math.atan2(dx,dy)*180/Math.PI
  $('torchAxis').setAttribute('transform','translate(83 80) rotate('+angle+')')
  torch.style.transform='translate('+Math.sin(walkTime*.5)*3+'px,'+(Math.cos(walkTime)*2+Math.sin(elapsed*2))+'px)'
 }
 $('lightBtn').classList.toggle('active',beam.intensity>0)
 $('inventory').textContent=[shift.carried.size+' CARRIED',shift.saved.size+'/12 SAVED',village.master?'⚿ CABIN KEY':'',village.manor?'⚿ MANOR KEY':''].filter(Boolean).join('   ·   ')
 if(begun){roarTick(dt);if(typeof sendLive!=="function")tickDoors(dt,[p])}
 for(const d of village.doors){
  d.slide=T.MathUtils.clamp(d.slide+(d.open?1:-1)*dt*2.25,0,1)
  let offset=d.slide*d.slide*(3-2*d.slide)*2.01
  for(let part of d.parts){part.position.x=part.userData.homeX+offset;part.visible=d.slide<1}
  d.collider.disabled=d.slide>.97&&d.open
 }
 for(const obj of village.keyMeshes)obj.visible=!village[obj.userData.keyId]
}
// Steel doors use the same slider as the timber cabin doors. The static
// collision grid owns the threshold until the panel is fully retracted.
function panel(x,z,type,spec){
 const steel=type==='bunker'
 let d={x,z,type,spec,open:false,remaining:0,slide:0,parts:[],collider:block(x,1.29,z,1.86,2.59,.149)}
 function part(c,dx,y,dz,w,h,depth,g=cube){
 let o=new T.Mesh(g,mat(c));o.scale.set(w,h,depth);o.position.set(x+dx,y,z+dz);o.userData.homeX=x+dx;d.parts.push(o);scene.add(o);return o
 }
 part(steel?0x384341:boards,0,1.31,0,1.87,2.62,.117)
 for(let i of [-1,1]){
 for(let j of [-1,1])part(steel?iron:log,.827*j,1.31,.067*i,.09,2.6,.036)
 for(let y of [.145,1.115,2.461])part(steel?iron:log,0,y,.071*i,1.86,.104,.04)
 // Recessed panels, edge fasteners and a raised latch on both faces
 for(let sx of [-1,1]){
  for(let y of [.16,1.11,2.46])part(brass,sx*.825,y,.103*i,.045,.045,.026)
  if(!steel)for(let y of [.63,1.78]){
   const h=y<1?.73:1.09
   part(log,sx*.38,y,.073*i,.65,h,.033)
   part(boards,sx*.38,y,.096*i,.565,h-.095,.027)
  }
 }
 part(iron,-.63,1.29,.138*i,.16,.35,.052)
 part(brass,-.55,1.34,.18*i,.24,.055,.072)
 part(brass,-.63,1.21,.17*i,.037,.062,.02)
 }
 if(steel){
 for(let n=-3;n<=3;n++)part(n%2?0xd6a34f:iron,n*.208,.38,.072,.202,.19,.028)
 for(let n=0;n<8;n++){
  let a=n*pi/4
  part(0x9f492b,.246*Math.sin(a),1.09+.246*Math.cos(a),.163,.215,.039,.043).rotation.z=-a
  if(n%2===0)part(iron,.12*Math.sin(a),1.09+.12*Math.cos(a),.16,.044,.26,.05).rotation.z=-a
 }
 part(brass,0,1.09,.17,.12,.12,.079)
 part(iron,0,1.765,.096,1.05,.43,.079)
 for(let n=-2;n<=2;n++)part(0x696659,.174*n,1.765,.141,.044,.38,.027)
 box(iron,x+1.32,1.39,z+.248,.44,.662,.157)
 box(new T.MeshBasicMaterial({color:0xdf6941}),x+1.32,1.582,z+.339,.321,.095,.015)
 for(let n=0;n<9;n++)box(cream,x+1.32+(n%3-1)*.095,1.446-Math.floor(n/3)*.112,z+.34,.062,.077,.014)
 }
 village.doors.push(d)
 const action=()=>useDoor(d),label=()=>d.open?'Close door · '+Math.ceil(d.remaining)+'s':insideRelease(d,p)?'Open from inside':steel?(spec.pin?'Use keypad':'Sealed bunker'):type==='manor'?(village.manor?'Use manor key':'Locked · Manor key required'):type==='cabin'?(village.master?'Use cabin key':'Locked · Cabin key required'):'Open door'
 item(x,1.49,z,label,action);items.at(-1).door=d
 if(steel){item(x+1.32,1.42,z+.33,label,action);items.at(-1).door=d}
 return d
}
function useDoor(d){
 if(!d.open&&!insideRelease(d,p)&&d.type==='manor'&&!village.manor){tone(118,51,.15);say('Find the manor key in Bunker 02');return}
 if(d.open&&occupied(d,p)){say('Step away from the door');return}
 if(!d.open&&!insideRelease(d,p)&&d.type==='cabin'&&!village.master){tone(122,52,.15);say('Find the cabin key in Bunker 01');return}
 if(!d.open&&!insideRelease(d,p)&&d.type==='bunker'){
 if(!d.spec.pin){say('Sealed · No power');tone(100,64,.14);return}
 village.active=d;village.input='';$('station').textContent=d.spec.name+' / ACCESS'
 $('response').textContent='Enter '+d.spec.pin.length+' digits';refreshPad();modeTo('keypad');return
 }
 setDoor(d,!d.open);tone(d.open?190:80,d.open?57:37,.18,.42)
}
function refreshPad(){$('access').textContent=village.input.padEnd(village.active.spec.pin.length,'_')}
function pad(v){
 if(mode!=='keypad')return
 let d=village.active
 if(v==='Escape'){play();return}
 if(v==='Backspace'||v==='⌫')village.input=village.input.slice(0,-1)
 else if(v==='OK'||v==='Enter'){
 if(village.input===d.spec.pin){
 setDoor(d,true);village.input="";village.active=null;tone(438,880,.095,.37);play()
 say(d.spec.interior?'Access granted':'Access granted · Passage under construction');return
 }
 village.input='';$('response').textContent='Access denied · Try again';tone(125,70,.19,.32)
 }else if(/^\d$/.test(v)&&village.input.length<d.spec.pin.length){village.input+=v;tone(460,600,.044,.072)}
 refreshPad()
}
function bones(x,z,angle){
 const ivory=0xc2b99d
 function pt(a,y,c){return [x+a*Math.cos(angle)+c*Math.sin(angle),y,z+c*Math.cos(angle)-a*Math.sin(angle)]}
 function limb(a,b,w=.046){rod(ivory,pt(...a),pt(...b),w)}
 function lump(c,u,y,v,w,h,d){add(stone,c,...pt(u,y,v),w,h,d,angle)}
 lump(ivory,0,.146,-.804,.282,.29,.331);lump(ivory,0,.099,-.648,.184,.135,.125)
 for(let i of [-1,1]){
 lump(0x231f1b,.058*i,.257,-.764,.074,.03,.092)
 limb([0,.104,-.571],[i*.235,.092,-.532])
 limb([i*.228,.089,-.53],[i*.366,.075,-.153])
 limb([i*.366,.075,-.153],[i*.514,.054,.12],.033)
 for(let k=0;k<5;k++)limb([i*.51,.053,.114],[i*(.441+k*.042),.03,.26],.015)
 lump(ivory,i*.093,.088,.006,.19,.143,.203)
 limb([i*.112,.1,.072],[i*.174,.079,.516],.069)
 limb([i*.174,.079,.516],[i*.265,.058,.975],.054)
 limb([i*.265,.058,.975],[i*.31,.045,1.115],.079)
 for(let j=0;j<7;j++){
 let a=-.522+j*.055,w=.171-.005*j
 limb([0,.102,a],[w*i,.154,a+.017],.025)
 limb([w*i,.154,a+.017],[.064*i,.228,a+.048],.023)
 }}
 limb([0,.1,-.64],[0,.09,.04],.069)
 shadow(x,z,2,3)
}
function buildVillage(){
 manorClue()
 for(const [j,h] of houses.entries())panel(h.X,h.Z+h.D,h.levels>1?'manor':j?'cabin':'lodge')
 for(let b of bunkers){
 let {x,z}=b
 {
 // Windowless concrete vault. The unreleased bunkers terminate at a bulkhead.
 for(let i of [-1,1]){
 post(rock,x+i*4.38,1.75,z-4.4,.49,3.5,9.21)
 post(rock,x+i*2.75,1.75,z,3.57,3.5,.42)
 for(let j=0;j<3;j++)post(rock,x+i*4.76,1.31,z-1.2-j*2.96,.55,2.62,.8)
 }
 post(rock,x,1.75,z-8.84,9.27,3.5,.37)
 box(rock,x,3.51,z-4.35,9.79,.46,9.86)
 box(rock,x,3.05,z,2.06,.9,.42)
 box(iron,x,-.05,z-4.45,8.3,.13,8.91)
 for(let j=-1;j<=1;j++)box(iron,x+j*2.72,3.19,z-4.45,.125,.209,8.92)
 }
 if(!b.interior)post(iron,x,1.444,z-.425,2.1,2.9,.15)
 box(iron,x,2.878,z+.146,2.31,.555,.212)
 flat(label(b.name),x,2.888,z+.27,2.24,.434,0,0,true)
 box(light,x,3.223,z+.265,.55,.088,.18)
 let l=new T.PointLight(0xff602a,12,6,1.8);l.position.set(x,2.76,z+1);points.push(l);scene.add(l)
 panel(x,z,'bunker',b)
 if(!b.interior)continue
 if(b===bunkers[2]){
 table(x,z-6.85,2.83,1.22)
 bones(x-2,z-4,-.32)
 box(light,x,3,z-5,.97,.09,.22)
 const lamp=new T.PointLight(0xffbb70,25,8);lamp.position.set(x,2.45,z-5);scene.add(lamp);points.push(lamp)
 continue
 }
 if(!b.tunnel){
 const stain=tex(512,256,(c,w,h)=>{
 grain(c,w,h,'#998879',4600,7);c.fillStyle='#6a0706';c.fillRect(156,19,200,7)
 for(let k=0;k<115;k++){c.beginPath();c.arc(55+rand()*390,20+rand()*199,rand()**4*6,0,TAU);c.fill()}
 c.font='bold 145px monospace';c.textAlign='center';c.fillText('0_70',256,172)
 for(let X of [104,133,155,210,291,372,404])c.fillRect(X,158,3,rand()*64)
 })
 flat(stain,x-2.661,1.58,z+.228,2.59,1.31,0,0,true)
 item(x-2.67,1.55,z+.27,'Inspect blood writing',()=>say('0_70   ·   Four digits'))
 }
 const keyId=b.tunnel?"manor":"master",keyName=b.tunnel?"Manor key":"Cabin key"
 table(x,z-6.85,2.83,1.22)
 flat(label(keyName.toUpperCase()),x,1.44,z-7.26,1.28,.26,0,0,true)
 for(let j=0;j<2;j++)post(iron,x+.55*(2*j-1),1.16,z-7.28,.051,.62,.051)
 const keyMat=new T.MeshBasicMaterial({color:b.tunnel?0x8de3ff:0xffd464})
 function keyPart(g,dx,w,h,d){
 const o=new T.Mesh(g,keyMat);o.scale.set(w,h,d);o.position.set(x+dx,.986,z-6.586);scene.add(o);o.userData.keyId=keyId;village.keyMeshes.push(o);return o}
 keyPart(new T.TorusGeometry(.1,.025,7,18),-.199,1,1,1).rotation.x=-Math.PI/2
 keyPart(cube,.052,.337,.058,.048)
 for(let dx of [.126,.2])keyPart(cube,dx,.044,.056,.128).position.z+=.04
 item(x,1.106,z-6.51,'Take '+keyName.toLowerCase(),()=>{
 if(village[keyId]||vault(p.x,p.z)!==b||Math.hypot(p.x-x,p.z-z+6.51)>2.6)return
 if(typeof sendLive==="function")sendLive({type:"key"});else village[keyId]=true;tone(433,1050,.16,.37);say(keyName+' acquired · '+(b.tunnel?'Return to the manor':'Use at cabin doors'))
 });items.at(-1).keyItem=keyId
 if(!b.tunnel){bones(x-1.9,z-4.49,.27);bones(x+2.32,z-2.31,-.93);bones(x+2.52,z-6.66,2.81)}
 else{
 for(let side of [-1,1])for(let n=0;n<3;n++)box(iron,x+side*3.86,2.65+n*.15,z-4.4,.13,.13,8.4)
 flat(label('RAILWAY   /   09'),x,2.22,z-8.62,3,.59,0,0,true)
 }
 for(let j=0;j<3;j++){
 box(iron,x-3.52,1.17,z-7.65+1.09*j,1.02,2.324,1,true)
 for(let k=0;k<4;k++)box(0x0a0b09,x-2.996,1.92-k*.086,z-7.65+1.09*j,.026,.044,.71)
 }
 for(let j=0;j<2;j++){box(light,x,3.05,z-2.1-j*4.2,1.6,.089,.146)
 let l=new T.PointLight(j?0xffbf6d:0xb2cbc8,22,7,1.65);l.position.set(x,2.71,z-2.1-j*4.2);points.push(l);scene.add(l)}
 }
}

// A seated skeleton against the north wall, beside the top stair landing.
function manorClue(){
 const [_,X,Z]=sites[4],x=X+2.99,y=6.7,z=Z-6.53,bone=0xd4c8a7
 function pt(a,b,c){return [x+a,y+b,z+c]}
 function limb(a,b,w=.052){rod(bone,pt(...a),pt(...b),w)}
 function joint(a,b,c,w=.086,h=w,d=w,m=bone){add(stone,m,...pt(a,b,c),w,h,d)}
 joint(0,1.09,0,.308,.338,.289)
 joint(.025,.943,.036,.194,.135,.196)
 limb([0,.139,.1],[0,.96,0],.078)
 for(const i of [-1,1]){
  joint(.067*i+.034,1.098,.121,.085,.088,.051,0x170e09)
  joint(.121*i,.15,.1,.232,.169,.174)
  limb([.11*i,.16,.1],[.26*i,.31,.52],.078)
  limb([.26*i,.31,.52],[.31*i,.067,.973],.058)
  limb([.31*i,.067,.973],[.37*i,.066,1.16],.096)
  limb([0,.841,0],[.23*i,.807,.02])
  for(let k=0;k<7;k++){
   let h=.772-.052*k,w=.189-k*.006
   limb([0,h,0],[w*i,h-.02,.085],.025)
   limb([w*i,h-.02,.085],[.041*i,h-.047,.19],.026)
  }
 }
 joint(.033,1.036,.135,.033,.038,.028,0x201710)
 limb([-.23,.81,.02],[-.344,.461,.077]);limb([-.344,.461,.077],[-.23,.305,.465])
 limb([.23,.81,.02],[.535,1.035,.04],.061)
 limb([.535,1.035,.04],[.757,1.375,.011],.042)
 joint(.786,1.412,.014,.118,.125,.087)
 limb([.801,1.445,.02],[.964,1.599,0],.028)
 for(let i=0;i<4;i++)limb([.805,1.408-i*.019,.024],[.86,1.442-i*.024,.064],.019)
 const blood=tex(1024,450,c=>{
  c.textAlign='center';c.font='bold 215px monospace'
  for(let i=0;i<6;i++){
   let u=120+154*i,v=255+13*Math.sin(i*4)
   c.fillStyle='#97170f';c.fillText(bunkers[2].pin[i],u,v)
   for(let k=0;k<3;k++)c.fillRect(u-35+32*k,v-23,4+k,38+(i*57+k*29)%100)
   for(let k=0;k<33;k++){c.beginPath();c.arc(u+Math.sin(k*11)*84,65+(k*67+i*34)%260,1+k%5,0,TAU);c.fill()}
  }
 })
 const mark=flat(blood,X+4.99,y+1.73,Z-6.849,2.22,.98,0,0,true)
 mark.material.alphaTest=.45;mark.material.side=T.FrontSide
 let l=new T.PointLight(0xffc792,6,4);l.position.set(X+4,y+2.21,Z-5.48);points.push(l);scene.add(l)
 item(X+4.99,y+1.73,Z-6.79,'Inspect blood writing',()=>readNote('Bunker 03',bunkers[2].pin))
 items.at(-1).canRead=()=>p.y>6.6&&coord(p.x,p.z)?.name==='Manor'
}
