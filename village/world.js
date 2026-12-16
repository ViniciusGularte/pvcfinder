'use strict'
const T=THREE,$=id=>document.getElementById(id),V=T.Vector3,pi=Math.PI,TAU=pi*2,scene=new T.Scene(),camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.045,590)
const renderer=$('game').getContext('webgl2',{antialias:true})?new T.WebGLRenderer({canvas:$('game'),antialias:true,powerPreference:'high-performance'}):software($('game'))
renderer.setPixelRatio(Math.min(1.45,devicePixelRatio));renderer.setSize(innerWidth,innerHeight)
const haze=0x1e2d42;scene.background=new T.Color(haze);scene.fog=new T.FogExp2(haze,.032)
const moonFill=new T.HemisphereLight(0xb3ccf6,0x645248,.47);scene.add(moonFill)
let sun=new T.DirectionalLight(0x9ab7dc,.47);sun.position.set(-30,48,18);scene.add(sun)
const beam=new T.SpotLight(0xffebce,0,60,.45,.72,1.42);camera.add(beam,beam.target);beam.position.set(0,0,-.04);beam.target.position.set(0,0,-6);scene.add(camera)
let seed=226644
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function tex(w,h,paint,repeat=1){
 let a=document.createElement('canvas');a.width=w;a.height=h;paint(a.getContext('2d'),w,h)
 let m=new T.CanvasTexture(a);m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(repeat,repeat);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m
}
function surface(color,map,extra={}){return new T.MeshLambertMaterial({color,map,...extra})}
function grain(c,w,h,base,n,length){
 c.fillStyle=base;c.fillRect(0,0,w,h)
 for(let j=0;j<n;j++){c.fillStyle=rand()<.5?'#110c0850':'#fff4cf23';c.fillRect(rand()*w,rand()*h,1+rand()*length,rand()*3)}
}
const wood=tex(512,256,(c,w,h)=>{grain(c,w,h,'#a87d58',6000,90);for(let j=0;j<8;j++){c.fillStyle='#251f1b';c.fillRect(0,j*32,w,3);c.fillStyle='#eadab65a';c.fillRect(0,3+j*32,w,1);for(let x of [9,501])c.fillRect(x,j*32+15,3,3)}})
const soil=tex(512,512,(c,w,h)=>{grain(c,w,h,'#54503b',30000,5);for(let j=0;j<450;j++){c.strokeStyle='#14151566';c.beginPath();let x=rand()*w,y=rand()*h;c.moveTo(x,y);c.lineTo(x+rand()*34,y+rand()*17);c.stroke()}},180)
const boards=surface(0x887462,wood),floorMat=surface(0x997f6c,wood),red=surface(0x994136,wood),roof=surface(0x3b3f3e,tex(256,256,(c,w,h)=>{grain(c,w,h,'#b7aba0',3500,4);for(let j=0;j<16;j++){c.fillStyle='#25211e';c.fillRect(j*16,0,3,h)}}))
const log=0x422e23,iron=0x2a2e2c,brass=0x9c7045,cream=0xbfa985,light=new T.MeshBasicMaterial({color:0xffce85}),mats=new Map(),groups=new Map(),tmp=new T.Object3D()
const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.5,.5,1,8),cone=new T.ConeGeometry(.5,1,7),stone=new T.DodecahedronGeometry(.5),plane=new T.PlaneGeometry()
function mat(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,surface(c,null,{flatShading:true}));return mats.get(c)}
function add(g,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){
 let m=mat(c),id=g.id+'/'+m.id+'/'+Math.floor(x/65)+'/'+Math.floor(z/65)
 if(!groups.has(id))groups.set(id,{g,m,a:[]})
 tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();groups.get(id).a.push(tmp.matrix.clone())
}
function finish(){for(let {g,m,a} of groups.values()){let obj=new T.InstancedMesh(g,m,a.length);a.forEach((v,i)=>obj.setMatrixAt(i,v));obj.computeBoundingSphere();scene.add(obj)}groups.clear()}
const grid=new Map(),items=[],roads=[],trees=[],points=[],houses=[],stairs=[]
function bucket(x,z){return Math.floor(x/6)*10000+Math.floor(z/6)}
function block(x,y,z,w,h,d){
 const b={x,z,l:x-w/2,r:x+w/2,n:z-d/2,s:z+d/2,b:y-h/2,t:y+h/2}
 for(let i=Math.floor((b.l-.5)/6);i<=Math.floor((b.r+.5)/6);i++)for(let j=Math.floor((b.n-.5)/6);j<=Math.floor((b.s+.5)/6);j++){let k=i*10000+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b)}
 return b
}
function box(c,x,y,z,w,h,d,solid=false,ry=0,rx=0,rz=0){add(cube,c,x,y,z,w,h,d,ry,rx,rz);if(solid)block(x,y,z,w,h,d)}
function post(c,x,y,z,w,h,d=w){box(c,x,y,z,w,h,d,true)}
function rod(c,a,b,r){let v=new V(...a),u=new V(...b),l=u.distanceTo(v);tmp.position.lerpVectors(v,u,.5);tmp.quaternion.setFromUnitVectors(new V(0,1,0),u.sub(v).normalize());let e=tmp.rotation;add(pole,c,tmp.position.x,tmp.position.y,tmp.position.z,r,l,r,e.y,e.x,e.z)}
function item(x,y,z,label,act){items.push({x,y,z,label,act})}
function flat(map,x,y,z,w,h,rx=0,ry=0,unlit=false){
 let m=unlit?new T.MeshBasicMaterial({map,side:T.DoubleSide}):surface(0xffffff,map,{side:T.DoubleSide})
 let o=new T.Mesh(plane,m);o.position.set(x,y,z);o.rotation.set(rx,ry,0,'YXZ');o.scale.set(w,h,1);scene.add(o);return o
}
const shade=new T.MeshBasicMaterial({map:tex(64,64,c=>{let g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'#090604a8');g.addColorStop(1,'#09060400');c.fillStyle=g;c.fillRect(0,0,64,64)}),transparent:true,depthWrite:false})
function shadow(x,z,w,d,y=.018){add(plane,shade,x,y,z,w,d,1,0,-pi/2)}
function label(str){return tex(768,150,(c,w,h)=>{
 grain(c,w,h,'#192c2b',2400,9)
 c.lineWidth=4;c.strokeStyle='#a99c76';c.strokeRect(10,10,748,130)
 for(let x of [29,739]){c.fillStyle='#a99c76';c.fillRect(x-5,70,10,10)}
 c.fillStyle='#fff2ca';c.font='bold 76px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(str,384,79,668)
})}
function sign(x,z,txt,ang=0){post(log,x,.97,z,.15,1.94);box(log,x,1.67,z,2.35,.5,.12,false,ang);flat(label(txt),x+.104*Math.sin(ang),1.67,z+.104*Math.cos(ang),2.34,.47,0,ang,true)}
add(plane,surface(0xacae98,soil),0,-.015,0,1240,1240,1,0,-pi/2)
const sites=[['Lodge',0,180],['Pines',-206,94,'22____'],['Quarry',-140,-95,'__66__'],['Marsh',223,112,'____44'],['Manor',81,-92]]
const ways=[[[0,187],[0,208],[-35,220],[-132,189],[-190,153],[-206,119],[-206,98]],[[0,208],[70,212],[115,176],[185,164],[223,132],[223,116]],[[0,208],[22,189],[22,151],[-3,98],[10,52],[0,12]],[[0,12],[-51,3],[-105,-26],[-140,-53],[-140,-91]],[[0,12],[51,-9],[92,-38],[81,-67],[81,-84]],[[-206,119],[-241,65],[-215,1],[-140,-53]],[[223,132],[260,70],[219,12],[157,-36],[92,-38]]]
ways.push([[223,132],[240,161],[243,197],[258,208],[268,204],[268,198]])
const dirt=surface(0xb09d82,tex(256,256,(c,w,h)=>{grain(c,w,h,'#a58e71',9200,3);for(let x of [55,182]){c.fillStyle='#3c302859';c.fillRect(x,0,18,h);for(let y=0;y<h;y+=7)c.fillRect(x,y,18,2)}}))
function road(path){
 let curve=new T.CatmullRomCurve3(path.map(([x,z])=>new V(x,0,z))),N=Math.ceil(curve.getLength()/1.8),pos=[],uv=[],ind=[]
 for(let j=0;j<=N;j++){let p=curve.getPointAt(j/N),v=curve.getTangentAt(j/N);roads.push([p.x,p.z])
 for(let s of [-1,1]){let r=s*(2.45+rand()*.38);pos.push(p.x+v.z*r,.002+ways.indexOf(path)*.001,p.z-v.x*r);uv.push((s+1)/2,j*.27)}
 let a=j*2;if(j)ind.push(a-2,a,a+1,a-2,a+1,a-1)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();dirt.side=T.DoubleSide;scene.add(new T.Mesh(g,dirt))
}
const lanes=ways.map(path=>{let start=roads.length;road(path);return roads.slice(start)})
sign(-5.62,192,'BUNKER 01  →',pi);sign(-27,193,'BUNKER 01 ↑');sign(-4,206,'← PINES   340 m',pi);sign(5,211,'MARSH  →',pi);sign(5,201,'↑ MANOR',pi);sign(-4,13,'← QUARRY');sign(4,9,'MANOR →');sign(78,-66,'MANOR ↑')
function cabin([name,X,Z,code],idx){
 const manor=idx===4,home=idx===0,W=manor?8:home?10:4,D=manor?7:home?7:4,H=3.35,levels=manor?3:1,top=levels*H,skin=manor?red:boards
 houses.push({X,Z,W,D,name,levels})
 function B(c,x,y,z,w,h,d,solid=false,ry=0,rx=0,rz=0){box(c,X+x,y,Z+z,w,h,d,solid,ry,rx,rz)}
 shadow(X,Z,W*3.45,D*3.55)
 for(let f=0;f<levels;f++){
 let Y=f*H
 if(!f)B(floorMat,0,-.095,0,2*W,.2,2*D)
 else{
 B(floorMat,-2.5,Y-.102,0,11,.2,14)
 B(floorMat,7.125,Y-.102,0,1.75,.2,14)
 for(let i of [-1,1])B(floorMat,4.625,Y-.102,i*5.1,3.25,.2,3.8)
 for(let i of [3.08,6.17]){
 B(log,i,Y+.52,0,.1,1.04,6.4,true)
 B(brass,i,Y+1.057,0,.134,.09,6.4)
 }
 if(f===2)B(log,4.625,Y+.5,3.16,3.13,1,.11,true)
 }
 for(let i of [-1,1]){
 // Window walls
 for(let a of [-1,1]){
 let wide=D-1.35
 B(skin,i*W,Y+H/2,a*(1.35+wide/2),.22,H,wide,true)
 B(skin,a*(W+1.48)/2,Y+H/2,-D,W-1.48,H,.23,true)
 }
 for(let [y,h] of [[.5,1],[2.975,.75]])B(skin,i*W,Y+y,0,.22,h,2.7,true)
 B(log,i*W,Y+1.8,0,.16,1.6,.09,true)
 B(log,i*W,Y+1.81,0,.16,.08,2.75)
 B(log,i*W,Y+1.01,0,.45,.12,2.96)
 let half=(W-1)/2
 B(skin,i*(1+half/2),Y+1.675,D,half,3.35,.24,true)
 for(let [y,h] of [[.51,1.02],[2.96,.78]])B(skin,i*(1+half*1.5),Y+y,D,half,h,.24,true)
 B(log,i*(1+half*1.5),Y+1.77,D,.09,1.55,.25,true)
 B(log,i*(1+half*1.5),Y+1.77,D,half,.08,.25)
 B(log,i*(1+half*1.5),Y+1.01,D,half+.26,.1,.46)
 for(let j of [-1,1])B(log,i*W,Y+H/2,j*D,.35,H,.36,true)
 B(log,i*.974,Y+1.32,D,.165,2.64,.36,true)
 }
 for(let [y,h] of [[.51,1.02],[2.96,.78]])B(skin,0,Y+y,-D,2.96,h,.24,true)
 B(log,0,Y+1.79,-D,.12,1.62,.24,true);B(log,0,Y+1.79,-D,3,.1,.25)
 B(skin,0,Y+(f?1.68:2.953),D,2,f?3.35:.795,.24,true)
 for(let j of [-1,1])B(log,0,Y+3.2,j*D,W*2+.4,.23,.34)
 for(let k=-D+1;k<D;k+=2.2){if(manor&&f<2&&Math.abs(k)<3.4)B(log,-2.5,Y+3.17,k,11,.22,.18);else B(log,0,Y+3.17,k,W*2,.22,.18)}
 if(manor){
 B(boards,-2,Y+1.56,-3,.18,3.12,7.9,true)
 B(boards,-2,Y+1.56,5.1,.18,3.12,3.8,true)
 for(let j=0;j<4;j++){B(log,-7.5,Y+.45+j*.43,-4,.63,.055,3.1,true);B(log,-7.5,Y+.99,-5.5,.62,2,.1,true)}
 for(let k=0;k<5;k++)B(k%2?log:boards,-5.67+(k%3)*.92,Y+.35+Math.floor(k/3)*.71,-5.83,.89,.7,.88,true,k*.018)
 flat(label('FLOOR  0'+(f+1)),X+1.95,Y+1.69,Z-D+.155,1.54,.35)
 for(let y of [.12,2.93])for(let i of [-1,1])B(log,i*7.795,Y+y,0,.14,.15,14)
 for(let i of [-1,1]){
 B(log,i*1.87,Y+1.58,-3.34,.209,3.16,.21,true)
 B(log,i*1.87,Y+1.58,3.34,.209,3.16,.21,true)
 }
 B(0x703729,0,Y+.019,0,2.48,.027,13,false)
 for(let x of [-1.13,1.13])B(0xb68245,x,Y+.038,0,.041,.013,12.88)
 for(let j=0;j<3;j++){
 B(boards,-4.97,Y+.48,5.93-j*.91,3.33,.15,.55,true)
 for(let i of [-1,1])B(log,-4.97+i*1.38,Y+.23,5.93-j*.91,.15,.46,.43,true)
 }
 B(iron,-4.2,Y+2.8,1.2,.051,.6,.051)
 B(light,-4.2,Y+2.51,1.2,.28,.24,.28)
 add(cone,iron,X-4.2,Y+2.71,Z+1.2,.58,.31,.58)
 if(f<2){
 stairs.push({x:X+4.625,z:Z,y:Y})
 for(let j=0;j<20;j++)B(floorMat,4.625,Y+(j+1)*H/20-.09,3.2-(j+.5)*.32,2.99,.18,.34)
 for(let x of [3.15,6.10]){
 rod(log,[X+x,Y+.93,Z+3.2],[X+x,Y+4.28,Z-3.2],.105)
 for(let j=0;j<20;j+=2)B(log,x,Y+j*H/20+.53,3.2-j*.32,.075,1.06,.075)
 B(log,x,Y+1.67,0,.095,3.35,6.42,true)
 }
 }
 }
 }
 B(boards,0,top+.02,0,W*2,.15,D*2)
 for(let i of [-1,1]){
 B(roof,i*(W+.78)*.5,top+W*.242,0,(W+.83)*1.145,.22,D*2+1.8,false,0,0,-i*.49)
 for(let j of [-1,1])rod(log,[X,Y0(top+W*.51),Z+j*(D+.7)],[X+i*(W+.82),top-.23,Z+j*(D+.7)],.232)
 }
 function Y0(n){return n}
 for(let j of [-1,1])for(let k=0;k<18;k++)B(skin,0,top+W*.51*(k+.5)/18,j*D,W*2*(18-k)/18,.26,.19)
 B(iron,-W*.62,top+.42,1,.84,4.1,.86);B(iron,-W*.62,top+2.4,1,1.04,.2,1.04)
 B(roof,0,2.942,D+1.23,Math.min(9,W*2),.17,2.95,false,0,.16)
 for(let i of [-1,1]){B(log,i*(W>4?4:3.5),1.34,D+2.42,.18,2.72,.19,true);B(log,i*(W>4?4:3.5),2.55,D+1.25,.18,.2,2.56)}
 B(light,1.43,2.21,D+.26,.2,.34,.2);B(iron,1.43,2.43,D+.26,.33,.11,.33)
 B(log,0,2.923,D+2.64,2.48,.51,.14);flat(label(name.toUpperCase()),X,2.923,Z+D+2.73,2.38,.43,0,0,true)
 for(let i of [-1,1]){
 let a=i*Math.min(3.5,W-.65)
 for(let k=0;k<10;k++)add(pole,k%2?log:boards,X+a+(k%3)*.24-.24,.12+Math.floor(k/3)*.2,Z+D+.51,.22,.78,.22,0,pi/2)
 block(X+a,.36,Z+D+.51,.82,.77,.81)
 for(let j of [-1,1])B(log,i*(1+(W-1)*.75)+j*(W-1)*.25,1.78,D+.143,.131,1.69,.128)
 }
 let glow=new T.PointLight(0xffa957,16,10,1.65);glow.position.set(X,2.5,Z+1.3);scene.add(glow);points.push(glow)
 B(light,0,2.68,1.3,.31,.2,.31);B(iron,0,2.96,1.3,.039,.55,.039);add(cone,iron,X,2.85,Z+1.3,.77,.34,.77)
 if(code){
 table(X,Z-1.89,2.3,1.12)
 // Preserve the forest seed when replacing the original envelope texture.
 for(let k=0;k<700*5;k++)rand()
 const canRead=()=>coord(p.x,p.z)?.name===name&&Math.hypot(p.x-X,p.z-(Z-1.83))<=1.65
 cabinFrame(X,Z,name,code,idx)
 item(X,.93,Z-1.83,'Cabin card',()=>{})
 items.at(-1).canRead=canRead
 }
}
function table(x,z,w,d){post(boards,x,.841,z,w,.122,d);for(let i of [-1,1])for(let j of [-1,1])post(log,x+i*(w*.5-.133),.41,z+j*(d*.5-.12),.105,.82,.105);shadow(x,z,w*1.7,d*2)}
const hiddenFrames=[]
function cabinFrame(X,Z,name,code,idx){
 const x=X+(idx===2?-2.59:2.59),z=Z-3.79
 const art=tex(640,420,c=>{
  c.fillStyle='#301f18';c.fillRect(0,0,640,420)
  c.strokeStyle='#c0914b';c.lineWidth=5;c.strokeRect(12,12,616,396)
  c.fillStyle='#ceb995';c.fillRect(24,24,592,372)
  c.fillStyle=['','#54686b','#705649','#465851'][idx];c.fillRect(40,40,560,302)
  c.fillStyle='#e0c69f';c.beginPath();c.arc(120*idx,127,55,0,pi*2);c.fill()
  for(let j=0;j<3;j++){
   c.fillStyle=['#404942','#293435','#131e21'][j]
   for(let i=0;i<56;i++){
    const top=156+Math.sin(i*.17+idx)*27+j*48+((i*71+idx)%39)
    c.fillRect(40+i*10,top,10,342-top)
    for(let k=0;k<4;k++)c.fillRect(40+i*10+k,top-6*k,10-2*k,8*k)
   }
  }
  c.fillStyle='#1c2424';c.textAlign='center';c.font='bold 24px monospace';c.fillText(name.toUpperCase()+'   /   1986',320,377)
  c.fillStyle='#bb4131';c.fillRect(488,69,12,34);c.fillRect(488,110,12,10)
 })
 const stain=tex(512,208,c=>{
  c.fillStyle='#9f805e';c.fillRect(0,0,512,208)
  for(let j=0;j<100;j++){c.fillStyle='#39241430';c.fillRect(j*17%512,j*31%208,30+j*3,2)}
  c.fillStyle='#650f0a';c.font='bold 108px monospace';c.textAlign='center';c.fillText(code,256,128)
  for(let i=0;i<6;i++)if(code[i]!=='_')for(let j=0;j<3;j++)c.fillRect(76+65*i+j*13,121,3+j,14+(i+j*19)%49)
 })
 const paint=flat(stain,x,1.53,z-.071,1.35,.55,0,0,true)
 paint.visible=false
 const frame=flat(art,x,1.53,z,1.72,1.12,0,0,true)
 frame.rotation.z=.086
 const f={frame,paint,until:0,lift:0,inside:()=>coord(p.x,p.z)?.name===name&&Math.hypot(p.x-x,p.z-z)<1.95}
 hiddenFrames.push(f)
 item(x,1.53,z,'Lift crooked picture',()=>{
  if(!f.inside())return
  f.until=elapsed+7;collected.add(code);tone(148,67,.1,.29)
  say('Tunnel clue recorded · M to review')
 })
 Object.assign(items.at(-1),{canRead:f.inside,clue:f})
}
function updateFrames(dt){
 for(const f of hiddenFrames){
  const open=f.until>elapsed&&f.inside()
  if(!open)f.until=0
  f.lift=T.MathUtils.clamp(f.lift+(open?1:-1)*dt*1.9,0,1)
  const t=easeNight(f.lift)
  f.paint.visible=open&&t>.025
  f.frame.position.y=1.53+t*1.06
  f.frame.rotation.z=.086-.14*t
 }
}

sites.forEach(cabin)
function farm(){
 const x=135,z=137
 for(let i of [-1,1]){
 for(let j=0;j<=14;j++)post(log,x+i*23,.68,z-21+j*3,.16,1.36)
 for(let h of [.49,1])box(boards,x+i*23,h,z,.115,.17,42,true)
 for(let j=0;j<7;j++)for(let k=0;k<36;k++){
 let X=x+i*(4+j*2.5)+rand(),Z=z-18+k
 add(pole,0x8a7442,X,.61,Z,.039,1.25,.039)
 for(let s of [-1,1])add(cone,0x907643,X+s*.113,.851+rand()*.32,Z,.108,.84,.16,rand(),0,s*.45)
 }
 }
 for(let k=0;k<11;k++){let a=k%4;post(0xb69751,x-16+a*2,.56+Math.floor(k/4)*1.13,z+23,1.96,1.12,1.34);for(let d of [-.57,.57])box(log,x-16+a*2+d,.57+Math.floor(k/4)*1.13,z+23,.055,1.14,1.38)}
 post(log,x,1.7,z,.15,3.4);box(log,x,2.49,z,3.1,.107,.131,false,0,0,-.085)
 add(cone,red,x,1.99,z,1.3,1.93,1.12)
 for(let i of [-1,1]){
 rod(red,[x,2.47,z],[x+i*1.22,2.47-i*.102,z],.32)
 for(let j=0;j<6;j++)rod(0xae8f58,[x+i*1.2,2.45-i*.11,z],[x+i*(1.52+rand()*.25),2.28+rand()*.26-i*.12,z+.1*rand()],.034)
 }
 add(stone,0xbf9c62,x,2.98,z,.66,.737,.67);add(pole,log,x,3.27,z,1.13,.065,1.13);add(cone,log,x,3.45,z,.75,.55,.75)
 for(let i of [-1,1])box(iron,x+i*.12,3.014,z+.295,.086,.084,.055)
 for(let j=-3;j<=3;j++)box(iron,x+j*.049,2.856+j*j*.006,z+.301,.046,.03,.043)
 // Preserve the landscape seed formerly consumed by the paper tag.
 for(let i=0;i<3300*5;i++)rand()
 sign(135,163,'FARM',pi)
 // Wind pump
 for(let i of [-1,1])for(let j of [-1,1])rod(iron,[153+i*1.65,0,117+j*1.65],[153+i*.33,10,117+j*.33],.127)
 for(let k=0;k<16;k++){let a=k*pi/8;box(k%3?0xa09783:0x874833,153+2*Math.cos(a),10+2*Math.sin(a),118,2.5,.49,.08,false,0,.14,a)}
 add(stone,iron,153,10,118,.8,.8,.8);block(153,3,117,3,6,3)
}
farm()
const rock=surface(0x777671,tex(256,256,(c,w,h)=>grain(c,w,h,'#928e84',4800,13)),{flatShading:true,side:T.DoubleSide})
const tz=-184
function railway(){
 // Cross-valley covered railway. Bolted ribs and continuous masonry.
 for(let i of [-1,1]){
 if(i===-1){
  // Leave a physical opening through both courses of the retaining wall.
  for(const [a,b] of [[-289,62.8],[72.2,289]]){
   post(rock,(a+b)/2,1.56,tz-4.41,b-a,3.12,.64)
   post(rock,(a+b)/2,5,tz-14,b-a,11,19)
  }
  post(rock,67.5,5,tz-18.25,9.4,11,10.5)
  box(rock,67.5,5.5,tz-8.5,9.4,3.5,9)
 }else{
 post(rock,0,1.56,tz+i*4.41,578,3.12,.64)
 post(rock,0,5,tz+i*14,578,11,19)
 }
 box(iron,0,.154,tz+i*.884,684,.137,.105)
 for(let k=0;k<10;k++){
 let a=pi*(k+.5)/20
 box(rock,0,3+4.27*Math.sin(a),tz+i*4.27*Math.cos(a),578,.706,.53,false,0,-i*a)
 }
 }
 for(let j=-340;j<=340;j++){
 box(log,j,.055,tz,.25,.095,3.22)
 if(j%9===0&&Math.abs(j)<290){
 for(let i of [-1,1]){
 box(iron,j,1.52,tz+i*4,.23,3.1,.22)
 for(let k=0;k<8;k++){
 let a=pi*(k+.5)/16;box(iron,j,3+4*Math.sin(a),tz+i*4*Math.cos(a),.22,.82,.23,false,0,-i*a)
 }}
 box(light,j,3,tz+3.81,.42,.25,.18)
 }
 }
 for(let i of [-1,1]){
 for(let j of [-1,1])post(rock,i*289,4.05,tz+j*7,2,8.1,5.6)
 box(rock,i*289,8.01,tz,2,1.96,20)
 flat(label('TUNNEL  09'),i*290.025,7.95,tz,4,.79,0,i*pi/2)
 sign(i*297,tz+4.91,'RAILWAY')
 }
 // Rock mass starts above the arch
 box(rock,0,10.9,tz,578,7,26)
 // Keep the lowest vertex above the arch regardless of outcrop height.
 for(let x=-275;x<=275;x+=13)for(let s of [-1,1]){
  const h=19+rand()*42
  add(stone,rock,x,7.55+h*.5,tz+s*12,32,h,27,rand())
 }
 for(let x=-264;x<=264;x+=22)for(let i of [-1,1]){add(stone,rock,x,2,tz+i*(i<0&&Math.abs(x-67.5)<23?30:26),34,29,23,rand());block(x,4,tz+i*27,24,12,19)}
}
railway()
for(let i of [-1,1]){
 for(let j=-375;j<=375;j+=18){
 for(let k of [0,1]){
 let h=80+rand()*98,X=k?j:392*i,Z=k?392*i:j
 if(!k&&Math.abs(Z-tz)<98)X+=i*47
 add(cone,rock,X,h*.31,Z,87+rand()*85,h,108+rand()*43,rand())
 add(stone,rock,X*.933,4,Z*.933,72,61+rand()*48,71,rand())
 }
 }
 block(351*i,30,0,12,100,720);block(0,30,351*i,720,100,12)
}
const treeCells=new Set()
for(let [x,z] of roads)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i*i+j*j<6)treeCells.add((Math.floor(x/3)+i)*1000+Math.floor(z/3)+j)
// Bunker coordinates refer to the door, facing +Z. Secrets remain strings
// so that initial zeroes are preserved. B01 and B02 have playable rooms.
const bunkers=[
 {name:'BUNKER 01',x:-29,z:180,pin:'0070',interior:true},
 {name:'BUNKER 02',x:67.5,z:tz-3.41,pin:'226644',tunnel:true,interior:true},
 // TODO B03: build the west ridge interior.
 {name:'BUNKER 03',x:-272,z:-46,pin:'457912',interior:true},

]
function clear(x,z){
 if(Math.abs(x+72)<6&&z>187&&z<211)return true
 if(Math.abs(x-268)<20&&Math.abs(z-182)<22)return true
 if(bunkers.some(b=>!b.tunnel&&Math.abs(x-b.x)<8&&z>b.z-13&&z<b.z+9))return true
 if(x<0&&x>-32&&Math.abs(z-191)<3.5)return true
 if(treeCells.has(Math.floor(x/3)*1000+Math.floor(z/3)))return true
 if(houses.some(h=>Math.abs(x-h.X)<h.W+4&&z>h.Z-h.D-4&&z<h.Z+h.D+8))return true
 if(Math.abs(z-tz)<9||(Math.abs(z-tz)<38&&Math.abs(x)<290)||Math.abs(x-135)<29&&Math.abs(z-138)<28)return true
 return false
}
const needles=tex(256,512,c=>{
 function branch(x,y,X,Y,n){c.strokeStyle=n?'#28352e':'#354136';c.lineWidth=n?3:1.35;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
 if(n)for(let j=0;j<24;j++){let u=rand(),p=x+(X-x)*u,q=y+(Y-y)*u;branch(p,q,p+(X-x)*.21*(1-u),q+(rand()-.33)*43,0)}}
 for(let k=0;k<99;k++){let t=rand();for(let i of [-1,1])branch(128,15+410*t,128+i*(.31+rand()*.69)*(12+114*t),30+410*t+rand()*57,1)}
})
const foliage=surface(0xc5d0c6,needles,{side:T.DoubleSide,alphaTest:.32})
const bark=surface(0x62594f,tex(128,512,(c,w,h)=>{c.fillStyle='#87786b';c.fillRect(0,0,w,h);for(let k=0;k<1800;k++){c.fillStyle=rand()<.6?'#190f0b42':'#bdaf9c3b';c.fillRect(rand()*w,rand()*h,rand()*6,80*rand())}}))
let trunk=new T.CylinderGeometry(.21,.54,1,7)
for(let j=0;j<15200;j++){
 let x=rand()*682-341,z=rand()*682-341
 if(clear(x,z))continue
 let h=8+rand()*21,w=.34+rand()*.67,r=rand()*pi
 trees.push([x,z,h,w]);block(x,4,z,w*.91,10,w*.91);add(trunk,bark,x,h*.409,z,w,h*.82,w,r)
 shadow(x,z,4.6,4.6)
 if(rand()<.8){
 let size=4+rand()*4.5
 for(let k=0;k<3;k++)add(plane,foliage,x,h*.62,z,size,h*.78,1,r+k*pi/3)
 }else{
 for(let k=0;k<6;k++){
 let a=r+k*2.4,Y=h*(.24+.095*k)
 rod(bark,[x,Y,z],[x+2.8*Math.cos(a),Y+1.7,z+2.8*Math.sin(a)],.113)
 }}
 if(j%3==0)for(let k=0;k<3;k++){let a=r+2.094*k;rod(bark,[x,.65,z],[x+1.1*Math.cos(a),0,z+1.1*Math.sin(a)],w*.33)}
}
const grass=surface(0xb8aa82,tex(128,128,c=>{for(let k=0;k<54;k++){let x=rand()*100+14;c.strokeStyle=rand()<.5?'#958761':'#756844';c.beginPath();c.moveTo(x,128);c.lineTo(x+rand()*35-17,rand()*110);c.lineWidth=2;c.stroke()}}),{alphaTest:.4,side:T.DoubleSide})
for(let j=0;j<31500;j++){
 let x=rand()*682-341,z=rand()*682-341
 if(clear(x,z))continue
 let h=.15+rand()*.6
 if(j%11===0){add(stone,rock,x,-.05,z,h*2,h,h*1.7,rand());continue}
 add(plane,grass,x,h*.45,z,1.6,h,1,rand()*pi)
}
for(let [x,z] of roads)if(rand()<.21&&Math.abs(x)+Math.abs(z-208)>14&&!houses.some(h=>Math.hypot(x-h.X,z-h.Z)<16)){
 let p=x+(rand()<.5?4:-4)
 if(rand()<.26)post(log,p,.48,z,.15,.97,.16)
 else add(plane,grass,p,.22,z,1.1,.49,1,rand()*pi)
}
// Linha elétrica antiga ao longo da estrada de chegada.
let previous=null
for(let [x,z] of [[11.6,191],[15,203],[36,209],[59,207],[80,195],[92,180]]){
 post(bark,x,3.65,z,.24,7.3)
 box(log,x,6.82,z,.16,.15,2.53)
 for(let j of [-1,1]){
 add(pole,iron,x,7.02,z+j,.14,.36,.14)
 if(previous){
 let [ax,az]=previous
 for(let k=0;k<8;k++){
 let at=t=>[ax+(x-ax)*t,7.1-4.5*t*(1-t),az+(z-az)*t+j]
 rod(iron,at(k/8),at((k+1)/8),.032)
 }}
 }
 previous=[x,z]
}
for(let i=0;i<16;i++){
 let x=-8.4,z=186+i*1.27
 if(i%3===0)post(log,x,.73,z,.19,1.46)
 for(let y of [.52,1.05])box(boards,x,y,z,.1,.158,1.32,true)
}
for(let j=0;j<4;j++){
 let x=-5.2+j*1.32,z=189.5
 post(boards,x,.45,z,1.19,.9,1.12)
 for(let i of [-1,1])box(log,x+i*.5,.48,z+.58,.086,.96,.09)
 rod(log,[x-.55,.1,z+.584],[x+.55,.88,z+.584],.089)
}
// Indicadores ferroviários e abrigo das plataformas de manutenção.
for(let i of [-1,1]){
 let x=i*294
 post(iron,x,1.85,tz-3.45,.145,3.7)
 box(iron,x,3.41,tz-3.45,.29,1.32,.6)
 for(let j=0;j<3;j++)add(stone,j?0x191e1d:new T.MeshBasicMaterial({color:0xff4926}),x+i*.157,3.81-.39*j,tz-3.45,.12,.28,.28)
 for(let j=0;j<5;j++){
 let ax=x+i*(2+j*1.22)
 post(boards,ax,.43,tz+3.51,1.13,.86,1.21)
 for(let k of [-1,1])box(iron,ax+k*.393,.44,tz+3.51,.061,.91,1.24)
 }
}
for(let x=-252;x<=252;x+=63){
 for(let i of [-1,1]){
  // Keep the north sign on solid tunnel wall, between the ribs before Bunker 02.
  const besideBunker=i===-1&&x===63
  const markerX=besideBunker?58.5:x
  const distance=String(Math.round(markerX+289)).padStart(3,'0')
  flat(label('LINE 09   '+distance+' m'),markerX,1.72,tz+i*(besideBunker?4.07:3.82),2.65,.55,0,i>0?pi:0)
 }
}
for(let [x,z,txt] of [[-236,76,'↖ RAILWAY'],[257,77,'RAILWAY ↗'],[123,169,'FARM ↑'],[-142,-46,'PINES ↓']])sign(x,z,txt)

// Warm pools at irregular intervals, with long unlit stretches between them.
const streetLights=[]
const haloMap=tex(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#fff0c1');g.addColorStop(.12,'#ffd68a77');g.addColorStop(.48,'#ffad5220');g.addColorStop(1,'#ffae5500')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
const haloMaterial=new T.SpriteMaterial({map:haloMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.72})
for(const [i,line] of lanes.entries()){
 for(let j=10+i%3*7;j<line.length-4;j+=32+(j%13)){
  const [x,z]=line[j],[u,v]=line[j+1],side=streetLights.length%2?1:-1
  const len=Math.hypot(u-x,v-z),dx=side*(v-z)/len,dz=side*(x-u)/len
  const X=x+dx*3.47,Z=z+dz*3.47,A=x+dx*1.69,B=z+dz*1.69
  if(streetLights.some(l=>l.position.distanceTo(new V(X,4,Z))<28)||roads.some(([a,b])=>Math.hypot(X-a,Z-b)<3)||houses.some(h=>Math.hypot(h.X-X,h.Z-Z)<13))continue
  post(log,X,2.47,Z,.19,4.94)
  add(pole,iron,X,.47,Z,.32,.94,.32)
  rod(iron,[X,4.74,Z],[A,4.74,B],.12)
  rod(iron,[X,3.96,Z],[(X+A)/2,4.74,(Z+B)/2],.078)
  add(cone,iron,A,4.63,B,.83,.36,.83)
  add(pole,light,A,4.405,B,.49,.12,.49)
  const bulb=new T.PointLight(0xffb15b,43,10.5,1.87)
  bulb.position.set(A,4.22,B);streetLights.push(bulb);points.push(bulb);scene.add(bulb)
  const halo=new T.Sprite(haloMaterial);halo.position.set(A,4.33,B);halo.scale.setScalar(3.65);scene.add(halo)
 }
}

// Three abandoned vehicles. Local +Z is the front. Reuse the village's
// instancing pass, with short collision boxes following each chassis.
const wrecks=[],rimGeo=new T.CylinderGeometry(.5,.5,1,20)
function wreck(kind,X,Z,yaw,paint){
 const van=kind==='van',truck=kind==='pickup',sedan=!truck&&!van
 const cs=Math.cos(yaw),sn=Math.sin(yaw),L=sedan?2.18:2.39,H=sedan?.87:1.06
 const R=sedan?.325:.385,black=0x111417,rust=0x844326,trim=0x868176
 const body=surface(0xffffff,tex(256,256,(c,w,h)=>{
  grain(c,w,h,paint,2900,11)
  for(let i=0;i<90;i++){
   let x=rand()*256,y=rand()**3*256
   for(let n=0;n<29;n++){
    c.fillStyle=n<13?'#48231268':'#a3452288'
    c.fillRect(x+(rand()-.5)*15,y+(rand()-.5)*13,rand()*5,rand()*4)
   }
   c.fillStyle='#30170b40';c.fillRect(x,y,2,rand()*51)
  }
 }))
 const at=(x,y,z)=>[X+x*cs+z*sn,y,Z-x*sn+z*cs]
 function b(m,x,y,z,w,h,d,rx=0,rz=0,ry=0){add(cube,m,...at(x,y,z),w,h,d,yaw+ry,rx,rz)}
 const bar=(m,a,b,d)=>rod(m,at(...a),at(...b),d)
 const wheel=(m,x,y,z,r,w)=>add(rimGeo,m,...at(x,y,z),r,w,r,yaw,0,pi/2)
 wrecks.push({kind,X,Z,yaw})
 for(let z=-L+.28;z<L;z+=.51){
  const [x,y,t]=at(0,.77,z)
  block(x,y,t,1.78*Math.abs(cs)+.43*Math.abs(sn),1.5,1.78*Math.abs(sn)+.43*Math.abs(cs))
 }
 shadow(X,Z,5.7,5.7)
 b(black,0,.38,0,1.63,.24,L*2-.13)
 b(body,0,(H+.4)/2,0,1.79,H-.4,2*L)
 const back=van?-2.31:truck?-.41:-1.55,top=van?2.14:truck?1.83:1.49,front=van?1.71:1.17
 const roofFront=front-(sedan?.56:.38),roofBack=back+(sedan?.47:.07)
 b(body,0,top,(roofBack+roofFront)/2,1.68,.107,roofFront-roofBack,0,sedan?-.055:0)
 b(black,0,H+.04,front-.19,1.64,.18,.36)
 for(const i of [-1,1]){
  bar(body,[i*.851,H,front],[i*.786,top,roofFront],.094)
  bar(body,[i*.851,H,back],[i*.79,top,roofBack],.134)
  b(body,i*.82,(top+H)/2,truck?-.28:-.25,.089,top-H,.11)
  b(trim,i*.902,H-.07,0,.025,.037,L*2)
  b(black,i*.91,.36,0,.053,.078,2*L-.14)
  b(black,i*.904,H-.24,-.26,.025,.49,.022)
  b(trim,i*.92,H-.16,-.07,.049,.041,.188)
  b(black,i*.419,H+.137,-.035,.56,.53,.19,-.18)
  b(black,i*.419,H+.433,-.071,.33,.18,.155)
  b(iron,i*.986,H+.091,front-.29,.27,.12,.121,0,i*.23)
  for(let j of [-1,1]){
   let z=j*(L-.74),flat=(i===1&&j===-1),missing=truck&&i===-1&&j===1
   wheel(black,i*.893,R,z,R*2.17,.096)
   if(!missing){
    wheel(black,i*.921,flat?R*.77:R,z,flat?R*1.57:R*2,.247)
    wheel(trim,i*1.05,flat?R*.77:R,z,R*1.21,.024)
    wheel(iron,i*1.068,flat?R*.77:R,z,R*.91,.028)
    wheel(rust,i*1.09,flat?R*.77:R,z,R*.38,.023)
   }else b(rust,-.9,.175,z,.22,.35,.34)
  }
  b(0x7c2319,i*.71,H-.15,-L-.019,.29,.163,.054)
  b(iron,i*.689,H-.18,L+.016,.38,.193,.079)
  if(i===-1)b(0xc2b58f,i*.69,H-.18,L+.066,.31,.135,.03,0,.08)
  else bar(rust,[.61,H-.17,L+.07],[.72,H-.48,L+.22],.024)
 }
 b(black,0,H-.23,L+.023,.925,.28,.056)
 for(let n=0;n<4;n++)b(trim,0,H-.33+n*.064,L+.059,.86,.018,.02,0,n*.014)
 b(trim,0,.33,L+.117,1.91,.133,.18,.11,-.108,.084)
 b(iron,0,.4,-L-.04,1.91,.126,.16)
 b(0xc4b58a,.12,.514,-L-.024,.43,.119,.021,0,.14)
 // Engine with lifted or buckled hood.
 const length=L-front
 b(iron,0,H+.061,front+length*.5,1.36,.122,length*.84)
 for(let k=-2;k<=2;k++)b(rust,k*.18,H+.131,front+.39,.08,.1,.42)
 let angle=truck?.95:van?.26:.35
 b(body,0,H+.08+Math.sin(angle)*length/2,front+Math.cos(angle)*length/2,1.73,.088,length,-angle,.074)
 if(truck){
  b(log,0,H+.016,-1.39,1.67,.054,1.89)
  for(let i of [-1,1])b(body,i*.829,H+.18,-1.39,.126,.36,1.98)
  b(body,0,H-.08,-L-.32,1.66,.09,.65,-.35)
  add(rimGeo,black,...at(.17,H+.152,-1.77),.75,.206,.75)
 }else if(van){
  b(body,0,1.55,-1.28,1.76,1.1,2.06)
  for(let i of [-1,1]){
   b(rust,i*.888,1.21,-1.29,.025,.121,2.1)
   b(black,i*.416,1.72,-2.332,.679,.513,.046)
   b(trim,i*.095,1.276,-2.347,.117,.044,.063)
   for(let j=0;j<4;j++)b(iron,i*.624,2.246,-1.92+j*.94,.05,.17,.069)
   b(iron,i*.624,2.325,-.51,.06,.052,3.11)
  }
  b(black,0,1.59,-2.336,.027,1.04,.04)
 }else{
  b(body,0,H+.101,-1.891,1.715,.11,.691,.27,.068)
  bar(trim,[-.75,H,front],[.32,top-.01,roofFront],.026)
  b(iron,.09,.142,L+.67,1.05,.057,.27,.38,.18,.48)
 }
 for(let j=0;j<17;j++)add(stone,j%2?rust:0x708786,...at((rand()-.5)*2.52,.024,L+.21+rand()*.76),rand()*.14,.034,.109,rand()*pi)
}
wreck('sedan',-203.36,103.41,-.29,'#924338')
wreck('pickup',22+2.49,151,.187,'#52736d')
const bend=lanes[1].reduce((a,b)=>Math.abs(a[0]-94)<Math.abs(b[0]-94)?a:b)
wreck('van',bend[0]+1.56,bend[1]+2.31,-1.22,'#b7aa89')
