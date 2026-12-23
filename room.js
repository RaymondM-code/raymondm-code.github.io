function galleryRoom(){
 const T=THREE,$=s=>document.querySelector(s),canvas=$('#world'),area=$('#gallery'),room=$('.room')
 const camera=new T.PerspectiveCamera(64,1,.06,65)
 const scene=new T.Scene(),V=T.Vector3
 const labels=[...document.querySelectorAll('.labels button')]
 const clamp=(t,a=0,b=1)=>Math.min(b,Math.max(a,t)),ease=x=>x*x*(3-2*x)
 const spots=[[-3.55,2.05,3.5],[3.5,2.05,-.7],[-1.4,2.05,-6.1],[0,2,-11.9]]
 const stops=[0,.215,.42,.625,.805,1]
 const steps=[[0,2.55,11,0,1.7,-1],[-2.1,2.1,7.35,...spots[0]],[2,2,3.22,...spots[1]],[.18,2,-2.35,...spots[2]],[0,1.94,-8,0,2,-12],[0,2,-14.15,0,2,-17]]
 let free=false,enabled=false,initialized=false,frame=0,drag=null,progress=0,yaw=0,pitch=0,last=0,door=0,renderer,ctx,goal=null,travel=null,keys={}
 const sculpts=[],doors=[],fallback=[],colors=[0x3a62ff,0xff6529,0x7995ff]
 let W,H
 const frameMaterial=new T.MeshBasicMaterial({color:0x96b2ff})
 function init(){
   initialized=true
   const gl=canvas.getContext('webgl2',{antialias:true})||canvas.getContext('webgl',{antialias:true})
   if(!gl){
     ctx=canvas.getContext('2d')
     for(let i=0;i<3;i++){
       const img=new Image()
       img.onload=drawLater;img.src='project'+(i+1)+'.webp';fallback.push(img)
     }
     return
   }
   renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
   renderer.setPixelRatio(Math.min(devicePixelRatio,window.liteMode?1:1.6))
   scene.background=new T.Color(0x081024)
   scene.fog=new T.FogExp2(0x0b142b,.027)
   const standard=color=>new T.MeshStandardMaterial({color,metalness:.24,roughness:.42})
   const panel=standard(0x444958),coal=standard(0x191e2a),silver=standard(0x6f7485)
   const soft=new T.MeshBasicMaterial({color:0xe7f1ff})
   const blue=new T.MeshBasicMaterial({color:0x456eff})
   const add=(geo,mat,x,y,z,parent=scene)=>{
     const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);parent.add(obj);return obj
   }
   const box=(x,y,z,w,h,d,m=panel,parent)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,parent)
   const point=(x,y,z,color,intensity,dist)=>{
     const l=new T.PointLight(color,intensity,dist,1.6);l.position.set(x,y,z);scene.add(l)
   }
   scene.add(new T.HemisphereLight(0xc7d7ff,0x746d94,1.68))
   const key=new T.DirectionalLight(0xf5f6ff,1.9);key.position.set(5,7,4);scene.add(key)
   box(0,7.15,0,18,.3,26,coal);box(0,3.5,13,17,7,.3)
   for(const side of [-1,1]){
     box(8.6*side,3.5,0,.3,7,26)
     box(5.4*side,3.5,-12.2,6.8,7,.36,coal)
     for(let i=0;i<11;i++)box(side*(2.5+i*.55),3.5,-11.89,.12,7,.3,panel)
     box(2.07*side,2.45,-11.87,.09,4.9,.16,frameMaterial)
     box(8.08*side,.09,0,.1,.08,25,blue)
     box(side*5.6,6.83,0,.17,.11,25,soft)
     for(let i=-12;i<=12;i+=3){
       box(8.22*side,3.5,i,.48,7,.22,coal)
       box(7.96*side,3.5,i,.04,6.9,.08,soft)
     }
     const g=new T.Group();scene.add(g);doors.push(g)
     box(0,2.45,-12.11,2,4.9,.21,panel,g)
     box(-side*.96,2.45,-11.99,.035,4.85,.025,soft,g)
     for(let i=0;i<5;i++)box(side*(.3+i*.13),2.45,-11.99,.03,4.8,.026,coal,g)
   }
   box(0,6,-12.1,4.1,2.2,.4,coal)
   box(0,4.92,-11.87,4.22,.09,.16,frameMaterial)
   box(0,3,-16.4,13,8,.2,new T.MeshBasicMaterial({color:0x0b0818}))
   const city=new T.TextureLoader().load('jackpackz-portal.jpg',drawLater)
   city.colorSpace=T.SRGBColorSpace
   add(new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({map:city,fog:false}),0,2.55,-16)
   point(0,2,-10.8,0x345fff,24,6)
   for(let i=-12;i<13;i+=3){
     box(0,6.91,i,16.5,.2,.13,panel)
     box(0,6.79,i,3.7,.032,.092,soft)
   }
   const floor=new T.MeshStandardMaterial({color:0x333844,roughness:.27,metalness:.44,transparent:true,opacity:.82,depthWrite:false})
   box(0,-.06,.5,18,.1,28,floor)
   for(let i=-8;i<=8;i+=2)box(i,.002,0,.012,.004,26,coal)
   for(let i=-12;i<=12;i+=2)box(0,.002,i,17,.005,.012,coal)
   for(const side of [-1,1])box(1.03*side,.01,-8.6,.038,.014,6.5,frameMaterial)
   const loader=new T.TextureLoader()
   spots.slice(0,3).forEach(([x,y,z],i)=>{
     const group=new T.Group();group.position.set(x,0,z);scene.add(group)
     const cyl=(r,h,y,m)=>add(new T.CylinderGeometry(r,r,h,80),m,0,y,0,group)
     cyl(1.34,.58,.35,coal);cyl(1.36,.04,.65,soft);cyl(1.31,.045,.695,silver);cyl(1.28,.055,.04,blue)
     cyl(1.88,.15,6.75,coal);cyl(1.65,.045,6.65,soft)
     const ring=add(new T.TorusGeometry(1.57,.018,6,96),soft,0,.015,0,group);ring.rotation.x=Math.PI/2
     point(x,3.75,z,colors[i],18,7)
     const kind=[1,2,0][i],raw=Forms.model(kind,i===0?432:224,68)
     const geom=new T.BufferGeometry()
     const buffer=new T.InterleavedBuffer(raw.verts,7)
     geom.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
     geom.setAttribute('normal',new T.InterleavedBufferAttribute(buffer,3,3))
     geom.setIndex(new T.BufferAttribute(raw.indices,1))
     const map=loader.load('light'+kind+'.jpg',drawLater)
     map.colorSpace=T.SRGBColorSpace
     const mat=new T.MeshMatcapMaterial({matcap:map,side:T.DoubleSide})
     const obj=add(geom,mat,0,y,0,group)
     obj.scale.setScalar(.36);obj.rotation.set(.43,.26,.3)
     const mirror=group.clone();mirror.scale.y=-1;scene.add(mirror)
     sculpts.push([obj,mirror.children.at(-1)])
   })
 }
 function resize(){
   W=canvas.clientWidth;H=canvas.clientHeight
   camera.aspect=W/H;camera.fov=Math.min(106,Math.max(56,65/(camera.aspect**.52)))
   camera.updateProjectionMatrix()
   if(renderer){renderer.setPixelRatio(Math.min(devicePixelRatio,window.liteMode?1:1.6));renderer.setSize(W,H,false)}
   if(ctx){canvas.width=W;canvas.height=H}
   drawLater()
 }
 function project(x,y,z){
   const v=new V(x,y,z).project(camera)
   return [(v.x+1)*W/2,(1-v.y)*H/2,v.z<1&&v.z>-1]
 }
 function flat(){
   const c=ctx,poly=(points,color)=>{
     const q=points.map(p=>project(...p))
     if(!q.every(p=>p[2]))return
     c.beginPath();q.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=color;c.fill()
   }
   const g=c.createLinearGradient(0,0,0,H)
   g.addColorStop(0,'#22283a');g.addColorStop(.46,'#47547b');g.addColorStop(.48,'#2e3958');g.addColorStop(1,'#080a10')
   c.fillStyle=g;c.fillRect(0,0,W,H)
   for(let z=-12;z<13;z+=2)for(const s of [-1,1]){
     poly([[s*8,0,z],[s*8,7,z],[s*8,7,z+.12],[s*8,0,z+.12]],'#c2d4ff')
     poly([[0,0,z],[s*8,0,z],[s*8,0,z+.022],[0,0,z+.022]],'#151928')
     poly([[0,7,z],[s*5,7,z],[s*5,7,z+.11],[0,7,z+.11]],'#e4edff')
   }
   poly([[-2,0,-12],[2,0,-12],[2,5,-12],[-2,5,-12]],'#7999ff')
   for(const s of [-1,1])poly([[s*(door*2+.03),0,-11.9],[s*2,0,-11.9],[s*2,4.9,-11.9],[s*(door*2+.03),4.9,-11.9]],'#111727')
   for(const i of [2,1,0]){
     const [x,y,z]=spots[i],[a,b,ok]=project(x,y,z)
     if(!ok)continue
     const r=Math.abs(b-project(x,y+1.25,z)[1])
     if(r<1||r>H*4)continue
     c.fillStyle='#0c1221';c.fillRect(a-r,b+r,r*2,r*.57);c.fillStyle='#d3e2ff';c.fillRect(a-r,b+r,r*2,3)
     c.save();c.beginPath();c.arc(a,b,r*.94,0,Math.PI*2);c.clip()
     if(fallback[i].naturalWidth)c.drawImage(fallback[i],a-r,b-r,r*2,r*2)
     c.restore()
   }
 }
 function tour(t){
   let i=0
   while(i<4&&stops[i+1]<t)i++
   const a=steps[i],b=steps[i+1],k=ease((t-stops[i])/(stops[i+1]-stops[i]))
   const p=a.map((v,j)=>v+(b[j]-v)*k)
   if(i===0&&W/H<.78)p[2]+=1.33*(1-k)
   camera.position.set(...p.slice(0,3));camera.lookAt(...p.slice(3))
   door=ease(clamp((t-.79)/.115))
 }
 function drawLater(){if(enabled&&!frame)frame=requestAnimationFrame(draw)}
 function draw(now){
   frame=0;if(!enabled)return
   const dt=Math.min((now-last)/1000,.05);last=now
   if(!free){
     if(travel){
       const k=clamp((now-travel.start)/travel.ms)
       progress=travel.from+(travel.to-travel.from)*ease(k)
       if(k>=1){travel=null;window.scrollTo({top:area.offsetTop+progress*(area.offsetHeight-room.offsetHeight),behavior:'instant'})}
     }else progress=clamp(-area.getBoundingClientRect().top/(area.offsetHeight-room.offsetHeight))
     tour(progress)
   }else{
     const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)
     const r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)
     if(f||r){goal=null;move(r*dt*4,f*dt*4)}
     if(goal){
       const alpha=1-Math.exp(-dt*5)
       camera.position.lerp(goal.p,alpha)
       yaw+=Math.atan2(Math.sin(goal.a-yaw),Math.cos(goal.a-yaw))*alpha;pitch*=1-alpha
       if(camera.position.distanceTo(goal.p)<.02)goal=null
     }
     door=clamp((-camera.position.z-7.4)*.34)
     camera.rotation.set(pitch,yaw,0,'YXZ')
   }
   camera.updateMatrixWorld()
   doors.forEach((d,i)=>d.position.x=(i?1:-1)*(1+door*2.08))
   sculpts.forEach(([a,b],i)=>a.rotation.y=b.rotation.y=.16+i*.3+camera.position.z*.105)
   if(renderer)renderer.render(scene,camera);else flat()
   const occupied=[]
   labels.forEach((label,i)=>{
     const [x,y,z]=spots[i],p=project(x,i===3?2:.84,z)
     const show=p[2]&&p[0]>56&&p[0]<W-56&&p[1]>92&&p[1]<H*.765&&(i<3||camera.position.z<-2)&&!occupied.some(q=>Math.abs(q[0]-p[0])<112&&Math.abs(q[1]-p[1])<44)
     label.hidden=!show
     if(show){label.style.left=p[0]+'px';label.style.top=p[1]+'px';occupied.push(p)}
   })
   document.querySelector('.room-ui').style.opacity=free?1:clamp((.91-progress)/.045);room.inert=!free&&progress>.924
   $('.curtain').style.opacity=free?0:clamp((progress-.88)/.071)
   $('#location').textContent=free?'Free explore':progress<.13?'Form Room':progress<.32?'Resonance':progress<.53?'Helix':progress<.72?'Continuum':'Jack Packz'
   if(free||travel)drawLater()
 }
 function move(r,f){
   const p=camera.position
   p.x=clamp(p.x+r*Math.cos(yaw)-f*Math.sin(yaw),-7.5,7.5)
   p.z=clamp(p.z-r*Math.sin(yaw)-f*Math.cos(yaw),-11.24,11.75)
   for(const [x,,z] of spots.slice(0,3)){
     const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)
     if(d<1.85){p.x=x+dx*1.85/d;p.z=z+dz*1.85/d}
   }
   if(p.z<-10.95&&Math.abs(p.x)<1.72)go(3)
 }
 function toggle(on){
   if(free===on)return
   free=on;travel=null;keys={};goal=null
   room.classList.toggle('exploring',on)
   $('.free').textContent=on?'Exit explore':'Free explore'
   $('#tips').textContent=on?'Drag to look · Tap the floor to move · WASD or arrow keys':'Scroll to walk or select a sculpture'
   document.body.style.overflow=on?'hidden':''
   if(on){
     const dir=camera.getWorldDirection(new V())
     yaw=Math.atan2(-dir.x,-dir.z);pitch=Math.asin(dir.y)
     camera.position.y=2
     if(camera.position.z<-10.4)camera.position.z=-10.4
     if(area.getBoundingClientRect().top>0||area.getBoundingClientRect().bottom<innerHeight)window.scrollTo({top:area.offsetTop,behavior:'instant'})
     canvas.focus({preventScroll:true})
   }
   drawLater()
 }
 function go(i){
   if(free&&i<3){
     const p=new V(...steps[i+1].slice(0,3))
     goal={p,a:Math.atan2(p.x-spots[i][0],p.z-spots[i][2])};return
   }
   if(free)toggle(false)
   if(i===3){document.getElementById('work').scrollIntoView({behavior:'smooth'});return}
   const dest=area.offsetTop+stops[i+1]*(area.offsetHeight-room.offsetHeight)
   window.scrollTo({top:dest,behavior:'smooth'})
 }
 labels.forEach((b,i)=>b.onclick=()=>go(i))
 $('.free').onclick=()=>toggle(!free)
 addEventListener('keydown',e=>{
   if(!free)return
   if(e.key==='Escape'){toggle(false);return}
   keys[e.code]=true;if(e.key.startsWith('Arrow'))e.preventDefault()
 })
 addEventListener('keyup',e=>delete keys[e.code])
 addEventListener('blur',()=>keys={})
 document.querySelectorAll('a,header button').forEach(a=>a.addEventListener('click',()=>toggle(false)))
 canvas.addEventListener('pointerdown',e=>{
   drag={x:e.clientX,y:e.clientY,yaw,pitch};canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
   if(!drag||!free)return
   goal=null;yaw=drag.yaw-(e.clientX-drag.x)*.005;pitch=clamp(drag.pitch-(e.clientY-drag.y)*.004,-.92,.82)
 })
 canvas.addEventListener('pointerup',e=>{
   if(!drag||Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>8){drag=null;return}
   drag=null
   const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
   for(let i=0;i<4;i++){
     const [a,b,ok]=project(...spots[i])
     const r=Math.abs(b-project(spots[i][0],3.55,spots[i][2])[1])
     if(ok&&Math.hypot(x-a,y-b)<r){go(i);return}
   }
   if(!free)return
   const dir=new V(x/W*2-1,1-y/H*2,.5).unproject(camera).sub(camera.position).normalize()
   if(dir.y<-.02){
     const p=camera.position.clone().addScaledVector(dir,Math.min(6,-2/dir.y))
     p.y=2;p.z=clamp(p.z,-10.85,11.5);p.x=clamp(p.x,-7.5,7.5)
     for(const [x,,z] of spots.slice(0,3))if(Math.hypot(p.x-x,p.z-z)<1.7)return
     goal={p,a:yaw}
   }
 })
 canvas.addEventListener('pointercancel',()=>drag=null)
 canvas.addEventListener('wheel',e=>{if(free){e.preventDefault();goal=null;move(0,clamp(e.deltaY/150,-1,1))}},{passive:false})
 new IntersectionObserver(([e])=>{
   enabled=e.isIntersecting
   if(enabled){if(!initialized)init();resize()}
   else if(free)toggle(false)
 },{rootMargin:'200px'}).observe(area)
 addEventListener('resize',()=>{if(initialized)resize()})
 addEventListener('scroll',drawLater,{passive:true})
}


