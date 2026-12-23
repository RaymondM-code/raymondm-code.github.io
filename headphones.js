// Independent product study. The earcups are lofted through elliptical sections.
;(()=>{
const T=THREE,canvas=document.getElementById('phones'),root=document.getElementById('product')
const q=s=>root.querySelector(s)
const {sin,cos,PI,pow}=Math
const scene=new T.Scene(),cam=new T.PerspectiveCamera(27,1,.1,60),head=new T.Group()
scene.add(head)
const buttons=[...root.querySelectorAll('.finishes button')]
const finishes=[
 ['Silver','s',0xd3cfc5,0xbbb6ac,0xb2aa9b,0x8d8477,0x696258],
 ['Black','b',0x28292e,0x191a1f,0x35363c,0x17181c,0xc9a375],
 ['Midnight Blue','l',0x263951,0x172336,0x31455f,0x102236,0xd3ad77]
]
let gl,ctx,renderer,visible=false,built=false,frame=0
let a=.15,b=-.68,zoom=1,drag=null,finish=0
const mat=(color,roughness=.58,metalness=.07)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
const shell=mat(0xdedcd5,.38,.16),leather=mat(0xccc7be,.78),rail=mat(0xc5c0b6,.28,.42),edge=mat(0x8f8880),inside=mat(0x323135,.85),ink=mat(0x373736),mark=mat(0x8d8477,.4,.27)
function place(parent,g,m,x=0,y=0,z=0){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj
}
function loft(parent,rows,n,material,sample){
 const coords=[],idx=[],uv=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
   coords.push(...sample(j/rows,2*PI*i/n,j))
   uv.push(i/n,j/rows)
   if(j===rows||i===n)continue
   const k=j*(n+1)+i
   idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 const ns=geo.attributes.normal
 for(let j=0;j<=rows;j++){
   const k=j*(n+1),v=new T.Vector3().fromBufferAttribute(ns,k).add(new T.Vector3().fromBufferAttribute(ns,k+n)).normalize()
   ns.setXYZ(k,v.x,v.y,v.z);ns.setXYZ(k+n,v.x,v.y,v.z)
 }
 return place(parent,geo,material)
}
function makeHeadphones(){
 const fabric=document.createElement('canvas');fabric.width=fabric.height=256
 const c=fabric.getContext('2d'),im=c.createImageData(256,256)
 for(let i=0;i<im.data.length;i+=4){
   const v=126+Math.random()*95
   im.data.set([v,v,v,255],i)
 }
 c.putImageData(im,0,0)
 const noise=new T.CanvasTexture(fabric);noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.repeat.set(6,2);leather.bumpMap=noise;leather.bumpScale=.004
 function arc(lo,hi,w,d,m,steps){
   loft(head,steps,gl?40:16,m,(u,v)=>{
     const t=lo+(hi-lo)*u
     return [(1.825+w*cos(v))*sin(t),.47+(1.88+w*cos(v))*cos(t),d*sin(v)]
   })
 }
 arc(-1.586,1.586,.085,.142,rail,98)
 arc(-1.266,1.266,.125,.214,leather,110)
 for(const s of [-1,1]){
   const band=(t1,t2,w,d,m)=>arc(s*t1,s*t2,w,d,m,12)
   band(1.257,1.264,.126,.219,edge)
   band(1.264,1.322,.122,.214,shell)
   band(1.322,1.33,.119,.206,rail)
   band(1.33,1.585,.112,.192,shell)
   const ear=new T.Group();head.add(ear)
   ear.position.set(s*1.55,-.85,0)
   ear.rotation.set(-.065,s*.1,-s*.218)
   ear.scale.x=s
   function body(profile,m,wrinkle=false){
     const path=new T.CatmullRomCurve3(profile.map(([x,y])=>new T.Vector3(x,y,0)))
     loft(ear,gl?(profile.length-1)*5:profile.length*2,gl?128:36,m,(t,v)=>{
       const r=path.getPoint(t)
       const wave=wrinkle?.0038*sin(v*86+sin(v*17)*2+t*3)*pow(sin(PI*t),2):0
       const f=k=>Math.sign(k)*pow(Math.abs(k),.94)
       return [r.x+wave,(r.y+wave)*1.125*f(cos(v)),(r.y+wave)*.87*f(sin(v))*(1-.034*cos(v))]
     })
   }
   body([[-.217,.001],[-.216,.51],[-.214,.77],[-.174,.945],[-.118,.995],[-.041,1.002],[.101,1],[.174,.979],[.209,.92],[.21,.001]],shell)
   body([[.157,.001],[.16,.9],[.178,.969],[.192,.95],[.195,.001]],edge)
   body([[.188,.001],[.187,.86],[.197,.938],[.224,.938],[.288,.87],[.364,.721],[.408,.51],[.432,.26],[.437,.001]],shell)
   body([[-.186,.001],[-.216,.48],[-.233,.61],[-.245,.78]],inside)
   body([[-.181,.84],[-.222,.96],[-.261,.967],[-.27,.93]],edge)
   body([[-.23,.849],[-.273,.948],[-.389,.99],[-.54,.976],[-.65,.918],[-.692,.817],[-.68,.719],[-.619,.60],[-.51,.56],[-.35,.565],[-.204,.60]],leather,true)
   body([[-.375,.987],[-.383,.994],[-.395,.992]],edge)
   function ellipsoid(x,y,z,w,h,d,m){
     const obj=place(ear,new T.SphereGeometry(1,gl?28:12,gl?18:10),m,x,y,z)
     obj.scale.set(w,h,d);return obj
   }
   ellipsoid(0,1.13,0,.117,.23,.192,shell)
   ellipsoid(0,1.293,0,.109,.055,.185,rail)
   for(const sign of [-1,1]){
     const vent=ellipsoid(.308,sign*.79,.002,.018,.039,.146,ink)
     vent.rotation.z=-sign*.41
   }
   ellipsoid(.005,-1.123,.001,.046,.012,.111,ink)
   ellipsoid(.006,-1.134,.001,.016,.006,.083,rail)
   if(s===-1){
     for(let j=0;j<2;j++)ellipsoid(.018,-1.035+j*.14,.35+j*.2,.056,.059,.133,rail).rotation.x=-.61
   }
   const label=document.createElement('canvas');label.width=256;label.height=64
   const c=label.getContext('2d')
   c.fillStyle='white';c.font='bold 59px Georgia,serif';c.textAlign='center';c.fillText('SONY',128,52)
   const print=new T.MeshBasicMaterial({map:new T.CanvasTexture(label),transparent:true,depthWrite:false,color:0x736655,side:T.DoubleSide})
   const logo=place(head,new T.PlaneGeometry(.35,.09),print,s*1.92,.75,0)
   logo.rotation.order='ZYX';logo.rotation.z=-s*1.416;logo.rotation.y=s*PI/2
   logo.rotation.set(0,s*PI/2,-1.57,'YXZ')
   logo.position.x=s*1.924
   logo.userData.label=true
 }
 head.rotation.order='YXZ'
 scene.add(new T.HemisphereLight(0xfffaff,0xd6d9eb,1.55))
 for(const [x,y,z,color,power] of [[-3,6,5,0xfff9f0,2.08],[5,4,-3,0xf0f3ff,2.6],[-4,2,-3,0xfff5e8,1.2],[0,-3,2,0xe6efff,.28]]){
   const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)
 }
}
function applyFinish(i){
 finish=i
 const [name,slug,...palette]=finishes[i]
 ;[shell,leather,rail,edge,mark].forEach((m,j)=>m.color.setHex(palette[j]))
 head.traverse(o=>{if(o.userData.label)o.material.color.copy(mark.color)})
 buttons.forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
 q('.finishes span').textContent=name
 q('.shop').href='https://electronics.sony.com/audio/headphones/headband/p/wh1000xm5-'+slug
 request()
}
// Project the same mesh on devices that do not offer WebGL.
function cpu(){
 cam.updateMatrixWorld();head.updateMatrixWorld(true)
 const vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 const side=canvas.width,faces=[]
 head.traverse(obj=>{
   if(!obj.isMesh||obj.userData.label)return
   const pos=obj.geometry.attributes.position,idx=obj.geometry.index.array
   const xyz=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld))
   const projected=xyz.map(v=>v.clone().applyMatrix4(vp))
   for(let i=0;i<idx.length;i+=3){
     const A=idx[i],B=idx[i+1],C=idx[i+2]
     const p=projected[A],q=projected[B],r=projected[C]
     const n=xyz[B].clone().sub(xyz[A]).cross(xyz[C].clone().sub(xyz[A])).normalize()
     if(n.z<0)n.negate()
     const intensity=.38+.56*Math.max(0,-.46*n.x+.68*n.y+.52*n.z)+.28*Math.max(0,.67*n.x+.72*n.y)
     faces.push([p.z+q.z+r.z,p,q,r,'#'+obj.material.color.clone().multiplyScalar(intensity).getHexString()])
   }
 })
 faces.sort((a,b)=>b[0]-a[0]);ctx.clearRect(0,0,side,side)
 for(const [,p,q,r,col] of faces){
   ctx.fillStyle=ctx.strokeStyle=col;ctx.beginPath()
   for(const v of [p,q,r])ctx.lineTo(side*(1+v.x)/2,side*(1-v.y)/2)
   ctx.closePath();ctx.fill();ctx.stroke()
 }
}
function request(){if(!frame&&visible)frame=requestAnimationFrame(paint)}
function paint(){
 frame=0
 if(!built){
   gl=canvas.getContext('webgl2',{alpha:true,antialias:true})||canvas.getContext('webgl',{alpha:true,antialias:true})
   if(gl)renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
   else ctx=canvas.getContext('2d')
   makeHeadphones();built=true;applyFinish(finish)
 }
 const n=Math.min(gl&&!window.liteMode?1450:650,Math.round(canvas.clientWidth*Math.max(1.4,devicePixelRatio)))
 if(canvas.width!==n){
   if(gl)renderer.setSize(n,n,false)
   else canvas.width=canvas.height=n
 }
 cam.position.z=12.8/zoom
 head.rotation.set(a,b,-.16,'YXZ')
 head.position.y=zoom>1?.6:0
 if(gl)renderer.render(scene,cam)
 else cpu()
}
function setZoom(value){
 zoom=value
 const label=zoom>1?'Zoom out':'Zoom in'
 q('.zoom').title=label;q('.zoom').setAttribute('aria-label',label)
 q('.zoom path').setAttribute('d','m15 15 6 6M7 10h6'+(zoom===1?'M10 7v6':''))
 request()
}
function reset(){a=.15;b=-.68;setZoom(1)}
buttons.forEach((btn,i)=>btn.onclick=()=>applyFinish(i))
q('.turn').onclick=reset
q('.zoom').onclick=()=>setZoom(zoom===1?1.56:1)
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a,b}}
canvas.onpointermove=e=>{
 if(!drag)return
 a=Math.min(1.45,Math.max(-1.45,drag.a+(e.clientY-drag.y)*4/canvas.clientWidth))
 b=drag.b+(e.clientX-drag.x)*6/canvas.clientWidth;request()
}
canvas.onlostpointercapture=()=>drag=null
canvas.onkeydown=e=>{
 if(e.key==='Home'){e.preventDefault();reset()}
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 b+=e.key==='ArrowLeft'?-.2:e.key==='ArrowRight'?.2:0
 a+=e.key==='ArrowUp'?-.18:e.key==='ArrowDown'?.18:0
 request()
}
new ResizeObserver(request).observe(canvas)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request()},{rootMargin:'400px'}).observe(root)
})()

