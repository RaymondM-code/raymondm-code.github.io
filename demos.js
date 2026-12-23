function startDemos(){
 const PI=Math.PI,{sin,cos}=Math
 const dialog=$('.original-dialog'),tools=$('.demo-tools'),pieces=all('.piece'),stage=$('.stage')
 const descriptions=[
 'Scroll through a six-second campaign film. The camera pulls back as cobalt turns to silver, and reversing your scroll takes you back to the opening shot.',
 'Inspect a sculptural ring from any angle. Switch between chrome, cobalt and copper to see how each finish catches the light.',
 'Step inside a virtual exhibition. Take the guided scroll tour or enter free explore mode to move between the sculptures.',
 'Explore a global event series. Spin the globe or pick a host city to bring it into view.',
 'A live visualizer for a music release. Start the original synth loop to see its beat ripple across the surface.',
 'Look inside a mechanical keyboard switch. Drag the slider to separate the cap, stem, spring and housing.'
 ]
 const cities=[['Lagos',3.38,6.52],['Tokyo',139.7,35.68],['London',-.13,51.5],['New York',-74,40.7],['Sydney',151.2,-33.9]]
 let current=0,cleanup=()=>{},studio
 const detail=$('#detail')
 const extra=document.createElement('canvas')
 extra.width=extra.height=860;extra.tabIndex=0;extra.setAttribute('aria-label','Drag or use arrow keys to rotate the model')
 stage.insertBefore(extra,detail)
 let pitch=.22,yaw=.36,t=0,amount=.76,selected=0
 function background(c,rgb){
   const g=c.createRadialGradient(0,0,0,0,0,550)
   g.addColorStop(0,rgb);g.addColorStop(1,'#050711');c.fillStyle=g;c.fillRect(-500,-500,1000,1000)
 }
 function globe(c){
   const radius=302,d=PI/180
   background(c,'#035672')
   const map=(lon,lat)=>{
     const a=lon*d+yaw,b=lat*d
     const x=cos(b)*sin(a),y=sin(b),z=cos(b)*cos(a)
     return [radius*x,-radius*(y*cos(pitch)-z*sin(pitch)),z*cos(pitch)+y*sin(pitch)]
   }
   c.strokeStyle='#56edff75';c.lineWidth=1.3
   for(let i=1;i<=3;i++){
     c.beginPath();c.ellipse(0,0,317+i*16,317+i*16,0,i,i+4.45);c.stroke()
   }
   const g=c.createRadialGradient(-112,-140,12,0,0,radius)
   g.addColorStop(0,'#175378');g.addColorStop(.92,'#021632');g.addColorStop(1,'#1c84a0')
   c.beginPath();c.arc(0,0,radius,0,PI*2);c.fillStyle=g;c.fill()
   c.strokeStyle='#74cced35'
   for(let n=-180;n<180;n+=15){
     for(let k=0;k<2;k++){
       if(k&&Math.abs(n)>85)continue
       c.beginPath();let moving=false
       for(let i=k?-180:-90;i<=(k?180:90);i+=3){
         const [x,y,z]=k?map(i,n):map(n,i)
         if(z<0){moving=false;continue}
         if(!moving)c.moveTo(x,y);else c.lineTo(x,y)
         moving=true
       }
       c.stroke()
     }
   }
   c.fillStyle='#87eeff';c.beginPath()
   for(let i=0;i<land.length;i+=2){
     const [x,y,z]=map(land[i],land[i+1])
     if(z<0)continue
     const r=1.2+z*1.35;c.moveTo(x+r,y);c.arc(x,y,r,0,PI*2)
   }
   c.fill()
   cities.forEach(([name,lon,lat],i)=>{
     const [x,y,z]=map(lon,lat);if(z<0)return
     c.beginPath();c.arc(x,y,8,0,2*PI);c.fillStyle='#ffb76e';c.fill()
     if(i===selected){
       c.beginPath();c.arc(x,y,16,0,PI*2);c.strokeStyle='white';c.lineWidth=2;c.stroke()
       c.font='500 24px Inter, sans-serif'
       const w=c.measureText(name).width+34
       c.fillStyle='#edfaff';c.beginPath();c.roundRect(x-w/2,y-75,w,45,21);c.fill()
       c.textAlign='center';c.fillStyle='#051225';c.fillText(name,x,y-44)
     }
   })
 }
 function pulse(c){
   background(c,'#40134b')
   const boom=Math.exp(-6*(t%1))
   const rot=Forms.matrix(pitch,yaw,-.22)
   const lines=[]
   for(let j=0;j<80;j++){
     const strip=[]
     for(let i=0;i<=130;i++){
       const u=i/130*2*PI,v=j/79
       const rad=130+v*190+boom*32+24*sin(u*4+t*.7+v*3)
       const x=cos(u)*rad,z=sin(u)*rad
       const y=(68+55*boom)*sin(u*3+v*5-t*.94)+54*cos(u*2-t+v*3)+v*30*sin(u*7-v*4+t)
       const X=x*rot[0]+y*rot[1]+z*rot[2],Y=x*rot[3]+y*rot[4]+z*rot[5]
       strip.push([X,Y])
     }
     lines.push(strip)
   }
   c.globalCompositeOperation='lighter'
   lines.forEach((line,j)=>{
     c.beginPath();line.forEach(([x,y])=>c.lineTo(x,y))
     c.lineWidth=j%5===0?2.25:1.12
     c.strokeStyle='hsla('+(191+j*2.12)+',95%,62%,.72)';c.stroke()
   })
   c.globalCompositeOperation='source-over'
 }
 function parts(c){
   background(c,'#444c6c')
   const m=Forms.matrix(pitch,yaw,0)
   function p(x,y,z){
     return [m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z]
   }
   function line(points,color,width){
     c.beginPath();points.forEach(q=>c.lineTo(q[0],q[1]));c.strokeStyle=color;c.lineWidth=width;c.stroke()
   }
   function block(w,h,d,y,palette,slope=1,x=0,z=0){
     const pts=[-1,1].flatMap(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>p(x+w*a*(s===1?1:slope),y+s*h,z+d*b*(s===1?1:slope))))
     const faces=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]
     faces.map((face,i)=>({face,i,depth:face.reduce((s,k)=>s+pts[k][2],0)})).sort((a,b)=>a.depth-b.depth).forEach(({face,i,depth})=>{
       if(depth<4*p(x,y,z)[2]&&i!==0)return
       c.beginPath();face.forEach(k=>c.lineTo(...pts[k].slice(0,2)));c.closePath()
       c.fillStyle=palette[[0,2,1,2,1,2][i]];c.fill();c.strokeStyle='#ffffff32';c.lineJoin='round';c.lineWidth=2;c.stroke()
     })
   }
   const light=['#f2f4ff','#a9b6cf','#7886a9'],navy=['#55627a','#2d3348','#151b30'],red=['#ffb180','#ff622c','#c73516']
   const k=amount
   block(11,44,9,158+145*k,red,1,-60,-30);block(11,44,9,158+145*k,red,1,60,30)
   block(142,39,142,115+145*k,navy,1.08)
   block(158,10,158,71+145*k,light)
   block(116,8,116,54+145*k,navy)
   const coil=[]
   for(let i=0;i<260;i++){const a=i/259;coil.push(p(39*cos(a*13*PI),52+145*k-a*(76+185*k),39*sin(a*13*PI)))}
   line(coil,'#495277',11);line(coil,'#e3edff',5)
   block(57,15,57,-25-41*k,red)
   block(15,33,49,-62-41*k,red);block(49,33,15,-62-41*k,red)
   const capY=-126-166*k
   block(164,55,164,capY,light,.82)
   const cross=(x,z)=>p(x,capY-56,z)
   line([cross(-24,0),cross(24,0)],'#263557',6);line([cross(0,-24),cross(0,24)],'#263557',6)
 }
 function render(canvas,id,preview=false){
   const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,s=w/(preview?760:860)
   c.save();c.translate(w/2,h/2);c.scale(s,s)
   if(id===3)globe(c)
   if(id===4)pulse(c)
   if(id===5)parts(c)
   c.restore()
 }
 function defaults(id){
   pitch=[.19,.8,-.47][id-3];yaw=[-.28,.36,-.64][id-3];t=.32;amount=.68;selected=0
 }
 all('.thumb').forEach((c,i)=>{defaults(i+3);render(c,i+3,true)})
 let drag
 extra.onpointerdown=e=>{extra.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,pitch,yaw]}
 extra.onpointermove=e=>{
   if(!drag)return
   yaw=drag[3]+(e.clientX-drag[0])*.012
   pitch=Math.max(-1.45,Math.min(current===5?-.1:1.45,drag[2]+(e.clientY-drag[1])*.012))
   render(extra,current)
 }
 extra.onlostpointercapture=()=>drag=null
 extra.onkeydown=e=>{
   if(e.key.startsWith('Arrow')){
     e.preventDefault()
     yaw+=(e.key==='ArrowRight'?.15:e.key==='ArrowLeft'?-.15:0)
     pitch=Math.max(-1.45,Math.min(current===5?-.1:1.45,pitch+(e.key==='ArrowDown'?.12:e.key==='ArrowUp'?-.12:0)))
     render(extra,current)
   }
 }
 function song(){
   const btn=document.createElement('button');btn.className='btn';btn.textContent='Play music';tools.append(btn)
   let audio,frame,beat=0
   function stop(){
     cancelAnimationFrame(frame);audio?.close();audio=null;btn.textContent='Play music'
   }
   function pulseFrame(){
     if(!audio)return
     t=audio.currentTime*2
     if(t>=beat){
       beat=Math.floor(t)+1
       for(const freq of [55,[220,329.63,440,523.25,196,293.66,392,329.63][(beat-1)%8]]){
         const osc=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime
         osc.type=freq===55?'sine':'triangle';osc.frequency.value=freq
         if(freq===55){osc.frequency.setValueAtTime(105,start);osc.frequency.exponentialRampToValueAtTime(48,start+.13)}
         gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(freq===55?.19:.054,start+.018);gain.gain.exponentialRampToValueAtTime(.001,start+.84)
         osc.connect(gain).connect(audio.destination);osc.start();osc.stop(start+.85)
       }
     }
     render(extra,4);frame=requestAnimationFrame(pulseFrame)
   }
   btn.onclick=()=>{
     if(audio){stop();return}
     audio=new AudioContext();audio.resume();beat=0;btn.textContent='Stop music';pulseFrame()
   }
   cleanup=stop
 }
 function open(id){
   cleanup();cleanup=()=>{};current=id
   tools.replaceChildren()
   $('#project-name').textContent=pieces[id].querySelector('strong').textContent
   const plan=dialog.querySelector('.plan-demo')
   plan.dataset.demo=$('#project-name').textContent+' · '+pieces[id].lastElementChild.textContent
   plan.dataset.type=[0,1,2,0,0,1][id]
   $('#description').textContent=descriptions[id]
   extra.style.display=id>=3?'block':'none'
   detail.style.display=id<3?'block':'none'
   if(!dialog.open)dialog.showModal()
   dialog.scrollTop=0
   if(id<3){
     if(!studio)studio=Studio.mount(detail)
     studio.setModel([1,2,0][id],[1,2,0][id],[[.49,.47,-.44],[.68,.29,.36],[-.12,-.22,.52]][id],1.02)
     if(id===1){
       const sw=$('.swatches').cloneNode(true);tools.append(sw)
       const colors=[...sw.children]
       const set=i=>colors.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
       set(2)
       colors.forEach((b,i)=>b.onclick=()=>{set(i);studio.setMaterial(i)})
     }else{
       const link=document.createElement('a');link.className='btn';link.textContent=id===0?'View campaign':'Enter showroom'
       link.href=id===0?'#motion':'#gallery';link.onclick=()=>{dialog.close();followScroll()};tools.append(link)
     }
   }else{
     defaults(id);render(extra,id)
     if(id===3){
       const select=document.createElement('select');select.setAttribute('aria-label','Host city')
       cities.forEach(([name])=>select.add(new Option(name,name)))
       select.onchange=()=>{
         selected=select.selectedIndex;const [,lon,lat]=cities[selected]
         yaw=-lon*PI/180;pitch=lat*PI/180;render(extra,id)
       }
       tools.append(select)
     }else if(id===4)song()
     else{
       tools.innerHTML='<label>Separate parts<input type="range" value="68" min="0" max="100"></label>'
       tools.querySelector('input').oninput=e=>{amount=e.target.value/100;render(extra,id)}
     }
   }
 }
 pieces.forEach((b,i)=>b.onclick=()=>open(i))
 $('.next').onclick=()=>open((current+1)%6)
 $('.close').onclick=()=>dialog.close()
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 dialog.onclose=()=>cleanup()
}

