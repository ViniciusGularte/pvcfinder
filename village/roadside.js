// Side of the spline is chosen only after checking other roads and obstacles.
const scenery=[]
function dressRoads(){
 const rust=0x874128,ash=0x555753,paint=0xc4a467
 function place(line,f,type,n){
  const large=type==='wreck',r=large?3:1.6
  for(let j=0;j<19;j++){
   const k=Math.round(f*line.length)+Math.ceil(j/2)*(j%2?1:-1)
   if(k<4||k>=line.length-4)continue
   const [a,b]=line[k],[u,v]=line[k+1],angle=Math.atan2(u-a,v-b)
   for(const side of [1,-1]){
    const d=(large?3.23:3.94)*side*(n%2?1:-1)
    const x=a+d*Math.cos(angle),z=b-d*Math.sin(angle)
    if(scenery.some(o=>Math.hypot(o.x-x,o.z-z)<11)||wrecks.some(o=>Math.hypot(o.X-x,o.Z-z)<13)||houses.some(h=>Math.hypot(h.X-x,h.Z-z)<16)||streetLights.some(l=>Math.hypot(l.position.x-x,l.position.z-z)<6)||roads.some(([l,m])=>Math.hypot(l-x,m-z)<(large?3:3.6))||Math.hypot(x+72,z-205)<12)continue
    let free=true
    for(let i=-r;i<=r;i+=.55)for(let h=-r;h<=r;h+=.55)if(!possible(x+i,z+h,0))free=false
    if(!free)continue
    scenery.push({type,x,z})
    if(large)wreck(['sedan','pickup','van'][n%3],x,z,angle+(n%2?pi:0)+.13*side,['#755c47','#863d30','#536963','#546175','#aba785','#754632'][n%6])
    else prop(type,x,z,angle-Math.sign(d)*pi/2,n)
    return
   }
  }
 }
 function prop(type,X,Z,A,n){
  const C=Math.cos(A),S=Math.sin(A)
  const at=(x,y,z)=>[X+x*C+z*S,y,Z-x*S+z*C]
  const B=(c,x,y,z,w,h,d,tilt=0)=>add(cube,c,...at(x,y,z),w,h,d,A,0,tilt)
  const solid=(x,z,w,d,h)=>{const [a,,b]=at(x,0,z);block(a,h/2,b,Math.abs(C)*w+Math.abs(S)*d,h,Math.abs(S)*w+Math.abs(C)*d)}
  shadow(X,Z,2.7,1.9)
  if(type==='logs'){
   for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
    const y=.21+j*.36,z=(i-1+j*.5)*.42,L=2.32+.14*((i+j+n)%3)
    for(let [w,l,c] of [[.42,L,log],[.354,L+.021,paint],[.21,L+.03,brass],[.15,L+.041,cream]])add(pole,c,...at(0,y,z),w,l,w,A,0,pi/2)
   }
   for(let s of [-1,1])B(log,s*.83,.4,.66,.1,.84,.11)
   solid(0,0,2.5,1.24,1.06)
  }else if(type==='drums'){
   for(let [x,z] of [[-.42,0],[.29,.16],[.07,-.53]]){
    for(let [y,d,h,c] of [[.48,.62,.94,x<0?rust:ash],[.53,.63,.19,cream],[.975,.12,.04,iron],...[.05,.31,.69,.95].map(y=>[y,.66,.04,iron])])add(rimGeo,c,...at(x,y,z),d,h,d)
    B(rust,x,.52,z+.32,.13,.13,.013,.79);solid(x,z,.55,.55,.95)
   }
  }else if(type==='barrier'){
   for(let s of [-1,1]){
    B(iron,s*.82,.49,0,.1,.98,.1);B(log,s*.82,.07,0,.17,.14,.87)
    B(0xe37931,s*.82,1.17,0,.13,.16,.12)
   }
   for(let y of [.46,.94]){
    B(cream,0,y,0,2.37,.26,.13)
    for(let i=-3;i<=3;i++)B(rust,i*.32,y,.07,.155,.26,.015,-.55)
   }
   solid(0,0,2.24,.21,1.08)
  }else if(type==='memorial'){
   B(log,0,.71,0,.17,1.42,.13);B(log,0,1,.01,.85,.15,.15)
   B(brass,0,.78,.08,.27,.145,.02)
   for(let j=-2;j<=2;j++){
    const h=.14+(j*j+n)%4*.044
    add(pole,j%2?rust:cream,...at(j*.142,h/2,.27),.112,h,.112)
    add(cone,light,...at(j*.142,h+.039,.27),.044,.09,.044)
   }
   solid(0,0,.25,.21,1.45)
  }else if(type==='power'){
   B(rock,0,.18,0,1.28,.36,.79);B(ash,0,1,0,1.07,1.42,.6);B(iron,0,1.73,0,1.18,.09,.72)
   for(let i of [-1,1]){
    B(0x414935,i*.26,1,.31,.5,1.25,.05)
    for(let j=0;j<6;j++)B(iron,i*.26,.53+j*.048,.35,.36,.022,.03)
    B(rust,i*.08,1,.37,.046,.21,.056)
   }
   B(paint,-.26,1.32,.35,.22,.22,.015,.78);B(iron,-.26,1.32,.36,.04,.17,.02,.3)
   solid(0,0,1.11,.64,1.75)
  }else{
   for(let i of [-1,1])B(log,i*.78,1,0,.13,2,.15)
   B(boards,0,1.42,0,1.98,1.17,.14);B(log,0,2.05,0,2.2,.15,.44)
   for(let i=-1;i<=1;i++){
    B(i===0?cream:paint,i*.54,1.32,.084,.46,.64,.016,i*.09)
    add(stone,iron,...at(i*.54,1.42,.11),.17,.21,.04,A)
    B(iron,i*.54,1.26,.111,.27,.12,.02)
    for(let k=0;k<3;k++)B(log,i*.54,1.16-k*.046,.11,.33-.03*k,.015,.014)
   }
   flat(label('MISSING'),...at(0,1.819,.085),1.23,.237,0,A)
   solid(0,0,1.92,.15,2)
  }
 }
 const types=['logs','drums','memorial','power','missing','barrier']
 lanes.forEach((line,i)=>{
  if(i!==1)place(line,[.49,0,.62,.57,.39,.4,.53,.6][i],'wreck',i)
  const count=Math.floor(line.length/22)
  for(let j=0;j<count;j++)place(line,(j+.56)/count,types[(i*3+j*5)%6],i+j)
 })
}
