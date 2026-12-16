const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const stub=fs.readFileSync('check.cjs','utf8').split('vm.runInThisContext')[0]
const source=['world','portrait','interior','night','village','shift','roadside','merlin','radio','play'].map(s=>fs.readFileSync('../village/'+s+'.js','utf8')).join('\n').replace('finish();initNight()', 'finish()')
function player(){
 const context=vm.createContext({require,performance,console,crypto,TextEncoder,setTimeout:()=>{}})
 context.global=context
 vm.runInContext(stub,context)
 vm.runInContext(source,context)
 return code=>vm.runInContext(code,context)
}
async function run(){
 const players=Array.from({length:5},player)
 const pick="p.set(-206,0,93.4);mode='hud';yaw=0;pitch=-.52;move(0);key('KeyF')"
 for(const client of players){
  assert(client('shift.records[1].mesh.visible'))
  client(pick)
  assert(client('shift.carried.has(1)&&!shift.records[1].mesh.visible'))
 }
 const a=players[0],b=players[1]
 const save="p.set(5.71,0,175.1);openPC();depositCards()"
 assert(a('!collected.size'))
 a("p.set(-203.41,0,91.56);items.find(i=>i.clue).act()")
 a(save)
 a('takeCard(2);takeCard(11);village.master=village.manor=true;enemy.root=new T.Group();enemy.loop=[[0,208]];enemy.state="Run";enemy.actions={Run:{}};caught()')
 assert(a('shift.saved.has(1)&&!shift.records[1].mesh.visible&&shift.records[2].mesh.visible&&shift.records[11].mesh.visible&&!shift.carried.size&&village.master&&village.manor&&collected.has("22____")'))
 for(const client of players.slice(1))assert(client('shift.carried.has(1)&&!shift.saved.size&&!shift.records[1].mesh.visible'))
 a("p.set(-140,0,-95.6);mode='hud';yaw=0;pitch=-.52;move(0);key('KeyF')")
 assert(a('shift.carried.has(2)'))
 b('for(let i=0;i<12;i++)takeCard(i)')
 assert.equal(await b('getReward()'),'')
 b(save)
 assert.match(await b('getReward()'),/^PVC-/)
 assert(player()('!shift.carried.size&&!shift.saved.size&&shift.records.every(r=>r.mesh.visible)'))
 console.log('5 independent clients, carry, deposit, capture, keys, respawn, reward and session reset OK')
}
run().catch(e=>{console.error(e);process.exitCode=1})
