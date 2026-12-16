// The menu and the receiver share a track, but have independent outputs.
const receiver=new Audio(theme.src)
receiver.loop=true
receiver.volume=0
const station={start:0,offset:0,next:0,check:0,writing:false,serial:0,
 online:typeof location!=='undefined'&&/^https?:$/.test(location.protocol)}
function radioVolume(distance){
 return .16*Math.max(0,1-Math.max(0,distance-1)/15)**2
}
function stationTime(now,length){
 return Math.max(0,now+station.offset-station.start)/1000%length
}
function unlockRadio(){
 if(station.ready||!audio)return
 try{
  const node=audio.createMediaElementSource(receiver),gain=audio.createGain()
  gain.gain.value=0;node.connect(gain).connect(audio.destination)
  station.gain=gain.gain;receiver.volume=1
 }catch{}
 station.ready=true
 receiver.play().then(()=>{if(!radioOn)receiver.pause()}).catch(()=>{})
}
function tune(start){
 if(station.start===start)return
 station.start=start;radioOn=!!start;station.check=0
 if(!radioOn)receiver.pause()
 if(typeof dialLamp!=='undefined'&&dialLamp)dialLamp.material.color.set(radioOn?0xffc35c:0x573e27)
}
async function syncStation(set){
 const write=set!==undefined
 if(station.writing)return
 const id=++station.serial,when=Date.now()
 station.writing=write
 try{
  const r=await fetch('/api/radio'+(write?'?set='+(set?'on':'off'):''),{method:write?'POST':'GET',cache:'no-store',headers:{'X-Village':'radio'},signal:AbortSignal.timeout(5000)})
  if(!r.ok)throw Error('Radio unavailable')
  const data=await r.json()
  if(id!==station.serial)return
  if(!Number.isFinite(data.start)||!Number.isFinite(data.now))throw Error()
  station.offset=data.now-(when+Date.now())/2
  tune(data.start)
 }catch{
  if(write)say('Radio offline · Try again')
 }finally{if(id===station.serial){station.writing=false;station.next=Date.now()+2200}}
}
function switchRadio(){
 if(typeof sendLive==='function')return sendLive({type:'radio'})
 sound();unlockRadio()
 if(station.online)syncStation(!radioOn)
 else tune(radioOn?0:Date.now())
}
function radioFrame(){
 if(!begun||document.hidden)return
 const now=Date.now()
 if(station.online&&now>=station.next&&!station.writing){
  station.next=now+6000;syncStation()
 }
 const volume=radioOn?radioVolume(Math.hypot(p.x-.82,p.z-176.24,p.y+.49)):0
 if(station.gain)station.gain.setTargetAtTime(volume,audio.currentTime,.06)
 else receiver.volume=volume
 if(!volume){if(!receiver.paused)receiver.pause();station.check=0;return}
 if(now<station.check)return
 station.check=now+1000
 if(Number.isFinite(receiver.duration)&&receiver.duration>0){
  const t=stationTime(now,receiver.duration)
  if(receiver.paused||Math.abs(receiver.currentTime-t)>.55)receiver.currentTime=t
 }
 if(receiver.paused)receiver.play().catch(()=>{})
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)receiver.pause()
 else station.next=station.check=0
})
