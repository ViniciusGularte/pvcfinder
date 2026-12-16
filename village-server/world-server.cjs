// Simulate one world. Load only local, trusted game files. Never evaluate player messages.
const fs=require('node:fs'),vm=require('node:vm'),T=require('../village/three.min.js')
const read=name=>fs.readFileSync(__dirname+'/../village/'+name+'.js','utf8')
function skeleton(){
 const data=Buffer.from(read('assets').split('const orwellData="')[1].split('"')[0],'base64')
 const n=data.readUInt32LE(12),g=JSON.parse(data.subarray(20,20+n)),root=new T.Group()
 const bones=g.nodes.map(b=>{
  const node=new T.Group();node.name=b.name
  if(b.translation)node.position.fromArray(b.translation)
  if(b.rotation)node.quaternion.fromArray(b.rotation)
  if(b.scale)node.scale.fromArray(b.scale)
  return node
 })
 g.nodes.forEach((b,i)=>b.children?.forEach(c=>bones[i].add(bones[c])))
 for(const i of g.scenes[g.scene||0].nodes)root.add(bones[i])
 const mixer=new T.AnimationMixer(root),actions={}
 function values(i){
  const a=g.accessors[i],v=g.bufferViews[a.bufferView]
  return new Float32Array(data.buffer,data.byteOffset+28+n+(v.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]))
 }
 for(const anim of g.animations){
  const tracks=anim.channels.map(({sampler,target})=>{
   const s=anim.samplers[sampler],rotation=target.path==='rotation',C=rotation?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
   return new C(bones[target.node].name+'.'+({rotation:'quaternion',translation:'position',scale:'scale'}[target.path]),values(s.input),values(s.output))
  })
  const action=actions[anim.name]=mixer.clipAction(new T.AnimationClip(anim.name,-1,tracks))
  if(['Detect','Reach'].includes(anim.name)){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true}
 }
 return {root,bones,mixer,actions}
}
module.exports=function(){
 const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop})
 const dom={firstElementChild:{style:{}},classList:{remove:noop,toggle:noop},addEventListener:noop,style:{},getContext:()=>ctx,replaceChildren:noop,appendChild:noop}
 const scope=vm.createContext({reward:name=>{
  const crypto=require('node:crypto')
  const hash=crypto.createHash('sha256').update(name.toLowerCase()).update(crypto.randomBytes(24)).digest('hex')
  return 'PVC-'+hash.slice(0,20).toUpperCase().match(/.{4}/g).join('-')
 },rig:skeleton(),performance,console,matchMedia:()=>({matches:false}),Audio:class{pause(){}play(){return Promise.resolve()}},innerWidth:800,innerHeight:500,THREE:{...T,WebGLRenderer:class{setSize(){}setPixelRatio(){}}},document:{addEventListener:noop,getElementById:()=>dom,createElement:()=>({...dom}),querySelectorAll:()=>[]},devicePixelRatio:1,addEventListener:noop,requestAnimationFrame:noop})
 const game=['world','portrait','interior','night','village','shift','roadside','merlin','radio','play'].map(read).join('\n').replace('finish();initNight()','groups.clear()')
 return vm.runInContext(game+'\n'+fs.readFileSync(__dirname+'/room.js','utf8'),scope)
}
