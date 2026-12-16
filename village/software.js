// Fallback para navegadores sem WebGL. Rasteriza a mesma geometria com profundidade e UVs.
function software(canvas){
const ctx=canvas.getContext('2d',{alpha:false}),cache=new Map()
let lamps=[],beams=[]
let coordInside,W,H,img,depth,focus,view,sky,fr,fg,fb,lightPower
function setSize(w,h){W=canvas.width=Math.min(680,w);H=canvas.height=Math.round(W*h/w);img=ctx.createImageData(W,H);depth=new Float32Array(W*H)}
function tri(a,b,c,m,tex){
 const x0=a[0],y0=a[1],x1=b[0],y1=b[1],x2=c[0],y2=c[1]
 const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
 if(Math.abs(area)<.12||area>0&&!m.side)return
 let L=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),R=Math.min(W-1,Math.floor(Math.max(x0,x1,x2))),U=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),D=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)))
 if(R<L||D<U)return
 let du=(y1-y2)/area,dv=(y2-y0)/area,duy=(x2-x1)/area,dvy=(x0-x2)/area
 let k=m.isMeshBasicMaterial?1:Math.min(1.32,(.54+.38*a[5]+.16*a[6])*lightPower)
 if(m.isMeshBasicMaterial)k=1;let r=m.rgb[0]*k,g=m.rgb[1]*k,bl=m.rgb[2]*k,buf=img.data
 for(let y=U;y<=D;y++){
 let u=1+(L-x0)*du+(y-y0)*duy,v=(L-x0)*dv+(y-y0)*dvy
 for(let x=L;x<=R;x++,u+=du,v+=dv){
 let w=1-u-v
 if(u<-.00001||v<-.00001||w<-.00001)continue
 let id=y*W+x,iz=a[2]*u+b[2]*v+c[2]*w
 if(iz<depth[id]||iz<.014)continue
 let z=1/iz,sr=r,sg=g,sb=bl
 if(tex){
 let X=(a[3]*u+b[3]*v+c[3]*w)*z,Y=(a[4]*u+b[4]*v+c[4]*w)*z,j=((Math.floor(X*tex.width)&(tex.width-1))+(Math.floor((1-Y)*tex.height)&(tex.height-1))*tex.width)*4
 if(tex.data[j+3]<85)continue
 sr*=tex.data[j]/255;sg*=tex.data[j+1]/255;sb*=tex.data[j+2]/255
 }
 depth[id]=iz
 let h=Math.min(1,z*z*scene.fog.density**2),fog=h*(1.6-.6*h),l=begun&&!coordInside?.78:1
 if(beam.intensity){let radius=((x-W/2)**2+(y-H/2)**2)/(H*H);l+=Math.max(0,1-7*radius)*Math.min(2.25,27*iz)}
 for(const ray of beams){
  const dx=(x-W/2)*z/focus-ray.base.x,dy=(H/2-y)*z/focus-ray.base.y,dz=-z-ray.base.z
  const t=dx*ray.axis.x+dy*ray.axis.y+dz*ray.axis.z
  if(t>.2&&t<38){
   const r2=(dx*dx+dy*dy+dz*dz)/(t*t)-1
   l+=Math.max(0,1-5.1*r2)*Math.min(1.7,22/t)*(1-t/38)
  }
 }
 let warm=0
 if(coordInside){sr*=1.18;sg*=1.04;sb*=.92}
 else if(lamps.length){
  const vx=(x-W/2)*z/focus,vy=(H/2-y)*z/focus
  for(let lamp of lamps){
   const d2=(vx-lamp.x)**2+(vy-lamp.y)**2+(z+lamp.z)**2
   if(d2<104)warm+=Math.min(1.8,27/(d2+3))*(1-d2/104)**2*(1-fog)
  }
 }
 let o=id*4
 buf[o]=sr*l*(1-fog)+fr*fog+warm*72;buf[o+1]=sg*l*(1-fog)+fg*fog+warm*39;buf[o+2]=sb*l*(1-fog)+fb*fog+warm*16;buf[o+3]=255
 }}
}
const mat4=new T.Matrix4(),local=new T.Matrix4(),final=new T.Matrix4()
function render(s,cam){
 cam.updateMatrixWorld();view=cam.matrixWorldInverse;focus=H*.5*cam.projectionMatrix.elements[5]
 let sky=s.background.clone().convertLinearToSRGB()
 fr=sky.r*255;fg=sky.g*255;fb=sky.b*255
 new Uint32Array(img.data.buffer).fill(0xff000000|(fb<<16)|(fg<<8)|fr);depth.fill(0)
 beams=[]
 if(typeof peers!=='undefined')for(const r of peers.values())if(r.lamp.intensity>0){
  const l=r.lamp,base=l.position.clone().applyMatrix4(view)
  const axis=l.target.position.clone().applyMatrix4(view).sub(base).normalize()
  beams.push({base,axis})
 }
 lamps=streetLights.concat(points.filter(o=>o.factory)).filter(o=>o.visible).map(o=>o.position.clone().applyMatrix4(view))
 coordInside=coord(cam.position.x,cam.position.z);lightPower=coordInside?1.36:begun?.34:.54
 for(let obj of s.children.concat(typeof onlineParts==="undefined"?[]:onlineParts,fallen.flatMap(r=>r.parts),merlin.root.visible?merlin.parts:[],ghostParts(),shift.model?.visible?shift.parts:[])){
 if(!obj.visible||!obj.isMesh||obj.material.transparent)continue
 let m=obj.material,geo=obj.geometry,at=geo.attributes,p=at.position.array,uv=at.uv?.array||new Float32Array(at.position.count*2),ids=geo.index?.array,tex=null
 if(!m.rgb){let c=m.color.clone().convertLinearToSRGB();m.rgb=[c.r*255,c.g*255,c.b*255]}
 if(m.map){
 let t=m.map,a=t.image
 if(!cache.has(t)||t===tv.material.map||t.userData?.refreshPrint){
 if(t.userData)t.userData.refreshPrint=false;let temp=document.createElement('canvas');temp.width=2**Math.round(Math.log2(a.width));temp.height=2**Math.round(Math.log2(a.height));let c=temp.getContext('2d');c.drawImage(a,0,0,temp.width,temp.height);cache.set(t,c.getImageData(0,0,temp.width,temp.height))
 }tex=cache.get(t)}
 obj.updateWorldMatrix(true,false);mat4.multiplyMatrices(view,obj.matrixWorld)
 let n=obj.isInstancedMesh?obj.count:1
 for(let k=0;k<n;k++){
 if(obj.isInstancedMesh){obj.getMatrixAt(k,local);final.multiplyMatrices(mat4,local)}else final.copy(mat4)
 let e=final.elements
 if(obj.isInstancedMesh){
 let r=.68*Math.sqrt(e[0]**2+e[1]**2+e[2]**2+e[4]**2+e[5]**2+e[6]**2+e[8]**2+e[9]**2+e[10]**2)
 if(e[14]>r||-e[14]>r+54||Math.abs(e[12])>r+(r-e[14])*W/(2*focus)||Math.abs(e[13])>r+(r-e[14])*H/(2*focus))continue
 }
 let pts=[],rep=m.map?.repeat.x||1
 for(let i=0;i<p.length;i+=3){
 let x=p[i],y=p[i+1],z=p[i+2],j=i/3
 let ny=at.normal?.getY(j)||0,nx=at.normal?.getX(j)||0
 pts.push([e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],-(e[2]*x+e[6]*y+e[10]*z+e[14]),uv[j*2]*rep,uv[j*2+1]*rep,ny,nx])
 }
 function proj(v){if(!v.scr){let z=1/v[2];v.scr=[W/2+focus*v[0]*z,H/2-focus*v[1]*z,z,v[3]*z,v[4]*z,v[5],v[6]]}return v.scr}
 for(let i=0;i<(ids?ids.length:pts.length);i+=3){
 let a=pts[ids?ids[i]:i],b=pts[ids?ids[i+1]:i+1],c=pts[ids?ids[i+2]:i+2]
 if(at.color&&!m.map){let j=ids?ids[i]:i
 let r=at.color.getX(j),g=at.color.getY(j),b=at.color.getZ(j)
 m.rgb=[r,g,b].map(v=>Math.pow(v,.4545)*255)
 if(r>.35)m.rgb=m.rgb.map(v=>v*1.95)}
 if(a[2]>.05&&b[2]>.05&&c[2]>.05){tri(proj(a),proj(b),proj(c),m,tex);continue}
 if(Math.max(a[2],b[2],c[2])<=.05)continue
 let list=[],prev=c
 for(let v of [a,b,c]){
 if((prev[2]>.05)!==(v[2]>.05)){let t=(.05-prev[2])/(v[2]-prev[2]);list.push(prev.map((u,j)=>u+(v[j]-u)*t))}
 if(v[2]>.05)list.push(v);prev=v
 }
 for(let j=2;j<list.length;j++)tri(proj(list[0]),proj(list[j-1]),proj(list[j]),m,tex)
 }
 }
 }
 ctx.putImageData(img,0,0)
}
return {render,setSize,setPixelRatio(){}}
}
