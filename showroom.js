;(()=>{
const T=THREE,$=s=>document.querySelector(s),el=(name,css,txt)=>{const o=document.createElement(name);if(css)o.className=css;if(txt)o.textContent=txt;return o}
const floors=[
 ['Automotive','Velo GT','Choose a paint finish, swap the wheels and open the doors.','#9099ab',1],
 ['Real estate','Skyline residence','Walk between the living spaces. Drag to look around, then try the same view after sunset.','#b59879',2],
 ['Fashion','Pace runner','Pair an upper with a trim colour, then compare the way suede and satin catch the light.','#97a9b2',1],
 ['Watches','Meridian','Inspect the moving gear train up close and try a different strap.','#444352',1],
 ['Furniture','Forma sofa','Arrange a seating area, then compare fabrics against the same wood finish.','#d3beaa',1],
 ['Fragrance','Veil','Explore three scent profiles and lift the cap to see the atomizer.','#bd9c84',0],
 ['Drinks','Zest','Scroll over the can, swipe vertically or drag the slider to direct the product reveal.','#cf7445',0],
 ['Technology','Prime 50','Pull a camera lens apart to see the elements and change the finish of its focus ring.','#8394ac',1]
]
const modal=$('#showroom'),grid=$('.industry-grid'),list=$('.floor-list'),view=$('#exhibit'),panel=$('.floor-content'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
const cards=[],cache=new Map(),tmp=el('canvas'),v=(...a)=>new T.Vector3(...a)
let renderer,environment,selected=-1,active,drag,start=0,anim=0,doorTimer,comparison=false,prevTime=0,spin=.32,low=false
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function setup(){
 if(renderer||low)return
 const gl=tmp.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})||tmp.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true})
 if(!gl){low=true;return}
 renderer=new T.WebGLRenderer({canvas:tmp,context:gl,antialias:true,alpha:true,preserveDrawingBuffer:true})
 const bytes=new Uint8Array(512*256*4)
 for(let y=0;y<256;y++)for(let x=0;x<512;x++){
   const k=(y*512+x)*4,sky=y>127
   const bright=sky&&(y>215||x%128<32||y<136)
   const val=bright?250:sky?93:38
   bytes.set([val,val,Math.min(255,val+12),255],k)
 }
 const tex=new T.DataTexture(bytes,512,256);tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
 const gen=new T.PMREMGenerator(renderer);environment=gen.fromEquirectangular(tex).texture
 gen.dispose();tex.dispose()
}
function build(i){
 setup()
 if(cache.has(i))return cache.get(i)
 const scene=new T.Scene(),root=new T.Group();scene.add(root)
 const api=Atelier[i](root)
 const camera=new T.PerspectiveCamera(36,1,.04,100)
 const hemi=new T.HemisphereLight(0xe4ebff,0xe1c8b6,1.36)
 const key=new T.DirectionalLight(0xfff8ee,2.14);key.position.set(-4,7,4)
 const back=new T.DirectionalLight(0xd9e7ff,1.56);back.position.set(5,2,-4)
 scene.add(key,hemi,back);if(!api.room)scene.environment=environment
 const model={scene,root,api,camera,hemi,key,back,rot:api.rot?.slice()||[0,0,0],index:i,zoom:1}
 if(api.room){camera.position.fromArray(api.stations[0]);model.target=v(...api.stations[0].slice(3))}
 cache.set(i,model);return model
}
// Software path for devices without hardware acceleration.
function fallback(m,c,w,h){
 const {camera,scene}=m
 camera.updateMatrixWorld();scene.updateMatrixWorld(true)
 const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const faces=[],light=v(-.4,.86,.48).normalize()
 scene.traverseVisible(obj=>{
  if(!obj.isMesh)return
  const a=obj.geometry.attributes.position,idx=obj.geometry.index?.array
  const world=Array.from({length:a.count},(_,j)=>v().fromBufferAttribute(a,j).applyMatrix4(obj.matrixWorld))
  const pts=world.map(q=>q.clone().applyMatrix4(vp))
  for(let k=0;k<(idx?.length||a.count);k+=3){
   const A=idx?idx[k]:k,B=idx?idx[k+1]:k+1,C=idx?idx[k+2]:k+2
   const p=pts[A],q=pts[B],r=pts[C]
   if(Math.max(p.z,q.z,r.z)>1||Math.min(p.z,q.z,r.z)<-1)continue
   const n=world[B].clone().sub(world[A]).cross(world[C].clone().sub(world[A])).normalize()
   const factor=(m.api.night?.28:1)*(.43+.66*Math.abs(n.dot(light)))
   faces.push([p.z+q.z+r.z,p,q,r,'#'+obj.material.color.clone().multiplyScalar(factor).getHexString()])
  }
 })
 faces.sort((a,b)=>b[0]-a[0]);c.lineWidth=.65
 for(const [,a,b,d,fill] of faces){
  c.beginPath();for(const o of [a,b,d])c.lineTo(w*(1+o.x)/2,h*(1-o.y)/2)
  c.closePath();c.fillStyle=c.strokeStyle=fill;c.fill();c.stroke()
 }
}
function render(m,target,thumb=false){
 const {scene,camera,root,api,rot,index}=m,w=target.width,h=target.height
 camera.aspect=w/h;camera.updateProjectionMatrix()
 if(api.room){
   const dir=m.target.clone().sub(camera.position).normalize()
   dir.applyAxisAngle(v(0,1,0),rot[1]);dir.y+=rot[0]
   camera.lookAt(camera.position.clone().add(dir))
   m.key.intensity=api.night?.11:1.9;m.hemi.intensity=api.night?.24:1.43;m.back.intensity=api.night?.2:.67
 }else{
   camera.position.set(0,0,api.radius*([0,2,4,7].includes(index)?2.87:3.32)/Math.min(1,camera.aspect)/m.zoom)
   if(!api.campaign)root.rotation.set(...rot,'YXZ')
 }
 api.animate?.(thumb?1:performance.now()/1000)
 const c=target.getContext('2d')
 const col=floors[index][3],g=c.createRadialGradient(.37*w,.26*h,0,.42*w,.36*h,.92*w)
 g.addColorStop(0,api.night?'#191a32':col);g.addColorStop(1,api.night?'#0a0c16':new T.Color(col).multiplyScalar(.4).getStyle())
 c.fillStyle=g;c.fillRect(0,0,w,h)
 if(!api.room){
   c.save();c.translate(w/2,h*(index===0?.69:index===4?.71:.877));c.scale(1,.135)
   const radius=w*.465,shadow=c.createRadialGradient(0,0,0,0,0,radius)
   shadow.addColorStop(0,'#04061156');shadow.addColorStop(1,'#04061100')
   c.fillStyle=shadow;c.fillRect(-radius,-radius,2*radius,2*radius);c.restore()
 }
 if(renderer){
   if(tmp.width!==w||tmp.height!==h)renderer.setSize(w,h,false)
   renderer.render(scene,camera);c.drawImage(tmp,0,0)
 }else fallback(m,c,w,h)
}
function redraw(){
 if(!active||!modal.open||panel.hidden)return
 const r=window.liteMode||low?1:Math.min(1.6,devicePixelRatio)
 const w=Math.max(2,Math.round(view.clientWidth*r)),h=Math.max(2,Math.round(view.clientHeight*r))
 if(w!==view.width||h!==view.height){view.width=w;view.height=h}
 render(active,view)
}
function loop(now){
 anim=0
 if(modal.open&&active&&!panel.hidden){
   if(active.travel){
     const t=clamp((now-active.travel.at)/950,0,1),k=t*t*(3-2*t),a=active.travel
     active.camera.position.lerpVectors(a.from,a.to,k);active.target.lerpVectors(a.look,a.atTarget,k)
     if(t>=1){active.travel=null;active.dirty=true}
   }
   if(active.travel||active.api.animate||active.dirty){redraw();active.dirty=false}
   if(active.travel||(active.api.animate&&!window.liteMode&&!reduced.matches&&!low))request()
 }else if(!modal.open&&comparison&&!window.liteMode&&!reduced.matches&&!low){
   if(now-prevTime>55){prevTime=now;spin+=.019;drawComparison()}
   request()
 }
}
function request(){if(!anim)anim=requestAnimationFrame(loop)}
function dirty(){if(active)active.dirty=true;request()}
function change(c,i){
 c.set(i)
 if(active.api.room&&c.name==='Walk to'){
   const end=active.api.stations[i]
   active.rot=[0,0,0]
   active.travel={from:active.camera.position.clone(),to:v(...end.slice(0,3)),look:active.target.clone(),atTarget:v(...end.slice(3)),at:performance.now()-(reduced.matches||low?1000:0)}
 }
 $('.floor-note').textContent=active.api.note||''
 dirty()
}
function controls(){
 const area=$('.choices');area.replaceChildren()
 for(const c of active.api.controls){
   const field=el('fieldset'),title=el('legend',null,c.name)
   field.append(title)
   if(c.range){
     const input=el('input');input.type='range';input.min=0;input.max=100;input.value=Math.round(c.value*100)
     input.setAttribute('aria-label',c.name);input.oninput=()=>change(c,input.value/100)
     field.append(input)
   }else{
     c.items.forEach((item,j)=>{
       const b=el('button','pick',item);b.setAttribute('aria-pressed',j===0)
       if(c.colors){const sw=el('i');sw.style.background=c.colors[j];b.prepend(sw)}
       b.onclick=()=>{field.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',el===b));change(c,j)}
       field.append(b)
     })
   }
   area.append(field)
 }
}
function clearModel(i){
 const data=cache.get(i)
 if(!data)return
 const materials=new Set()
 data.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)materials.add(o.material)})
 materials.forEach(m=>{m.map?.dispose();m.dispose()});cache.delete(i)
}
function select(i,reset=false){
 clearTimeout(doorTimer)
 if(selected>=0)clearModel(selected)
 selected=i
 const [type,name,desc]=floors[i]
 list.hidden=true;panel.hidden=false
 if(!modal.open)modal.showModal()
 active=build(i)
 $('.floor-index').textContent='Floor '+(i+1)+' / 8'
 $('#floor-type').textContent=type;$('.floor-desc').textContent=desc
 $('.request-project').dataset.demo=name+' · '+type
 $('.request-project').dataset.type=floors[i][4]
 $('#floor-name').textContent=name;$('.floor-note').textContent=active.api.note||''
 $('.instructions').textContent=active.api.room?'Drag to look around':active.api.campaign?'Scroll to animate':'Drag to rotate'
 $('.floor-reset').textContent='Reset'
 view.setAttribute('aria-label',$('.instructions').textContent)
 controls()
 modal.scrollTop=0;$('.floor-controls').scrollTop=0
 const cabin=$('.cabin');cabin.classList.remove('moving')
 if(!reset&&!window.liteMode&&!reduced.matches){
   void cabin.offsetWidth;cabin.classList.add('moving')
   doorTimer=setTimeout(()=>cabin.classList.remove('moving'),1050)
 }
 dirty()
}
function picker(){
 panel.hidden=true;list.hidden=false;$('.floor-index').textContent='Industry directory'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;$('.floor-controls').scrollTop=0
 list.querySelector('button').focus({preventScroll:true})
}
function alterCampaign(delta){
 const slider=$('.choices input')
 slider.value=Number(slider.value)+delta;slider.oninput()
}
view.onwheel=e=>{
 if(!active?.api.campaign)return
 e.preventDefault();alterCampaign(e.deltaY*.079)
}
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
view.onlostpointercapture=()=>drag=null
view.onpointermove=e=>{
 if(!drag||!active)return
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(active.api.campaign)alterCampaign(-dy*.6+dx*.5)
 else {
   active.rot[1]+=dx*.011
   active.rot[0]=clamp(active.rot[0]+dy*.009,active.api.room?-.78:-1.1,1.35)
 }
 drag=[e.clientX,e.clientY];dirty()
}
view.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 const step=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1
 if(active.api.campaign)alterCampaign(5*step)
 else active.rot[e.key==='ArrowUp'||e.key==='ArrowDown'?0:1]+=step*.13
 dirty()
}
$('.floor-reset').onclick=()=>select(selected,true)
$('.next-floor').onclick=()=>select((selected+1)%8)
$('.all-floors').onclick=picker;$('.elevator-open').onclick=picker
$('.floor-close').onclick=()=>modal.close()
modal.onclose=()=>{clearModel(selected);active=null;selected=-1;request()}
modal.onclick=e=>{if(e.target===modal)modal.close()}
floors.forEach(([type,title,,color],i)=>{
 const button=el('button','floor-card'),canvas=el('canvas')
 canvas.width=620;canvas.height=472;canvas.style.background=color
 button.setAttribute('aria-haspopup','dialog')
 button.append(canvas,el('strong',null,type),el('span',null,title))
 button.onclick=()=>select(i);grid.append(button);cards.push(canvas)
 const dest=el('button');dest.append(el('span',null,'0'+(i+1)),el('strong',null,type));dest.onclick=button.onclick
 list.querySelector('div').append(dest)
})
const previews=new IntersectionObserver(entries=>{
 entries.forEach(entry=>{
   if(!entry.isIntersecting)return
   previews.unobserve(entry.target)
   const i=cards.indexOf(entry.target)
   setTimeout(()=>{render(build(i),entry.target,true);if(i!==selected)clearModel(i)},i*55)
 })
},{rootMargin:'600px'})
cards.forEach(c=>previews.observe(c))
const compare=$('.compare-panel'),frames=compare.querySelectorAll('canvas'),divider=compare.querySelector('input')
let sample
function drawComparison(){
 if(!sample)return
 sample.rot[1]=spin;render(sample,frames[1])
}
new IntersectionObserver(([e])=>{
 comparison=e.isIntersecting
 if(comparison&&!sample){
   const store=cache.get(5);cache.delete(5);sample=build(5);cache.delete(5);if(store)cache.set(5,store)
   sample.rot=[0,0,0];render(sample,frames[0]);sample.rot[0]=.25;drawComparison()
 }
 request()
}).observe(compare)
divider.oninput=()=>compare.style.setProperty('--split',divider.value+'%')
$('.spin-bottle').onclick=()=>{spin+=.89;drawComparison()}
new ResizeObserver(dirty).observe(view)
window.addEventListener('quality',dirty)
})()
