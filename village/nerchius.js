// Local environmental storytelling. No gameplay RNG, network or inventory changes.
const cultPrints=(()=>{
 const verses=[
 ['ORWELL WAS FIRST','The first witness','I drew the one I saw between the pines. Someone came back and drew a second shadow.'],
 ['BORN IN DARKNESS','The second shadow','Orwell came first. Nerchius Brizius followed. No one saw him arrive.'],
 ['HE CANNOT SPEAK','The silent one','We used to ask him questions. By morning the same mark would be carved into every door.'],
 ['THE FAITHFUL SCATTERED','The last congregation','The wind took the pages of our book. One turned up here, nailed to the wall from the inside.'],
 ['NERCHIUS BRIZIUS','A prayer in charcoal','Our lord has no voice. When we gather at the temple, we leave one place empty and listen.'],
 ['HE IS COMING','A railway ledger','The last train came through empty. Someone had drawn this on the inside of every carriage.'],
 ['HE IS HERE','The pit of sacrifice','We stood at the rim and counted our shadows. There was one too many.']
 ]
 function print(id){
  return tex(640,800,c=>{
   let seed=9633+id*713
   const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const ink='#171b19',paper=['#d1b582','#beab88','#c9b18a','#d2b780','#bba890','#acb0a0','#b6a18b'][id],red='#9c2719'
   const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
   function line(a,b,x,y,col,w=2){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()}
   function dot(x,y,w,col,h=w){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()}
   function poly(col,...xy){c.fillStyle=col;c.beginPath();for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);c.fill()}
   function text(s,y,size,col){c.fillStyle=col;c.font='bold '+size+'px Georgia,serif';c.textAlign='center';c.fillText(s,320,y,550)}
   function rays(x,y,a,b,col,count=92){
    for(let i=0;i<count;i++){
     let t=TAU*i/count,k=b*(.77+r()*.23)
     line(x+a*Math.cos(t),y+a*Math.sin(t),x+k*Math.cos(t),y+k*Math.sin(t),col,i%4?1.6:3)
    }
   }
   // Broken halo, downward point and three descending strokes.
   function seal(x,y,s,col){
    c.save();c.translate(x,y);c.scale(s,s);c.strokeStyle=col;c.lineWidth=6
    c.beginPath();c.arc(0,0,41,.71,TAU-.71);c.stroke()
    line(-31,-18,0,32,col,5);line(0,32,34,-18,col,5);line(-31,-18,37,-18,col,5)
    for(let i=-1;i<=1;i++)line(15*i,23,15*i,46+(i?0:19),col,4)
    dot(0,-6,6,col);c.restore()
   }
   function robe(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s)
    poly(ink,-72,0,-47,-143,-27,-178,0,-211,33,-172,49,-132,72,0)
    for(let k=0;k<21;k++){let dx=r()*106-53;line(dx,-r()*34,dx*.54,-64-r()*78,'#ddd3aa66',1.4)}
    poly(paper,-30,-144,0,-196,31,-144,0,-115)
    poly(ink,-26,-144,0,-190,26,-144,0,-118)
    c.restore()
   }
   fill(0,0,640,800,paper)
   for(let j=0;j<3;j++){let b=14+j*7;c.strokeStyle=ink;c.lineWidth=j===1?4:1;c.strokeRect(b,b,640-b*2,800-b*2)}
   fill(43,45,554,568,ink)
   c.save();c.beginPath();c.rect(46,48,548,562);c.clip()
   for(let i=0;i<350;i++)dot(47+r()*546,49+r()*550,r()*1.8,'#e6d3ac87')
   if(id===0||id===1||id===5){
    let X=id===0?254:320
    rays(X,267,118,238,paper);dot(X,267,112,red)
    for(let side of [-1,1])for(let n=0;n<14;n++){
     let x=320+side*(98+r()*194),y=570-r()*300
     for(let k=0;k<6;k++)poly(ink,x,y+26*k,x-12-k*5,y+62+k*26,x+12+k*5,y+62+k*26)
     line(x,y,x,610,ink,6)
    }
    if(id===0){
     poly(paper,194,491,323,491,560,612,80,612)
     poly(ink,227,482,276,482,542,613,345,613)
     line(229,494,123,612,ink,18)
     for(const q of [-1,1]){
      line(X+q*13,356,X+q*28,510,ink,20);line(X+q*30,266,X+q*69,427,ink,16)
      for(let k=-2;k<=2;k++)line(X+q*69,424,X+q*69+k*8,461-r()*15,ink,4)
     }
     poly(ink,X-40,255,X+40,255,X+18,377,X-18,377)
     fill(X-38,180,76,79,ink);fill(X-33,185,66,69,paper)
     for(let q of [-1,1])dot(X+q*16,225,4,ink,7)
     fill(X-32,186,64,21,ink);c.fillStyle=paper;c.font='bold 17px monospace';c.textAlign='center';c.fillText('PVC',X,202)
     poly(ink,X-10,239,X+10,239,X,247)
    }else if(id===1){
     dot(320,257,105,ink);dot(320,266,73,red);dot(320,276,70,ink)
     for(let k=0;k<43;k++)line(320,294,80+r()*480,605,'#cbb79766',1)
     robe(320,604,1.43)
    }else{
     for(let q of [-1,1])line(320,334,320+q*172,610,paper,7)
     for(let k=1;k<=15;k++){let d=1.26**k*7;line(320-d*.76,336+d,320+d*.76,336+d,paper,1+d*.034)}
     dot(320,283,79,ink);fill(241,281,158,65,ink);seal(320,262,.94,paper)
    }
   }else if(id===2){
    dot(320,304,211,red);rays(320,300,73,214,paper)
    robe(320,647,2.6)
    for(let i=-3;i<=3;i++)line(320+i*14-6,261,320+i*14+5,292,red,7)
    line(260,277,380,277,red,6)
   }else if(id===3){
    dot(320,238,150,paper)
    for(let k=0;k<46;k++){
     let x=75+r()*490,y=90+r()*287
     poly(k%4?ink:red,x,y,x+13,y-4,x+29,y-26,x+23,y)
     line(x-42,y+20,x-5,y+4,'#95785a',1)
    }
    for(let i=-2;i<=2;i++)robe(320+i*115,574+Math.abs(i)*15,1.5-.21*Math.abs(i))
   }else if(id===4){
    rays(320,278,117,282,paper);dot(320,278,115,red);seal(320,260,1.7,ink)
    for(let i=0;i<9;i++)fill(218-i*19,413+i*22,204+i*38,13,paper)
    for(let q of [-1,1])robe(320+q*191,538,1.09)
   }else{
    for(let k=0;k<40;k++){let a=252-k*5;dot(320,344,a,k%2?ink:red,a*.57)}
    dot(320,344,180,ink,98);seal(320,329,1.36,paper)
    for(let i=-2;i<=2;i++)robe(320+i*105,235-12*Math.abs(i),.71)
    for(let k=0;k<42;k++){let x=151+r()*340;line(x,404+r()*59,x,487+r()*122,red,r()*5)}
   }
   c.restore()
   text(verses[id][0],680,48,id===6?red:ink)
   for(let q of [-1,1])line(320+q*52,732,320+q*263,732,red,2)
   seal(320,729,.61,red)
   for(let j=0;j<15800;j++)fill(r()*640,r()*800,1+r()*3,1+r()*2,r()<.5?'#0806052a':'#ebcf9b30')
   for(let i=0;i<55;i++)line(r()*640,0,r()*640,800,'#b8956311',r()*2)
   for(const x of [23,617])for(const y of [23,777]){dot(x+2,y+3,9,'#482514');dot(x,y,7,'#655749');line(x-4,y+1,x+3,y-2,ink,2)}
  })
 }
 return verses.map(([quote,title,copy],id)=>{
  const h=houses[id+1],b=bunkers[id-4]
  const x=b?b.x+4.109:h.X+(id===1?2.59:id===3?-2.12:-2.59)
  const y=id===3?5.12:id===5?1.49:1.84,z=b?b.z-4.41:id===3?h.Z-1.45:h.Z-h.D+.146
  const map=print(id),w=id===5?1.46:b?1.68:id===3?1.65:1.26
  const o=flat(map,x,y,z,w,w*1.25,0,(b||id===3)?-pi/2:0)
  o.material.emissiveMap=map;o.material.emissive.setHex(0x39332e)
  o.rotateZ([-.024,.04,-.015,.017,-.035,.016,-.02][id])
  const valid=()=>b?vault(p.x,p.z)===b:coord(p.x,p.z)===h&&Math.abs(p.y+1.7-y)<1.3
  item(x,y,z,'Inspect the broken halo',()=>{
   if(!valid())return
   inspect(title,copy,map.image.toDataURL('image/jpeg',.91))
  })
  items.at(-1).canRead=valid
  return {o,quote,title,entry:items.at(-1),b}
 })
})()
