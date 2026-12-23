// Orthographic surface-of-revolution renderer. Each ring is defined by its
// elevation, radius and material. Project both meridians and texture by angle.
;(()=>{
 const root=document.querySelector('#builder'),q=s=>root.querySelector(s)
 const canvas=q('#mockup'),size=q('#mark-size'),height=q('#mark-height'),plan=q('.plan-demo')
 const input=q('#brand-file'),upload=q('#choose-logo'),hint=q('#logo-hint'),help=hint.textContent
 const tau=2*Math.PI,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),names=['Bottle','Can','Jar']
 let model=0,color='#2856e6',finish=0,logo=null,angle=0,tilt=.16,request=0,drag=null,serial=0
 // Profiles in millimeters, from base to lid. Material tags refer to the band below each ring.
 const models=[
  {h:235,r:37,print:[13,162],volume:'650  ML',profile:[
   [0,32],[.6,34,'rubber'],[2,35,'rubber'],[3,35,'dark'],[3.5,35.6],[5,36.5],[7,36.95],[9,37],[164,37,'print'],
   [168,36.85],[172,36.2],[176,34.9],[179,33.2],[182,30.8],[187,25.7],[189,24.4],[192,23.8],[194,23.8],
   [194.5,24.5,'dark'],[195.2,25.1,'silver'],[200.2,25.1,'silver'],[201,24,'dark'],[202,24,'dark'],
   [202.5,26,'rubber'],[204,27.5,'rubber'],[206,27.5,'rubber'],[207,27.2,'dark'],[231,27.2,'grip'],[232,27.5,'rubber'],[234,27,'rubber'],[235,25,'rubber']]},
  {h:133,r:33,print:[10,119],volume:'330  ML',profile:[
   [0,26],[.6,27,'silver'],[2.3,27.4,'silver'],[3,27.6,'dark'],[4.7,30,'silver'],[6,32],[7.8,32.8],[9.6,33],
   [120,33,'print'],[121.4,32.85],[123,32.3],[125,31],[128,27.8],[129.7,27.2],[130,27.5,'dark'],
   [130.6,28.7,'silver'],[132,28.7,'silver'],[133,28,'silver']]},
  {h:75,r:52,print:[6,48],volume:'100  ML',profile:[
   [0,46],[1,49,'silver'],[2,50.5],[4,51.6],[6,52],[48,52,'print'],[49,51.7],[50,50],[50.5,48,'dark'],
   [51,51.5,'silver'],[53.8,51.5,'silver'],[54.4,50,'dark'],[55,51.8,'rubber'],[56.4,52,'rubber'],
   [72,52,'rubber'],[74,51.4,'rubber'],[75,50,'rubber']]}
 ]
 const create=(w,h)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el}
 function pixels(el){return el.getContext('2d').getImageData(0,0,el.width,el.height)}
 function sampleBrand(){
   const el=create(800,525),c=el.getContext('2d')
   c.strokeStyle=c.fillStyle='#fff';c.lineWidth=25
   for(let n=0;n<4;n++){
     c.beginPath();c.ellipse(337+n*42,171,152,77,-.88,0,tau);c.stroke()
   }
   c.textAlign='center';c.font='bold 155px Arial, sans-serif';c.fillText('O R B I T',400,483)
   return pixels(el)
 }
 const sample=sampleBrand(),micro=models.map(m=>{
   const el=create(400,72),ctx=el.getContext('2d')
   ctx.font='bold 43px Arial';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(m.volume,200,54)
   return pixels(el)
 })
 function shade(x,y,z,style){
   const lit=Math.max(0,-.57*x+.68*y+.45*z),edge=(1-Math.max(0,z))**3
   const diffuse=.41+.58*lit+.14*z+.12*y+.34*edge
   const l=Math.exp(-((x+.51)**2)*13),r=Math.exp(-((x-.83)**2)*135)
   const strip=Math.exp(-((x+.48)**8)*900000),rim=Math.exp(-((x+.91)**2)*180)
   if(style===2)return [.35+.19*x+.53*l+.37*strip+.43*r+.22*rim+.38*(.5+.5*Math.sin(11*x+2))+.18*y,8+40*strip+52*r+37*edge]
   if(style===1)return [diffuse,.6+45*l+84*strip+89*r+42*edge+48*rim]
   return [diffuse,6+19*l+23*edge+22*r]
 }
 function paint(target,w,h){
   target.width=w;target.height=h
   const ctx=target.getContext('2d'),m=models[model],r=m.r
   const ca=Math.cos(tilt),sa=Math.sin(tilt),scale=Math.min(w*.68/(2*r),h*.735/(m.h*ca+2*r*sa),h*.90/(r*2))
   const mid=h*.49,base=mid+m.h*ca*scale/2,rx=r*scale
   const bg=ctx.createLinearGradient(0,0,w*.37,h)
   bg.addColorStop(0,'#bfc9dc');bg.addColorStop(.54,'#edf0f6');bg.addColorStop(1,'#c1cadd')
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
   function shadow(x,y,radius,depth,opacity){
     ctx.save();ctx.translate(x,y);ctx.scale(radius,depth)
     const g=ctx.createRadialGradient(0,0,0,0,0,1)
     g.addColorStop(0,'rgba(5,12,39,'+opacity+')');g.addColorStop(.7,'rgba(13,20,51,'+opacity*.38+')');g.addColorStop(1,'rgba(17,23,58,0)')
     ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
   }
   shadow(w/2+rx*.75,base,rx*2.2,rx*(sa+.18),.28)
   shadow(w/2,base+rx*.013,rx*1.14,rx*(sa+.045),.78)
   const frame=ctx.getImageData(0,0,w,h),out=frame.data
   const rgb=color.match(/[\da-f]{2}/gi).map(v=>parseInt(v,16))
   const material={rubber:[29,33,42],grip:[35,38,48],silver:[193,197,203],dark:[11,13,19]}
   const ink=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>160?26:255
   const art=logo||sample,range=m.print[1]-m.print[0],factor=size.value/100
   const mw=Math.min(1.7*r*factor,range*.79*factor*art.width/art.height),mh=mw*art.height/art.width
   const center=(m.print[1]+m.print[0])/2+height.value/100*(range-mh)/2
   const rot=angle-tau*Math.round(angle/tau),vol=micro[model]
   const x0=Math.max(0,Math.floor(w/2-rx)),x1=Math.min(w,Math.ceil(w/2+rx))
   // Sweep up the far side then the near side at each column. The body
   // artwork uses cylindrical UVs, so the print foreshortens at both edges.
   for(let px=x0;px<x1;px++){
     const x=(px+.5-w/2)/scale
     if(Math.abs(x)>=r)continue
     const az=Math.asin(x/r),wrap=az-rot
     const arc=(wrap-tau*Math.round(wrap/tau))*r
     const u=Math.floor((arc/mw+.5)*art.width)
     for(const side of [-1,1]){
       for(let j=1;j<m.profile.length;j++){
         const [y0,r0]=m.profile[j-1],[y1,r1,mat]=m.profile[j]
         if(Math.max(r0,r1)<Math.abs(x))continue
         const z0=side*Math.sqrt(Math.max(0,r0*r0-x*x)),z1=side*Math.sqrt(Math.max(0,r1*r1-x*x))
         let start=base+scale*(z0*sa-y0*ca),end=base+scale*(z1*sa-y1*ca)
         if(r0<Math.abs(x))start=base-scale*ca*(y0+(y1-y0)*(Math.abs(x)-r0)/(r1-r0))
         if(r1<Math.abs(x))end=base-scale*ca*(y0+(y1-y0)*(Math.abs(x)-r0)/(r1-r0))
         if((start-end)*side<=0)continue
         const first=Math.max(0,Math.round(Math.min(start,end))),last=Math.min(h,Math.round(Math.max(start,end)))
         if(first>=last)continue
         const slope=(r0-r1)/(y1-y0),norm=Math.hypot(1,slope),rad=Math.max(Math.abs(x),(r0+r1)*.5)
         const nx=x/rad/norm,ny=slope/norm,nz=side*Math.sqrt(Math.max(0,1-(x/rad)**2))/norm
         const baseColor=material[mat]||rgb
         const [light,highlight]=shade(nx,ny*ca-nz*sa,ny*sa+nz*ca,mat==='silver'?2:material[mat]?0:finish)
         const rib=mat==='grip'?Math.sin((Math.asin(x/rad)-rot)*104)*12:0
         for(let py=first;py<last;py++){
           const yy=y0+(y1-y0)*(start-py-.5)/(start-end)
           let alpha=0,offset=0,texture
           if(mat==='print'){
             const v=Math.floor((.5+(center-yy)/mh)*art.height)
             if(u>=0&&u<art.width&&v>=0&&v<art.height){
               texture=art;offset=(u+v*art.width)*4
             }else if(!logo&&model!==2&&Math.abs(arc)<r*.37&&center-mh/2>m.print[0]+r*.37){
               const row=Math.floor((.5-(yy-m.print[0]-.18*r)/(.1332*r))*vol.height)
               if(row>=0&&row<vol.height){texture=vol;offset=(Math.floor((.5+arc/(.74*r))*vol.width)+row*vol.width)*4}
             }
             if(texture)alpha=texture.data[offset+3]/255
           }
           const k=(py*w+px)*4
           const grain=((Math.imul((py*7841+px*1013)^9271,1597334677)>>>22)/1024-.5)*(finish===0?6:3)
           const shine=highlight+rib+grain,ao=mat==='print'?1-.09*Math.exp(-(y1-yy)*.8):1
           for(let channel=0;channel<3;channel++){
             const pigment=alpha?(logo?texture.data[offset+channel]:ink):0
             out[k+channel]=ao*((baseColor[channel]*light+shine)*(1-alpha)+alpha*(pigment*(.71+.29*light)+.31*shine))
           }
         }
       }
     }
   }
   ctx.putImageData(frame,0,0)
   const top=m.profile.at(-1)[1]*scale
   ctx.save();ctx.translate(w/2,base-m.h*ca*scale);ctx.scale(top,top*sa)
   const steel=model===1
   const metal=ctx.createLinearGradient(-1,0,1,.2)
   const colors=steel?['#7b7e88','#eceeee','#a2a9b4','#dadfe7','#787d8a']:['#4a4d56','#61646d','#323642','#252831','#474a56']
   colors.forEach((col,i)=>metal.addColorStop(i/4,col))
   function disc(rad,fill,stroke){
     ctx.beginPath();ctx.arc(0,0,rad,0,tau);ctx.fillStyle=fill;ctx.fill()
     if(stroke){ctx.lineWidth=.014;ctx.strokeStyle=stroke;ctx.stroke()}
   }
   disc(1,metal);disc(.955,metal,steel?'#f8fafc':'#737883')
   if(steel){
     disc(.89,metal,'#5f6270');disc(.85,metal,'#fff')
     ctx.rotate(-angle)
     ctx.lineWidth=.027;ctx.strokeStyle='#767984';ctx.beginPath();ctx.ellipse(0,-.38,.37,.32,0,0,tau);ctx.stroke()
     ctx.beginPath();ctx.roundRect(-.24,-.26,.48,.94,.23);ctx.fillStyle='#dce0ea';ctx.fill();ctx.stroke()
     ctx.beginPath();ctx.ellipse(0,.4,.155,.19,0,0,tau);ctx.fillStyle='#646b74';ctx.fill()
     disc(.1,metal,'#888')
   }
   ctx.restore()
 }
 function draw(){
   request=0
   const d=Math.min(2,window.devicePixelRatio||1,1150/Math.max(canvas.clientWidth,canvas.clientHeight),drag?1.15:2)
   paint(canvas,Math.max(2,Math.round(canvas.clientWidth*d)),Math.max(2,Math.round(canvas.clientHeight*d)))
 }
 function change(){
   const name=names[model],surface=q('#finish-picker [aria-pressed=true]').textContent
   plan.dataset.demo=name+' · Custom 3D product'
   plan.dataset.settings=['Color: '+q('#tone').textContent+' ('+color+')','Finish: '+surface,logo?'Custom logo':'Sample logo','Logo size: '+size.value+'%','Height: '+height.value+'%'].join(' · ')
   q('#piece-label').textContent='0'+(model+1)+' / '+name
   canvas.setAttribute('aria-label',name+' in '+q('#tone').textContent+', '+surface+'. Drag or use arrow keys to rotate. Home resets the view.')
   if(!request)request=requestAnimationFrame(draw)
 }
 function front(){angle=0;tilt=.16;change()}
 q('#face-front').onclick=front
 q('#rotate-left').onclick=()=>{angle-=Math.PI/6;change()}
 q('#rotate-right').onclick=()=>{angle+=Math.PI/6;change()}
 canvas.onkeydown=e=>{
   if(e.key==='Home'){e.preventDefault();front();return}
   if(!e.key.startsWith('Arrow'))return
   e.preventDefault()
   angle+=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*.18
   tilt=clamp(tilt+(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)*.06,.055,.76);change()
 }
 canvas.onpointerdown=e=>{
   if(!e.isPrimary)return
   canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,start:angle,t:tilt}
 }
 canvas.onpointermove=e=>{
   if(!drag||!e.isPrimary)return
   angle=drag.start+(e.clientX-drag.x)*tau/canvas.clientWidth
   tilt=clamp(drag.t+(e.clientY-drag.y)*.003,.055,.76);change()
 }
 canvas.onlostpointercapture=()=>{drag=null;change()}
 function picker(id,fn){
   const buttons=[...q(id).querySelectorAll('button')]
   buttons.forEach((button,i)=>{
     if(button.dataset.color)button.style.background=button.dataset.color
     button.onclick=()=>{
       buttons.forEach(b=>b.setAttribute('aria-pressed',b===button))
       fn(i,button);change()
     }
   })
 }
 picker('#product-picker',i=>{model=i;front()})
 picker('#finish-picker',i=>finish=i)
 const custom=q('#studio-colors input')
 picker('#studio-colors',(_,btn)=>{
   color=custom.value=btn.dataset.color
   q('#tone').textContent=btn.getAttribute('aria-label')
   custom.parentElement.classList.remove('custom')
 })
 custom.oninput=()=>{
   q('#studio-colors [aria-pressed=true]')?.setAttribute('aria-pressed','false')
   custom.parentElement.classList.add('custom')
   color=custom.value;q('#tone').textContent=color.toUpperCase();change()
 }
 size.oninput=height.oninput=change
 function showMark(data,name){
   logo=data;hint.classList.remove('error');q('#clear-logo').hidden=!data
   q('#choose-logo span').textContent=name||'Upload logo'
   hint.textContent=data?'Your original file stays on this device. A share link can include a reduced logo.':help
   front()
 }
 async function load(file){
   if(!file)return
   const id=++serial
   function error(msg){if(id===serial){hint.textContent=msg;hint.classList.add('error')}}
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)return error('Choose a PNG, JPG or WebP image up to 5 MB.')
   const url=URL.createObjectURL(file)
   try{
     const image=new Image();image.src=url;await image.decode()
     if(id!==serial)return
     const factor=1024/Math.max(image.naturalWidth,image.naturalHeight)
     const el=create(Math.max(1,Math.round(image.naturalWidth*factor)),Math.max(1,Math.round(image.naturalHeight*factor)))
     const ctx=el.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,el.width,el.height)
     const data=pixels(el)
     if(!data.data.some((v,k)=>k%4===3&&v>0))return error('This image is fully transparent. Choose a visible logo.')
     showMark(data,file.name)
   }catch{error('Couldn’t read that image. Try another PNG, JPG or WebP file.')}
   finally{URL.revokeObjectURL(url)}
 }
 upload.onclick=()=>input.click()
 input.onchange=()=>{load(input.files[0]);input.value=''}
 upload.ondragover=e=>{e.preventDefault();upload.classList.add('over')}
 upload.ondragleave=()=>upload.classList.remove('over')
 upload.ondrop=e=>{e.preventDefault();upload.classList.remove('over');load(e.dataTransfer.files[0])}
 q('#clear-logo').onclick=()=>{serial++;showMark(null);upload.focus({preventScroll:true})}
 const preview=document.querySelector('#png-preview')
 preview.querySelector('button').onclick=()=>preview.close()
 preview.onclick=e=>{
   const box=preview.getBoundingClientRect()
   if(e.target===preview&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))preview.close()
 }
 preview.onclose=()=>{
   preview.querySelector('img').removeAttribute('src')
   preview.querySelector('a').removeAttribute('href')
 }
 function snapshot(){
   const picture=create(1440,1440);paint(picture,1440,1440)
   return {name:names[model].toLowerCase()+'-preview.png',url:picture.toDataURL('image/png')}
 }
 function display(image){
   const anchor=preview.querySelector('a')
   anchor.href=preview.querySelector('img').src=image.url
   anchor.download=image.name
   preview.showModal()
 }
 q('#save-proof').onclick=()=>display(snapshot())
 // Freeze the view at selection time. Only the rendered image leaves the builder.
 plan.capturePreview=()=>{
   const image=snapshot()
   return {...image,view:portableView(),branded:!!logo,open:()=>display(image)}
 }
 // A GitHub Pages preview is self-contained. The URL fragment holds the
 // camera and material settings, plus a reduced WebP mark when available.
 function compactMark(){
   if(!logo)return ''
   const source=create(logo.width,logo.height)
   source.getContext('2d').putImageData(logo,0,0)
   for(const limit of [160,112,80,56,40,28,20]){
     const scale=limit/Math.max(logo.width,logo.height)
     const dest=create(Math.max(1,Math.round(logo.width*scale)),Math.max(1,Math.round(logo.height*scale)))
     const ctx=dest.getContext('2d')
     ctx.imageSmoothingQuality='high'
     ctx.drawImage(source,0,0,dest.width,dest.height)
     const encoded=dest.toDataURL('image/webp',.68)
     if(encoded.startsWith('data:image/webp;base64,')&&encoded.length<930)
       return encoded.split(',')[1].replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
   }
   return ''
 }
 function portableView(){
   const patch=compactMark()
   if(logo&&!patch)return ''
   return '#design='+[model,color.slice(1),finish,size.value,height.value,Math.round((angle%tau)*1000),Math.round(tilt*1000),patch||'sample'].join('.')
 }
 async function restoreView(){
   const hash=location.hash
   if(!hash.startsWith('#design='))return
   const warn=()=>{
     hint.textContent='This preview link is incomplete. Ask for the original PNG or create a new design.'
     hint.classList.add('error')
     root.scrollIntoView({behavior:'instant'})
   }
   const parts=hash.slice(8).split('.')
   const [item,tint,material,scale,offset,turn,pitch,patch]=parts
   const valid=(n,a,b)=>/^-?\d{1,5}$/.test(n)&&+n>=a&&+n<=b
   if(parts.length!==8||!valid(item,0,2)||!/^[0-9a-f]{6}$/i.test(tint)||!valid(material,0,2)||!valid(scale,25,120)||!valid(offset,-100,100)||!valid(turn,-6284,6284)||!valid(pitch,55,760)||!/^[\w-]{0,930}$/.test(patch))return warn()
   let mark=null
   if(patch&&patch!=='sample'){
     try{
       const img=new Image()
       img.src='data:image/webp;base64,'+patch.replaceAll('-','+').replaceAll('_','/')
       await img.decode()
       if(!img.naturalWidth||Math.max(img.naturalWidth,img.naturalHeight)>160)return warn()
       const dest=create(img.naturalWidth,img.naturalHeight)
       dest.getContext('2d').drawImage(img,0,0)
       mark=pixels(dest)
     }catch{return warn()}
   }
   if(location.hash!==hash)return
   q('#product-picker').children[+item].click()
   q('#finish-picker').children[+material].click()
   const swatch=q('#studio-colors [data-color="#'+tint.toLowerCase()+'"]')
   if(swatch)swatch.click()
   else{custom.value='#'+tint;custom.oninput()}
   showMark(mark,mark?'Shared logo':'')
   size.value=scale;height.value=offset;angle=+turn/1000;tilt=+pitch/1000
   change()
   hint.textContent=mark?'Shared preview with a reduced logo. Upload the original for a full-resolution export.':'Shared design. Rotate the model or try another finish.'
   root.scrollIntoView({behavior:'instant'})
   display(snapshot())
 }
 window.addEventListener('hashchange',restoreView)
 if(document.readyState==='complete')restoreView()
 else window.addEventListener('load',restoreView,{once:true})

 new ResizeObserver(change).observe(canvas)
 change()
})()

