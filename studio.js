const Studio=(()=>{
 const images=[0,1,2].map(id=>{
   const img=new Image()
   img.src='light'+id+'.jpg'
   return img
 })
 const models=new Map()
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 function graphic(canvas){
   const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true})
   if(!gl)return null
   const program=gl.createProgram()
   function add(type,src){
     const sh=gl.createShader(type)
     gl.shaderSource(sh,src);gl.compileShader(sh)
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
     gl.attachShader(program,sh)
   }
   add(gl.VERTEX_SHADER,`
     attribute vec3 pos, normal;
     attribute float ao;
     uniform mat3 rotation;
     uniform float scale;
     varying vec3 n;
     varying float light;
     void main(){
       vec3 pt=pos*rotation;
       n=normal*rotation;
       light=ao*(.91+.055*pt.z);
       gl_Position=vec4(pt.x*scale,-pt.y*scale,-pt.z*.18,1.);
     }`)
   add(gl.FRAGMENT_SHADER,`
     precision mediump float;
     varying vec3 n;
     varying float light;
     uniform sampler2D mat;
     void main(){
       vec2 uv=normalize(n).xy*vec2(.499,-.499)+.5;
       gl_FragColor=vec4(texture2D(mat,uv).rgb*light,1.);
     }`)
   gl.linkProgram(program)
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
   gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
   for(const [name,len,offset] of [['pos',3,0],['normal',3,12],['ao',1,24]]){
     const loc=gl.getAttribLocation(program,name)
     gl.enableVertexAttribArray(loc)
     gl.vertexAttribPointer(loc,len,gl.FLOAT,false,28,offset)
   }
   const rotation=gl.getUniformLocation(program,'rotation'),scale=gl.getUniformLocation(program,'scale')
   const textures=[]
   let current
   return (mesh,angles,id,zoom)=>{
     if(current!==mesh){
       gl.bufferData(gl.ARRAY_BUFFER,mesh.verts,gl.STATIC_DRAW)
       gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
       current=mesh
     }
     if(!textures[id]){
       textures[id]=gl.createTexture()
       gl.bindTexture(gl.TEXTURE_2D,textures[id])
       gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[id])
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
     }
     gl.bindTexture(gl.TEXTURE_2D,textures[id])
     gl.viewport(0,0,canvas.width,canvas.height)
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
     gl.uniformMatrix3fv(rotation,false,Forms.matrix(...angles))
     gl.uniform1f(scale,zoom/4.18)
     gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0)
   }
 }
 const pixels=[]
 function software(canvas){
   const ctx=canvas.getContext('2d')
   return (mesh,angles,id,zoom)=>{
     if(!pixels[id]){
       const aux=document.createElement('canvas')
       aux.width=aux.height=1024
       const c=aux.getContext('2d')
       c.drawImage(images[id],0,0)
       pixels[id]=c.getImageData(0,0,1024,1024).data
     }
     const size=canvas.width
     ctx.putImageData(new ImageData(Forms.paint(mesh,angles,size,pixels[id],zoom),size,size),0,0)
   }
 }
 function mount(canvas){
   const gl=graphic(canvas),draw=gl||software(canvas)
   let mesh,initial,rot,material,zoom,pointer,visible=false,ready=false,frame=0,elapsed=0,last=0
   let velocity=[0,0],still=false,rendering=0
   function refresh(){
     if(!frame&&visible&&ready)frame=requestAnimationFrame(update)
   }
   function update(now){
     frame=0
     if(!visible||!ready)return
     const dt=Math.min((now-last)/1000,.055)
     last=now
     if(!pointer&&!reduce.matches){
       if(!still&&gl&&!window.liteMode)elapsed+=dt
       for(let i=0;i<2;i++){
         rot[i]+=velocity[i]*dt
         velocity[i]*=Math.exp(-5*dt)
       }
     }
     const drift=still?0:elapsed
     const pose=[rot[0]+.14*Math.sin(drift*.63),rot[1]+.22*Math.sin(drift*.47),rot[2]+.09*Math.sin(drift*.35)]
     const moving=!!pointer||Math.abs(velocity[0])+Math.abs(velocity[1])>.04
     const size=Math.min(gl&&!window.liteMode?1440:moving?405:950,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2)))
     if(size<=0)return
     if(canvas.width!==size)canvas.width=canvas.height=size
     draw(mesh,pose,material,zoom)
     canvas.parentElement.classList.add('live')
     if(!reduce.matches&&((gl&&!still&&!window.liteMode)||(!pointer&&moving)))refresh()
   }
   function stopDrift(){
     if(!still){
       rot[0]+=.14*Math.sin(elapsed*.63);rot[1]+=.22*Math.sin(elapsed*.47);rot[2]+=.09*Math.sin(elapsed*.35)
       still=true
     }
     velocity=[0,0]
   }
   canvas.addEventListener('pointerdown',e=>{
     if(!ready||!e.isPrimary)return
     canvas.setPointerCapture(e.pointerId)
     pointer=e;stopDrift()
   })
   canvas.addEventListener('pointermove',e=>{
     if(!pointer||e.pointerId!==pointer.pointerId)return
     const s=4.6/canvas.clientWidth,dt=Math.max(12,e.timeStamp-pointer.timeStamp)
     const diff=[(pointer.clientY-e.clientY)*s,(e.clientX-pointer.clientX)*s]
     for(let i=0;i<2;i++){
       rot[i]+=diff[i]
       velocity[i]=Math.max(-3,Math.min(3,diff[i]*700/dt))
     }
     pointer=e;refresh()
   })
   canvas.addEventListener('lostpointercapture',e=>{
     if(!pointer)return
     if(e.timeStamp-pointer.timeStamp>90||reduce.matches)velocity=[0,0]
     pointer=null;refresh()
   })
   canvas.addEventListener('keydown',e=>{
     if(!ready||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home'].includes(e.key))return
     e.preventDefault();stopDrift()
     if(e.key==='Home')rot=initial.slice()
     if(e.key==='ArrowUp')rot[0]+=.19
     if(e.key==='ArrowDown')rot[0]-=.19
     if(e.key==='ArrowRight')rot[1]+=.19
     if(e.key==='ArrowLeft')rot[1]-=.19
     refresh()
   })
   new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(canvas)
   window.addEventListener("quality",refresh);new ResizeObserver(refresh).observe(canvas)
   function setMaterial(id){
     const request=++rendering
     ready=false
     images[id].decode().then(()=>{
       if(request!==rendering)return
       material=id;ready=true;refresh()
     })
   }
   function setModel(kind,id,angles,scale){
     const key=kind+'-'+!!gl
     if(!models.has(key))models.set(key,Forms.model(kind,kind===1?(gl?720:432):(gl?352:202),kind===1?84:(gl?104:64)))
     mesh=models.get(key)
     initial=angles;rot=angles.slice();zoom=scale
     elapsed=0;still=false;velocity=[0,0]
     setMaterial(id)
   }
   return {setMaterial,setModel}
 }
 return {mount}
})()
