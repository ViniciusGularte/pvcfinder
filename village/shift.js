// Inventory belongs to this player, never to shared scene geometry.
const shift={carried:new Set(),saved:new Set(),nick:'Guest',code:'',nonce:'',pose:0,time:0,parts:[],records:[]}
const plant={x:268,z:182}
function inPlant(x,z){return Math.abs(x-268)<16&&Math.abs(z-182)<16}
function factory(){
 const X=268,Z=182
 const steel=0x586260,patina=0x365856,rust=0x8a4728
 const slab=surface(0xb4bcaf,tex(256,256,(c,w,h)=>{
  grain(c,w,h,'#adb4a9',4200,16)
  for(let n=0;n<256;n+=32){c.fillStyle='#32464177';c.fillRect(n,0,2,256);c.fillRect(0,n,256,2)}
 }),{side:T.DoubleSide})
 function B(m,x,y,z,w,h,d,solid=false){box(m,X+x,y,Z+z,w,h,d,solid)}
 function pipe(x,y,a,b,r,m=steel){rod(m,[X+x,y,Z+a],[X+x,y,Z+b],r)}
 function plate(t,x,y,z,w){flat(label(t),X+x,y,Z+z,w,w*.195,0,0,true)}
 function lamp(x,z,color){
  B(iron,x,5.4,z,3.3,.17,.64)
  B(new T.MeshBasicMaterial({color}),x,5.28,z,2.97,.095,.29)
  for(let i of [-1,1])B(iron,x+i*1.34,6.4,z,.038,2,.038)
  let l=new T.PointLight(color,56,14,1.68);l.position.set(X+x,4.91,Z+z);l.factory=true;points.push(l);scene.add(l)
 }
 B(steel,0,-.047,0,32,.14,32)
 B(roof,0,7.64,0,33,.31,33)
 B(rock,0,3.8,-16,32,7.6,.4,true)
 for(let i of [-1,1]){
  B(rock,i*16,3.8,0,.42,7.6,32,true)
  B(rock,i*9.5,3.8,16,13,7.6,.46,true)
  B(patina,i*9.5,1.21,16.25,13,2.42,.068)
  for(let j=-15;j<=15;j+=3)B(slab,i*15.72,1.55,j,.09,3.1,3)
  for(let j=-14;j<=14;j+=4){
   B(iron,i*15.66,3.7,j,.22,7.4,.3)
   B(iron,0,7.24,j,32,.25,.16)
   B(0x263d49,i*15.74,5.41,j+1.73,.12,1.66,3.12)
   for(let k=0;k<4;k++)B(steel,i*15.6,5.41,j+.43+k*.8,.12,1.68,.06)
  }
  for(let k=0;k<3;k++)pipe(i*(12+k*.39),6.69,-15.6,15.6,.28,k===1?rust:steel)
  for(let z of [-9,2,11]){
   B(patina,i*5.6,3.6,z,.42,7.2,.42,true)
   B(rust,i*5.6,.7,z,.57,1.4,.57,true)
   B(0xc29544,i*2.18,.033,z, .096,.021,7)
  }
  B(steel,i*3.13,2.55,16.3,.23,5.1,.2,true)
  B(iron,i*2.58,.53,17.12,.22,1.06,.22,true)
  B(0xe0a643,i*2.58,.82,17.12,.24,.21,.24)
 }
 B(rock,0,6.28,16,6,2.56,.47)
 for(let k=0;k<10;k++)B(steel,0,4.19+.17*k,16.27,6,.15,.095)
 plate('BLACKWOOD  /  MEAT WORKS',0,6.44,16.4,8.2)
 plate('COLD STORAGE',-9,3.37,16.3,4)
 plate('LOADING BAY',9,3.37,16.3,4)
 lamp(0,16.92,0xffb66b);lamp(-9,5,0x9ae1e2);lamp(8,-7,0xb1dfef);lamp(0,-12,0xff7455)
 // Stock room, freezer banks and inspection windows.
 for(let i of [-1,1]){
  B(slab,i*9.3,2.21,-4,13.1,4.42,.25,true)
  B(patina,i*9.3,.6,-3.85,13.1,1.2,.06)
  for(let x of [5,9,13]){
   B(iron,i*x,2.53,-3.83,3,1.39,.08)
   B(0x2e4548,i*x,2.53,-3.77,2.77,1.16,.064)
   B(steel,i*x,2.53,-3.7,.073,1.23,.074)
  }
  for(let j=0;j<4;j++){
   let x=i*(3.82+j*3.3)
   B(iron,x,1.95,-15,3.12,3.9,1.37,true)
   B(steel,x,1.85,-14.22,2.89,3.49,.2)
   for(let n=0;n<5;n++)B(iron,x,3.34-n*.093,-14.1,2.43,.035,.039)
   B(brass,x-1,1.52,-14.02,.093,.66,.13)
   plate('F 0'+(j+1+(i>0?4:0)),x,2.21,-14.09,1.12)
  }
 }
 plate('FREEZER  02',0,4.31,-3.67,3.4)
 B(iron,0,4.32,-4,5.67,.94,.34)
 for(let x of [-12,-8]){
  pipe(x,4.36,-2,13,.145,iron)
  for(let j=0;j<7;j++){
   let z=12-j*2.15
   B(steel,x,5.71,z,.05,2.74,.05)
   B(iron,x,3.59,z,.042,1.57,.042)
   for(let k=0;k<7;k++){
    const pt=a=>[X+x-.13*Math.cos(a*.49),2.8-.13*Math.sin(a*.49),Z+z]
    rod(steel,pt(k),pt(k+1),.036)
   }
   if((j+(x===-12?1:0))%3===0){
    add(stone,0x66362c,X+x,1.94,Z+z,.78,1.68,.69)
    for(let h of [1.54,2.23])B(cream,x,h,z,.693,.046,.56)
    block(X+x,1.73,Z+z,.72,1.96,.72)
   }
  }
 }
 for(let z of [1,8]){
  B(iron,10,1,z,7.8,.3,1.46,true)
  block(X+10,.6,Z+z,7.8,1.16,1.46)
  for(let j=-7;j<=7;j++)add(pole,steel,X+10+j*.48,1.15,Z+z,.228,1.31,.228,0,pi/2)
  for(let i of [-1,1])B(steel,10+3.55*i,.51,z,.21,1.02,1.28)
 }
 for(let i=0;i<5;i++)for(let j=0;j<1+i%3;j++){
  let x=-13+i*1.35
  B(boards,x,.56+j*1.12,-9,1.31,1.1,1.6,true)
  for(let side of [-1,1])B(iron,x+side*.45,.56+j*1.12,-9,.088,1.13,1.65)
 }
 for(let k=0;k<19;k++)B(iron,0,.036,10-k*.178,2,.024,.087)
 plate('DISPATCH',10,2.61,-3.61,2.65)
 for(let j=0;j<5;j++)B(steel,14,1+j*.28,14,2.21,.14,.45)
}
// Each game client owns its own copies. No global removal or shared storage.
function ownsCard(id){return shift.carried.has(id)||shift.saved.has(id)}
function takeCard(id){
 const rec=shift.records.find(r=>r.id===id)
 if(!rec||ownsCard(id))return
 if(typeof sendLive==='function')return sendLive({type:'card',i:id})
 shift.carried.add(id);rec.mesh.visible=false
 cardSignal(id);playCardWhisper();tone(420,740,.085,.17)
 say('Card '+String(id+1).padStart(2,'0')+' · Deposit at the lodge PC')
}
function loseCards(){
 const lost=shift.carried.size
 for(const r of shift.records)if(shift.carried.has(r.id))r.mesh.visible=true
 shift.carried.clear()
 $('loss').textContent=(lost?'Lost '+lost+' card'+(lost===1?'':'s')+' · ':'')+shift.saved.size+'/12 saved · Returning to the lodge'
}
function depositCards(){
 if(mode!=='desktop'||!inBedroom()||!shift.carried.size)return
 if(typeof sendLive==='function')return sendLive({type:'deposit'})
 for(const id of shift.carried)shift.saved.add(id)
 shift.carried.clear();tone(540,1080,.15,.23)
 openPC(true)
}
function cardMesh(id,x,y,z){
 const face=tex(512,320,c=>{
  if(id>=1&&id<=3){c.fillStyle='#152429';c.fillRect(0,0,512,320)}else grain(c,512,320,'#152429',760,2)
  c.fillStyle='#eea858';c.fillRect(0,0,512,64)
  c.fillStyle='#112029';c.font='bold 31px monospace';c.fillText('PVC   /   BLACKWOOD',24,43)
  c.fillStyle='#eddbab';c.fillRect(32,100,107,80)
  c.fillStyle='#876332'
  for(let j=1;j<4;j++)c.fillRect(32,100+j*20,107,3)
  for(let j of [61,108])c.fillRect(j,100,3,80)
  c.fillStyle='#e2ebdf';c.font='bold 117px monospace';c.fillText(String(id+1).padStart(2,'0'),333,194)
  c.font='bold 24px monospace';c.fillText('DATA CARD',32,224)
  for(let i=0;i<83;i++)c.fillRect(32+i*5.4,255,(i*7+id)%4+1,35)
 })
 const mesh=new T.Mesh(cube,new T.MeshBasicMaterial({map:face}))
 mesh.scale.set(.54,.3375,.022);mesh.position.set(x,y+.012,z);mesh.rotation.set(-pi/2,id%2?.12:-.1,0,'YXZ')
 scene.add(mesh);return mesh
}
function archives(){
 // Cabin cards and wall clues are independent.
 const spots=[
 ['Lodge',-3.6,174.33,1.14],['Pines',-205.22,92.24,.92],['Quarry',-139.22,-96.76,.92],['Marsh',223.78,110.24,.92],
 ['Bunker 01',-30,173.31,.92],['Bunker 02',68.5,tz-10.1,.92],['Bunker 03',-272,-52.66,.92],
 ['Manor',81,-97.63,4.27],['Farm',132,142,.92],['Railway',-111,tz+2.82,.92],
 ['Fire Lookout',-72,191.22,8.12],['Freezer',268,170,.92]]
 spots.forEach(([name,x,z,y],id)=>{
  if(id>=1&&id<=3){
   const note=items.find(o=>o.x===sites[id][1]&&o.label==='Cabin card')
   const inside=note.canRead
   note.card=id;note.label='Collect card 0'+(id+1)
   note.canRead=()=>inside()&&!ownsCard(id)
   note.act=()=>{if(note.canRead()){takeCard(id)}}
   shift.records.push({id,name,x:note.x,y:note.y,z:note.z,mesh:cardMesh(id,note.x,.912,note.z)})
   return
  }
  if(id>=7){
   const base=id===7?3.35:id===10?lookout.h:0
   box(boards,x,base+.456,z-.09,1.48,.9,.85,true)
   for(const i of [-1,1])box(iron,x+i*.54,base+.46,z-.09,.07,.91,.87)
  }
  const mesh=cardMesh(id,x,y,z)
  const rec={mesh,id,name,x,z,y}
  shift.records.push(rec)
  item(x,y+.085,z,'Collect card '+String(id+1).padStart(2,'0'),()=>{if(canCollect(rec))takeCard(id)})
  items.at(-1).canRead=()=>canCollect(rec)
  items.at(-1).card=id
 })
}
function canCollect(r){
 if(ownsCard(r.id)||Math.hypot(p.x-r.x,p.z-r.z)>1.85||Math.abs(p.y+.92-r.y)>.36)return false
 return r.id<8?coord(p.x,p.z)?.name.toLowerCase()===r.name.toLowerCase():true
}
function startShift(){
 const nick=$('nick').value.trim()
 if(nick&&!/^[A-Za-z0-9_]{1,16}$/.test(nick)){
  $('nickHelp').textContent='Use up to 16 letters, numbers or underscores.';return
 }
 shift.nick=nick||'Guest'
 shift.nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 buildAvatar(nick)
 if(typeof joinVillage==='function')joinVillage(nick)
 $('nick').blur();play()
}
async function getReward(){
 if(shift.saved.size!==12)return ''
 if(typeof sendLive==='function')return shift.code
 if(!shift.code){
  const bytes=new TextEncoder().encode(['PVC1',shift.nick.toLowerCase(),shift.nonce,...Array.from(shift.saved).sort((a,b)=>a-b)].join('|'))
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  shift.code='PVC-'+Array.from(digest.slice(0,10),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase().match(/.{4}/g).join('-')
 }
 return shift.code
}
async function openPC(deposited=false){
 modeTo('desktop')
 const n=shift.carried.size
 $('who').textContent=shift.nick+'  /  '+shift.saved.size+' of 12 saved'
 $('deposit').disabled=!n
 $('deposit').textContent=n?'Deposit '+n+' card'+(n===1?'':'s'):'No cards to deposit'
 $('files').replaceChildren(...shift.records.map(r=>{
  const cell=document.createElement('div')
  const state=shift.saved.has(r.id)?'Saved':shift.carried.has(r.id)?'Carried':'Missing'
  cell.className=state
  cell.textContent=String(r.id+1).padStart(2,'0')+'  '+r.name
  const badge=document.createElement('span');badge.textContent=state;cell.appendChild(badge)
  return cell
 }))
 $('reward').textContent=deposited===true?'Cards saved for this session.':'Deposit all 12 cards to unlock the code.'
 $('claim').hidden=true
 $('copyCode').hidden=true
 if(shift.saved.size===12){
  try{
   const code=await getReward()
   if(code){
    $('reward').textContent=code
    $('claim').hidden=false
    $('copyCode').hidden=false
   }
  }
  catch{$('reward').textContent='Use HTTPS or localhost to generate your code.'}
 }
}
function closePC(){play()}
$('copyCode').onclick=async()=>{
 try{await navigator.clipboard.writeText(shift.code);$('copyCode').textContent='Copied'}
 catch{const r=document.createRange();r.selectNodeContents($('reward'));getSelection().removeAllRanges();getSelection().addRange(r)}
}
const skinCache=new Map()
function loadSkin(nick){
 const key=nick.toLowerCase()
 if(skinCache.has(key))return skinCache.get(key)
 const pending=(async()=>{
  for(const prefix of ['/api/skin/?name=','https://minotar.net/skin/']){
   try{
    const res=await fetch(prefix+encodeURIComponent(key),{
     referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)
    })
    if(!res.ok)continue
    const im=await createImageBitmap(await res.blob())
    if(im.width===64&&(im.height===64||im.height===32))return im
    im.close()
   }catch{ /* Try the next provider. */ }
  }
  skinCache.delete(key)
  return null
 })()
 if(skinCache.size>=32)skinCache.delete(skinCache.keys().next().value)
 skinCache.set(key,pending)
 return pending
}

function setupSkinPreview(){
 const input=$('nick'),help=$('nickHelp'),initial=help.textContent
 let timer
 input.addEventListener('input',()=>{
  clearTimeout(timer)
  input.style.backgroundImage=''
  help.textContent=initial
  const nick=input.value.trim()
  if(!/^\w{1,16}$/.test(nick))return
  timer=setTimeout(async()=>{
   help.textContent='Loading skin…'
   const im=await loadSkin(nick)
   if(input.value.trim()!==nick)return
   if(!im){help.textContent='Skin unavailable · Local outfit';return}
   const face=document.createElement('canvas')
   face.width=face.height=24
   const ctx=face.getContext('2d')
   ctx.imageSmoothingEnabled=false
   for(const x of [8,40])ctx.drawImage(im,x,8,8,8,0,0,24,24)
   input.style.backgroundImage='url('+face.toDataURL()+')'
   help.textContent='Skin loaded · Single player'
  },500)
 })
}
setupSkinPreview()

function buildAvatar(nick,rig=shift,skin=null,remote=false){
 const model=rig.model=new T.Group();scene.add(model);model.visible=false
 const map=tex(64,64,c=>{
  c.fillStyle='#20282d';c.fillRect(0,0,64,64)
  c.fillStyle='#ae582c';c.fillRect(0,0,32,16)
  c.fillStyle='#1d2428';c.fillRect(8,10,8,5)
  c.fillStyle='#ffbb59';c.fillRect(9,11,2,1);c.fillRect(13,11,2,1)
  c.fillStyle='#78442a';c.fillRect(16,16,24,16)
  c.fillStyle='#d5984b';c.fillRect(20,23,8,2)
 })
 map.magFilter=map.minFilter=T.NearestFilter
 if(skin){skin(map.image.getContext("2d"));map.needsUpdate=true}
 const cloth=skin?new T.MeshLambertMaterial({map}):new T.MeshBasicMaterial({map,alphaTest:.45})
 const px=.056
 function limb(u,v,w,h,d,x,y,offset){
  const pivot=new T.Group();pivot.position.set(x*px,y*px,0);model.add(pivot)
  const geo=new T.BoxGeometry(w*px,h*px,d*px)
  const uv=geo.attributes.uv
  const faces=[[u+d+w,v+d,d,h],[u,v+d,d,h],[u+d,v,w,d],[u+d+w,v,w,d],[u+d,v+d,w,h],[u+d+w+d,v+d,w,h]]
  faces.forEach(([a,b,c,e],i)=>{for(let k=0;k<4;k++)uv.setXY(i*4+k,(a+(k%2)*c)/64,1-(b+Math.floor(k/2)*e)/64)})
  const obj=new T.Mesh(geo,cloth);obj.position.y=offset*px;pivot.add(obj);rig.parts.push(obj);return pivot
 }
 rig.head=limb(0,0,8,8,8,0,24,4)
 rig.body=limb(16,16,8,12,4,0,12,6)
 rig.right=limb(40,16,4,12,4,-6,23,-5)
 rig.left=limb(32,48,4,12,4,6,23,-5)
 rig.rleg=limb(0,16,4,12,4,-2,12,-6)
 rig.lleg=limb(16,48,4,12,4,2,12,-6)
 if(skin)return rig
 if(!remote){const fill=new T.PointLight(0xffdfb1,4,4);fill.position.set(0,1.2,1.4);model.add(fill)}
 if(!nick)return
 loadSkin(nick).then(im=>{
  if(!im){
   if(!remote)say('Skin unavailable · Using local outfit')
   return
  }
  const c=map.image.getContext('2d');c.imageSmoothingEnabled=false
  c.clearRect(0,0,64,64);c.drawImage(im,0,0,64,im.width===im.height?64:32)
  const layer=(x,y,w,h,a,b)=>c.drawImage(map.image,x,y,w,h,a,b,w,h)
  layer(32,0,32,16,0,0)
  if(im.width===im.height){
   layer(0,32,16,16,0,16);layer(16,32,24,16,16,16);layer(40,32,16,16,40,16)
   layer(0,48,16,16,16,48);layer(48,48,16,16,32,48)
  }else{layer(0,16,16,16,16,48);layer(40,16,16,16,32,48)}
  map.userData.refreshPrint=true;map.needsUpdate=true
 })
}
function gesture(n){
 if(mode!=='hud'||!shift.model||sitting)return
 shift.pose=n;shift.time=0
}
function animatePose(dt){
 const s=shift
 if(!s.model)return
 if(mode!=='hud'||sitting||s.time>=2.55)s.pose=0
 s.model.visible=!!s.pose
 $('cross').hidden=!!s.pose
 if(!s.pose)return
 s.time+=dt
 const q=s.model;q.position.copy(p);q.rotation.set(0,0,0)
 poseAvatar(s)
 // Choose a clear camera ray in front of the avatar, even beside a wall.
 let best=0,angle=yaw+pi
 for(let j=0;j<12;j++){
  let dir=yaw+pi+(j%2?1:-1)*Math.ceil(j/2)*pi/6,l=.2
  while(l<2.75&&possible(p.x+Math.sin(dir)*l,p.z+Math.cos(dir)*l,p.y))l+=.12
  if(l>best){best=l;angle=dir}
  if(best>=2.75)break
 }
 q.rotation.y=angle
 camera.position.set(p.x+Math.sin(angle)*(best-.14),p.y+1.27,p.z+Math.cos(angle)*(best-.14))
 camera.lookAt(p.x,p.y+1.02,p.z)
 $('torch').hidden=true;$('hint').textContent=shift.nick
}
// A page restored from back-forward cache starts a new session too.
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})

// Fire lookout on the Pines road. One shared walk surface for both actors.
// Coordinates are measured from the centre of the upper deck.
const lookout={x:-72,z:193,h:7.2}
function lookoutFloor(x,z){
 const a=Math.abs(x-lookout.x),b=z-lookout.z
 if(a<=3.5&&Math.abs(b)<=3.5)return 7.2
 if(a<=1.42&&b>=3.5&&b<=16.1)return (16.1-b)*7.2/12.6
 return 0
}
function buildLookout(){
 const {x:X,z:Z,h:H}=lookout
 const B=(m,x,y,z,w,h,d,solid=false)=>box(m,X+x,y,Z+z,w,h,d,solid)
 const beam=(a,b,w,m=log)=>rod(m,[X+a[0],a[1],Z+a[2]],[X+b[0],b[1],Z+b[2]],w)
 const timber=surface(0x95664a,wood),cap=0x3b4a40
 // Planked storage base and diagonal trestles below the deck.
 B(boards,0,1.32,0,6.85,2.64,6.85,true)
 for(let j=-3;j<=3;j++)B(log,j,1.32,3.45,.083,2.64,.09)
 for(let i of [-1,1]){
  for(let j of [-1,1]){
   B(log,i*3.2,5.58,j*3.2,.31,11.16,.31,true)
   B(rock,i*3.2,.29,j*3.2,.61,.58,.61,true)
   beam([i*3.16,2.63,j*3.2],[-i*3.16,6.91,j*3.2],.19,timber)
   beam([i*3.2,2.63,j*3.16],[i*3.2,6.91,-j*3.16],.19,timber)
  }
  B(log,0,H-.32,i*3.22,7.28,.38,.31)
  B(log,i*3.23,H-.32,0,.31,.38,7.21)
  for(let n=-3;n<=3;n++){
   B(log,i*3.4,H+.6,n,.105,1.2,.105)
   if(Math.abs(n)>=2)B(log,n,H+.6,i*3.4,.105,1.2,.105)
  }
  for(let y of [.45,1.12]){
   B(timber,i*3.42,H+y,0,.16,.147,6.99,true)
   B(timber,0,H+y,-3.42,6.93,.147,.16,true)
   B(timber,i*2.41,H+y,3.42,2.09,.147,.16,true)
  }
  // Sloping stringers, handrails and solid supports.
  for(let y of [-.23,.53,1.07])beam([i*1.36,H+y,3.5],[i*1.36,y,16.1],y<0?.24:.106,y<0?log:timber)
  for(let n=0;n<=12;n++){
   const z=3.5+n*1.05,y=H-n*.6
   B(log,i*1.36,(y+1.1)/2,z,.126,y+1.1,.126,true)
   if(n<12)block(X+i*1.36,(y+1.05)/2,Z+z+.525,.134,y+1.05,1.05)
   if(n%3===0&&n<10)beam([i*1.36,.13,z],[i*1.36,y-2.08,z+3.15],.148)
  }
  box(roof,X+i*1.98,H+4.17,Z,4.25,.195,8.03,false,0,0,-i*.26)
  B(log,0,H+3.66,i*3.21,7.55,.21,.18)
 }
 for(let j=0;j<24;j++)B(j%3?boards:timber,0,H-.09,-3.5+(j+.5)*7/24,7,.18,.287)
 for(let j=0;j<36;j++){
  let z=16.1-(j+.5)*.35,y=(j+1)*.2
  B(j%3?timber:boards,0,y-.08,z,2.72,.16,.356)
  B(log,0,y-.128,z+.163,2.68,.257,.04)
  if(j%4===0)for(const side of [-1,1])B(0xe8b673,side*.97,y-.046,z+.189,.37,.052,.026)
 }
 for(let i of [-1,1]){
  B(iron,i*1.36,1.18,16.1,.26,.31,.26)
  B(light,i*1.36,1.41,16.1,.19,.18,.19)
 }
 B(log,2.64,1.29,15.8,.13,2.58,.14,true)
 B(log,2.64,2.05,15.8,2.19,.55,.16)
 flat(label('FIRE LOOKOUT'),X+2.64,2.05,Z+15.91,2.11,.44,0,0,true)
 B(iron,-2.7,H+5.02,-2.34,.078,4.75,.078)
 B(new T.MeshBasicMaterial({color:0xff3621}),-2.7,H+7.44,-2.34,.16,.19,.16)
 for(let j=0;j<3;j++)B(iron,-2.7,H+5.44+j*.49,-2.34,1.6-j*.29,.056,.063)
 B(log,0,H+3.44,0,.084,.76,.084)
 add(cone,iron,X,H+3.04,Z,.66,.358,.66)
 B(light,0,H+2.89,0,.27,.181,.27)
 const l=new T.PointLight(0xffb768,19,9,1.7);l.position.set(X,H+2.7,Z);points.push(l);scene.add(l)
 B(boards,-2.49,H+.67,-1.94,.84,1.34,.97,true)
 B(iron,-2.49,H+1.61,-1.94,.72,.52,.49)
 for(let j=0;j<5;j++)B(brass,-2.71+j*.084,H+1.62,-1.685,.032,.29,.034)
 B(light,-2.26,H+1.69,-1.681,.11,.07,.033)
}

// Four original offline skins on the same UV layout as the player.
const fallen=[]
function lostPlayers(){
 const palettes=[
 ['#bd8762','#372820','#893332','#4c292e','#353d52'],
 ['#764830','#221b20','#c08939','#684325','#29353c'],
 ['#deac86','#8a472c','#386964','#1c4148','#443731'],
 ['#a9765c','#e4c795','#495482','#292b46','#262830']]
 for(let i=0;i<4;i++){
  const w=wrecks[[0,1,2,6][i]]
  const nominal=[[w.X,w.Z+3.8],[w.X-1,w.Z-3.8],[133,159],[268,190]][i]
  let pos
  for(let k=0;k<100&&!pos;k++){
   const x=nominal[0]+Math.sin(k*2.4)*.46*Math.sqrt(k),z=nominal[1]+Math.cos(k*2.4)*.46*Math.sqrt(k)
   if(roads.some(([a,b])=>Math.hypot(x-a,z-b)<1.85))continue
   if([-1,0,1].every(a=>[-1,0,1].every(b=>possible(x+a,z+b,0))))pos=[x,z]
  }
  if(!pos)continue
  const rig=buildAvatar('',{parts:[]},c=>{
   const [face,hair,coat,seam,jeans]=palettes[i]
   function rect(color,...args){c.fillStyle=color;c.fillRect(...args)}
   rect(jeans,0,0,64,64);rect(hair,0,0,32,16)
   rect(face,8,10,8,6);rect(face,5,12,14,3)
   rect(hair,8,10,i+1,1)
   for(let x of [9,13])rect('#402e2b',x,12,2,1)
   rect('#794d43',11,14,2,1)
   rect(coat,16,16,24,16);rect(seam,16,29,24,2)
   rect(seam,23,20,1,10);rect(face,23,20,2,2)
   for(let y=22;y<30;y+=3)rect('#b5976a',24,y,1,1)
   for(let [x,y] of [[40,16],[32,48]]){
    rect(coat,x,y,16,16);rect(seam,x,y+7,16,2);rect(face,x,y+13,16,3)
    if(i===1)rect('#fbdd86',x,y+10,16,1)
   }
   for(let [x,y] of [[0,16],[16,48]]){
    rect('#211e20',x,y+12,16,4);rect('#665043',x,y+12,16,1)
    rect(seam,x+4,y+8,3,2)
   }
   rect(seam,30,22,4,5);rect('#895134',31,23,3,2)
  })
  const m=rig.model;m.visible=true;m.name='Lost player '+(i+1)
  m.rotation.set(i%2?pi/2:-pi/2,[.53,2.1,-.7,1.25][i],0,'YXZ')
  rig.head.rotation.y=[.45,-.7,.24,-.4][i]
  rig.left.rotation.z=[.66,2.32,.18,1.43][i]
  rig.right.rotation.z=[-1.9,-.41,-1.2,-.24][i]
  rig.rleg.rotation.z=-[.13,.32,.04,.46][i]
  rig.lleg.rotation.z=[.41,.07,.28,.1][i]
  m.updateMatrixWorld(true)
  const center=new T.Box3().setFromObject(m).getCenter(new V())
  m.position.set(pos[0]-center.x,0,pos[1]-center.z)
  // Rest the head on the ground with shoulders inclined toward it.
  rig.head.position.z=(i%2?1:-1)*.129
  m.position.y=.121
  m.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(m)
  m.position.y+=.016-bounds.min.y
  shadow(...pos,2.65,2.13)
  fallen.push(rig)
 }
}

function poseAvatar(s){
 const t=s.time,a=Math.min(1,t*5,Math.max(0,(2.55-t)*5)),w=Math.sin(10*t)*a
 const q=s.model
 for(const o of [s.right,s.left,s.head,s.body,s.rleg,s.lleg])o.rotation.set(0,0,0)
 switch(s.pose){
 case 1:s.right.rotation.z=-2.56*a+.42*w;s.head.rotation.z=-.13*a;break
 case 2:s.left.rotation.z=2.48*a;s.right.rotation.z=-2.48*a;q.position.y+=Math.abs(w)*.22;s.rleg.rotation.x=.36*w;s.lleg.rotation.x=-.36*w;break
 case 3:s.right.rotation.x=s.left.rotation.x=-1.5*a;s.right.rotation.z=s.left.rotation.z=.21*a+.35*w;s.head.rotation.x=.45*a;break
 case 4:s.right.rotation.x=-2.4*a;s.right.rotation.z=.29*a;s.left.rotation.z=.17*a;s.head.rotation.z=-.18*a;break
 case 5:q.rotation.z=.12*w;s.left.rotation.x=w*1.27;s.right.rotation.x=-w*1.27;s.rleg.rotation.x=w*.68;s.lleg.rotation.x=-w*.68;q.position.y+=.09*Math.abs(w);break
 }
}
