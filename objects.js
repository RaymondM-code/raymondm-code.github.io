// Original procedural showroom models. Axes are X across, Y up, Z toward the viewer.
const Atelier=(()=>{
const T=THREE, {sin,cos,PI,abs,max,min,sqrt}=Math, tau=PI*2
const V=(...p)=>new T.Vector3(...p), group=(parent,x=0,y=0,z=0)=>{const o=new T.Group();parent?.add(o);o.position.set(x,y,z);return o}
function material(color,roughness=.42,metalness=.1,more={}){
 return new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,...more})
}
function mesh(parent,geometry,m,x=0,y=0,z=0){
 const o=new T.Mesh(geometry,m.isMaterial?m:material(m))
 parent.add(o);o.position.set(x,y,z)
 return o
}
function box(p,w,h,d,m,x=0,y=0,z=0,r=0){
 if(!r)return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)
 r=min(r,w*.49,h*.49,d*.49)
 const g=new T.BoxGeometry(w,h,d,8,8,8),a=g.attributes.position
 const bounds=V(w/2-r,h/2-r,d/2-r),lo=bounds.clone().negate()
 for(let i=0;i<a.count;i++){
  const q=new T.Vector3().fromBufferAttribute(a,i),c=q.clone().clamp(lo,bounds)
  q.sub(c).normalize().multiplyScalar(r).add(c)
  a.setXYZ(i,q.x,q.y,q.z)
 }
 g.computeVertexNormals()
 return mesh(p,g,m,x,y,z)
}
function cylinder(p,r,h,m,x,y,z,axis='y',n=56,r2=r){
 const o=mesh(p,new T.CylinderGeometry(r,r2,h,n),m,x,y,z)
 if(axis==='z')o.rotation.x=PI/2
 if(axis==='x')o.rotation.z=PI/2
 return o
}
function loop(p,r,d,m,x,y,z,axis='z'){
 const o=mesh(p,new T.TorusGeometry(r,d,12,80),m,x,y,z)
 if(axis==='y')o.rotation.x=PI/2
 if(axis==='x')o.rotation.y=PI/2
 return o
}
function line(p,pts,r,m,closed=false){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q)),closed),max(16,pts.length*4),r,8,closed),m)
}
function patch(p,m,u,v,point){
 const xyz=[],idx=[],uv=[]
 for(let i=0;i<=u;i++)for(let j=0;j<=v;j++){
  const a=i/u,b=j/v,k=i*(v+1)+j
  xyz.push(...point(a,b));uv.push(a,b)
  if(i<u&&j<v)idx.push(k,k+v+1,k+1,k+1,k+v+1,k+v+2)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals();return mesh(p,geo,m)
}
function textMap(draw,w=768,h=768){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
function tag(p,words,x,y,z,w,h,color='#fff'){
 const map=textMap((c,a,b)=>{c.fillStyle=color;c.textAlign='center';c.font='bold 165px Arial';c.fillText(words,a/2,187,a*.97)},1024,260)
 return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z)
}
function curve(rows){
 const spline=new T.CatmullRomCurve3(rows.map(a=>V(...a)),false,'catmullrom',.43)
 return t=>spline.getPoint(min(1,max(t,0))).toArray()
}
function swatch(name,m,items,extra){
 return {name,items:items.map(a=>a[0]),colors:items.map(a=>a[1]),set:i=>{m.color.set(items[i][1]);extra?.(i)}}
}
function options(name,items,set){return {name,items,set}}
function slider(name,set,value=0){return {name,set,value,range:true}}
function car(root){
 const p=group(root,0,-.83,0)
 const paint=material('#b62719',.22,.52),dark=material(0x12151b,.3,.54),silver=material(0xadb5c5,.2,.83),rubber=material(0x131415,.8)
 const glass=material(0x122132,.115,.62),lamp=new T.MeshBasicMaterial({color:0xf1fbff}),tail=new T.MeshBasicMaterial({color:0xff2a15})
 const rim=material('#d2d5da',.24,.76)
 const wheels=[],doors=[]
 // Shoulder line, sill and wheel cutouts
 const width=x=>1.06-.15*(abs(x)/2.7)**6+.075*Math.exp(-((abs(x)-1.7)**2)/.3)
 const shoulder=x=>1.09+.155*Math.exp(-((abs(x)-1.7)**2)/.24)-.39*(abs(x)/2.7)**6+.05*x
 const low=x=>max(.225,.565+sqrt(max(0,.605**2-(abs(x)-1.715)**2))-(abs(abs(x)-1.715)>.605?.37:0))
 const profile=curve([[-2.69,.71,.86],[-2.46,.94,.98],[-1.64,1.09,.93],[-1.16,1.14,.86],[-.37,1.69,.72],[.33,1.76,.71],[.79,1.69,.74],[1.58,1.25,.91],[2.18,1.165,.985],[2.64,1.02,.94]])
 const roof=(u,v)=>{const [x,y,w]=profile(u);return [x,y-.084*v*v,w*v]}
 patch(p,paint,100,32,(t,u)=>roof(t,u*2-1))
 for(const t of [[.34,.454],[.662,.818]])patch(p,glass,24,24,(a,b)=>{const q=roof(t[0]+a*(t[1]-t[0]),(b*2-1)*.95);q[1]+=.012;return q})
 box(p,5.12,.18,1.86,dark,0,.27,0,.07)
 for(const s of [-1,1]){
   const door=group(p,-1.07,0,s*1.02),panel=group(door,1.07,0,-s*1.02)
   doors.push({door,s})
   function side(x,t){return [x,low(x)*(1-t)+shoulder(x)*t,s*(width(x)-.048*sin(t*PI)-.06*(1-t)+.03*sin(2*t*PI))]}
   for(const [a,b,parent] of [[-2.69,-1.07,p],[-1.07,.99,panel],[.99,2.64,p]]){
     patch(parent,paint,110,12,(u,v)=>side(a+(b-a)*u,v))
     if(parent===panel)for(const x of [a,b])line(parent,[0,.3,.65,1].map(t=>side(x,t)),.009,dark)
   }
   patch(p,paint,106,6,(u,v)=>{
     const [x,y,z]=roof(u,s)
     return [x,y+(shoulder(x)-y)*v,z+(width(x)-abs(z))*s*v]
   })
   const pane=(u,v)=>{
     const [x,y,z]=roof(.351+u*.451,s)
     return [x,y+(shoulder(x)-y)*v+.01,z+s*((width(x)-abs(z))*v+.009)]
   }
   patch(panel,glass,40,8,(a,b)=>pane(a*.71,b))
   patch(p,glass,20,8,(a,b)=>pane(.71+.29*a,b))
   for(const v of [0,1]){
     line(panel,Array.from({length:21},(_,i)=>pane(.71*i/20,v)),.019,dark)
     line(p,Array.from({length:11},(_,i)=>pane(.71+.29*i/10,v)),.019,dark)
   }
   line(panel,[pane(.71,0),pane(.71,1)],.034,dark)
   box(panel,.29,.046,.055,dark,.68,.945,s*1.022,.022)
   box(panel,.32,.123,.2,paint,-.81,1.213,s*1.163,.06)
   line(panel,[[-.93,1.09,s],[-.92,1.19,s*1.17]],.034,dark)
   line(p,[[-1.16,.219,s*1.046],[0,.197,s*1.067],[1.16,.219,s*1.048]],.043,dark)
   for(const a of [-1,1]){
     const wheel=group(p,a*1.715,.562,s*1.035)
     wheel.scale.z=s
     cylinder(wheel,.562,.355,rubber,0,0,0,'z')
     loop(wheel,.49,.069,rubber,0,0,.136)
     loop(wheel,.43,.021,rim,0,0,.191)
     cylinder(wheel,.402,.035,dark,0,0,.175,'z')
     cylinder(wheel,.329,.016,silver,0,0,.195,'z')
     box(wheel,.11,.29,.036,0xcd2213,.261,0,.207,.016)
     const spokes=group(wheel);wheels.push(spokes)
     for(let j=0;j<10;j++){
       const bar=group(spokes);bar.rotation.z=j*tau/10
       box(bar,.043,.37,.035,rim,.017,.235,.226,.012).rotation.z=.142
     }
     cylinder(wheel,.105,.05,rim,0,0,.23,'z')
     cylinder(wheel,.064,.05,dark,0,0,.249,'z')
     line(p,Array.from({length:29},(_,j)=>{const x=a*1.715+.605*cos(PI*j/28);return [x,.562+.605*sin(PI*j/28),s*width(x)]}),.022,paint)
   }
   box(p,.122,.177,.478,dark,-2.63,.656,s*.646,.058)
   for(let j=0;j<2;j++)box(p,.064,.026,.401,lamp,-2.68,.64+j*.061,s*.656,.012)
   box(p,.08,.083,.738,tail,2.63,.83,s*.497,.038)
 }
 box(p,.28,.459,1.85,paint,-2.55,.481,0,.136)
 box(p,.25,.726,1.879,paint,2.52,.669,0,.123)
 box(p,.126,.265,1.13,dark,-2.655,.409,0,.058)
 for(let j=0;j<7;j++)box(p,.02,.015,1.012,silver,-2.722,.32+.03*j,0)
 box(p,.28,.084,1.917,dark,-2.602,.219,0,.034)
 box(p,.093,.501,1.82,dark,2.629,.6,0,.042)
 for(const s of [-1,1]){
   box(p,.48,.724,.538,dark,.618,.87,.51*s,.147).rotation.z=-.15
   box(p,.831,.172,.55,dark,.29,.537,s*.51,.08)
   cylinder(p,.103,.16,silver,2.66,.42,s*.615,'x')
 }
 return {radius:3.14,rot:[.21,.62,0],floor:-.83,controls:[
 swatch('Paint',paint,[['Vermilion','#b62719'],['Arctic','#d6dce3'],['Sapphire','#1d48a7'],['Graphite','#26282c']]),
 options('Wheels',['Alloy','Sport'],i=>{rim.color.set(i?0x343238:0xd2d5da);wheels.forEach(g=>g.children.forEach((o,j)=>o.visible=!i||j%2===0))}),
 options('Doors',['Closed','Open'],i=>doors.forEach(({door,s})=>door.rotation.y=-s*i*.95))]}
}
function sofa(parent,cloth,wood){
 const p=group(parent)
 box(p,3.72,.32,1.38,wood,0,.245,0,.1)
 box(p,3.83,.78,.34,cloth,0,.777,-.553,.15)
 for(const s of [-1,1]){
   box(p,.37,.713,1.41,cloth,1.72*s,.633,0,.157)
   for(const z of [-.52,.52])cylinder(p,.078,.21,wood,s*1.655,.104,z)
 }
 for(let i=-1;i<=1;i++){
   box(p,1.013,.315,1.097,cloth,i*1.033,.515,.116,.15)
   box(p,1.013,.777,.357,cloth,i*1.033,.983,-.303,.163).rotation.x=-.195
 }
 for(const s of [-1,1]){const pillow=box(p,.573,.565,.238,s>0?0xb1552a:0xf2e4c5,s*1.183,.906,.12,.113);pillow.rotation.set(-.18,.39*s,-.27*s)}
 return p
}
function home(root,room){
 const wood=material(0x8a5539,.53),cloth=material('#c4ad91',.94),wall=material(0xe6dfd1),steel=material(0x242323)
 const p=group(root),seat=sofa(p,cloth,wood)
 const table=group(p)
 cylinder(table,.77,.09,wood,0,.436,0)
 cylinder(table,.286,.416,steel,0,.203,0)
 cylinder(table,.091,.245,0xe6d6bb,.24,.58,0)
 for(let i=0;i<3;i++)box(table,.36,.039,.283,[0xa25638,0x223344,0xeecfa4][i],-.224,.498+i*.042,.05).rotation.y=.15*i
 const rug=box(p,4.7,.04,3.1,0xe0c8a0,0,.014,0,.019)
 const pot=group(p)
 cylinder(pot,.31,.53,0xa44a32,0,.273,0,'y',32,.215)
 for(let j=0;j<16;j++){
   const a=j*2.4,y=.95+.12*(j%7),x=.401*sin(a),z=.42*cos(a)
   line(pot,[[0,.42,0],[x*.5,y*.84,z*.5],[x,y,z]],.013,0x3a5527)
   const leaf=mesh(pot,new T.SphereGeometry(1,12,10),j%2?0x366138:0x657945,x,y,z);leaf.scale.set(.152,.353,.057);leaf.rotation.set(.66,a,.6)
 }
 seat.position.set(-.31,0,-.695);pot.position.set(2.11,0,-.746);table.position.set(.24,0,.942)
 const fabrics=swatch('Upholstery',cloth,[['Oat','#c4ad91'],['Forest','#214d45'],['Rust','#a5492d'],['Ink','#23334d']])
 if(!room){
   root.position.y=-.66
   return {radius:3.14,rot:[.35,-.53,0],floor:-.66,controls:[fabrics,options('Layout',['Lounge','Corner'],i=>{
     seat.position.set(i?-.895:-.31,0,i?-.211:-.695);seat.rotation.y=i?.51:0
     pot.position.x=i?-2.274:2.11;table.position.x=i?1.218:.24;rug.rotation.y=i?.2:0
   })]}
 }
 p.position.set(-1.77,0,-1.002)
 box(root,12,.12,13,0xb99672,0,-.06,0)
 for(let j=-6;j<7;j+=.48)box(root,12,.006,.012,0x906f53,0,0,j)
 box(root,12,4.25,13,wall,0,6.246,0)
 box(root,.12,4,13,wall,-6,2,0);box(root,.12,4,13,wall,6,2,0)
 box(root,12,4,.14,wall,0,2,6.45)
 box(root,5.03,4,.14,wall,3.49,2,-6.39)
 for(let x=-6;x<=1.05;x+=1.4)box(root,.052,4,.08,steel,x,2,-6.33)
 const sky=new T.MeshBasicMaterial({color:0x9ecde3})
 box(root,38,22,.21,sky,0,4,-16)
 for(let i=0;i<29;i++)box(root,.9,3+sin(i*3)*1.73,.90,i%2?0x627d93:0x94aabe,-14+i,-.8,-10.65-3*sin(i)**2)
 for(let j=0;j<13;j++)box(root,.055,4,.17,wood,1.3+j*.114,2,-6.19)
 box(root,4.3,1.02,1,wood,3.57,.51,-5.81)
 box(root,4.47,.082,1.16,wall,3.57,1.044,-5.73)
 box(root,3.61,.955,1.11,wood,3.202,.49,-3.11,.05)
 box(root,3.881,.11,1.359,0xf1e6dc,3.202,1.031,-3.11,.05)
 for(let j=0;j<3;j++){
   const x=2.024+j*1.18
   cylinder(root,.32,.116,wood,x,.74,-2.027);cylinder(root,.084,.718,steel,x,.362,-2.027)
   cylinder(root,.015,1.56,steel,x,3.24,-3.11);cylinder(root,.133,.32,steel,x,2.48,-3.11,'y',48,.361)
   cylinder(root,.324,.032,new T.MeshBasicMaterial({color:0xffddaa}),x,2.31,-3.11)
 }
 box(root,.121,4,3.84,wall,.87,2,4.57)
 box(root,2.492,.48,3.26,wood,3.48,.24,4.47,.08)
 box(root,2.479,.33,3.25,0xf5f1e9,3.48,.65,4.47,.15)
 box(root,2.536,.122,1.93,0x566b67,3.48,.819,3.823,.05)
 for(let i of [-1,1])box(root,1.12,.235,.668,0xeee3d7,3.48+i*.61,.91,5.586,.108)
 for(const x of [-3,3.5]){
   box(root,2.11,1.64,.09,wood,x,2.24,6.265)
   box(root,1.95,1.48,.09,0xd0ab85,x,2.24,6.205)
   cylinder(root,.594,.052,0x9e4c26,x,2.24,6.129,'z')
 }
 const sun=new T.PointLight(0xffcf91,9,11)
 sun.position.set(2.8,2.3,-2.8);root.add(sun)
 box(root,1.15,.042,.76,0x282728,3.56,1.092,-5.69,.018)
 for(const x of [3.32,3.8])loop(root,.173,.009,0x808083,x,1.118,-5.68,"y")
 for(let j=0;j<4;j++){box(root,.851,.936,.43,wood,2.298+j*.871,2.73,-6.058,.021);box(root,.286,.022,.047,steel,2.298+j*.871,2.36,-5.826)}
 const stations=[[-.55,1.72,4.87,-1.49,1.22,-2.35],[-3.9,1.51,1.74,-1.1,1,-2.06],[.26,1.65,.11,3.21,1.2,-4.7],[2.04,1.55,.82,3.58,.96,4.69]]
 const api={room:true,station:0,stations,night:false,controls:[
 options('Walk to',['Entry','Lounge','Kitchen','Bedroom'],i=>api.station=i),
 options('Lighting',['Day','Night'],i=>{api.night=!!i;sky.color.set(i?0x101935:0x9ecde3);sun.intensity=i?27:9})]}
 return api
}

function sneaker(root){
 const body=material('#e5e1d9',.82),tread=material(0x191e27,.8),sole=material(0xf2ede1,.68),pop=material('#ef572a',.47),laces=material(0xfefcf1)
 const p=group(root,0,-.86,0)
 const shape=curve([[-2.48,.03,.445],[-2.385,.484,.608],[-1.88,.812,.847],[-1.08,.91,.956],[-.23,.791,1.23],[.49,.714,1.69],[1.16,.81,1.517],[1.95,.745,1.68],[2.306,.482,1.45],[2.371,.02,.84]])
 const top=(u,v)=>{const [x,w,h]=shape(u),a=v*PI;return [x,.427+(h-.429)*sin(a)**.712,w*cos(a)]}
 patch(p,body,94,40,top)
 for(const [start,end,m] of [[0,.154,tread],[.154,.446,sole],[.439,.49,pop]]){
   patch(p,m,90,24,(u,v)=>{const [x,w]=shape(u),a=v*tau;return [x+.066*cos(a),start+(end-start)*(.5+sin(a)*.5)+.237*max(-x-1.65,0)**2,w*1.06*cos(a)]})
 }
 for(const s of [-1,1]){
   patch(p,sole,84,10,(u,v)=>{const [x,w]=shape(u);return [x,.106+.355*v+.226*max(-x-1.65,0)**2,s*(w*1.051+.041*sin(PI*v))]})
   for(const [start,end] of [[.04,.32],[.692,.985]])patch(p,body,32,9,(u,v)=>{
     const a=start+u*(end-start)
     const pt=top(a,s===1?v*.14:1-v*.14);pt[2]+=s*.021;return pt
   })
   for(let j=0;j<3;j++)patch(p,pop,12,14,(u,v)=>{
     const t=.36+j*.068+u*.04+v*.07
     const pt=top(t,s===1?.041+v*.21:.959-v*.21);pt[2]+=s*.031;return pt
   })
   line(p,Array.from({length:24},(_,i)=>{const [x,w]=shape(.067+i*.037);return [x,.428+.22*max(-x-1.65,0)**2,s*w*1.065]}),.025,pop)
 }
 for(let i=0;i<19;i++){
   const [x,w]=shape(.102+i*.045)
   box(p,.182,.101,2*w,tread,x,.081+.22*max(-x-1.65,0)**2,0,.047)
 }
 const collar=loop(p,.478,.112,tread,1.402,1.542,0,'y');collar.scale.set(1.42,1,1)
 const hole=cylinder(p,.463,.072,tread,1.4,1.55,0);hole.scale.x=1.4
 for(let i=0;i<6;i++){
   const a=.327+i*.043
   line(p,Array.from({length:13},(_,j)=>{const [x,y,z]=top(a+.016*j/12,.253+j*.041);return [x,y+.061,z]}),.043,laces)
 }
 box(p,.141,.403,.18,pop,2.217,1.501,0,.047).rotation.z=-.29
 return {radius:2.84,rot:[.34,.45,-.12],controls:[
 swatch('Upper',body,[['Chalk','#e5e1d9'],['Ink','#232736'],['Sky','#7ab1ed']]),
 swatch('Trim',pop,[['Tangerine','#ef572a'],['Volt','#bddd36'],['Blue','#2144cb']]),
 options('Material',['Suede','Satin'],i=>{body.roughness=i?.18:.82;body.metalness=i?.3:.03})]}
}
function watch(root){
 const gold=material(0xd8ad68,.23,.74),ink=material(0x12212b,.34,.39),strap=material('#513022',.69),steel=material(0xb7cada,.26,.74)
 const gears=[],hands=[]
 for(const s of [-1,1]){
   box(root,1.21,1.83,.204,strap,0,s*1.96,-.226,.094)
   for(const t of [-1,1]){
     box(root,.175,.56,.337,gold,.691*t,1.137*s,-.099,.075)
     for(let i=0;i<13;i++)box(root,.013,.069,.015,0xe9c490,.52*t,(1.42+.112*i)*s,-.116)
   }
 }
 cylinder(root,1.338,.431,gold,0,0,0,'z',96)
 cylinder(root,1.251,.067,ink,0,0,.217,'z',96)
 loop(root,1.25,.039,steel,0,0,.253)
 cylinder(root,.145,.223,gold,1.397,0,0,'x')
 for(let i=0;i<60;i++){
   const g=group(root);g.rotation.z=i*PI/30
   box(g,i%5?.016:.057,i%5?.066:.159,.033,i%5?steel:gold,0,1.132,.277)
 }
 for(const [x,y,r,n] of [[-.457,-.183,.375,30],[.241,-.347,.324,26],[.518,.162,.24,18],[-.048,.539,.39,32]]){
   const g=group(root,x,y,.31);gears.push(g)
   loop(g,r-.043,.039,gold,0,0,0);cylinder(g,.08,.062,steel,0,0,0,'z')
   for(let j=0;j<n;j++){
     const a=group(g);a.rotation.z=j*tau/n
     box(a,.043,.066,.027,gold,0,r,0)
     if(j%5===0)box(a,.032,r-.044,.025,gold,0,r*.5,0)
   }
 }
 ;[.724,.947,1.028].forEach((size,j)=>{
   const h=group(root,0,0,.42+j*.041);hands.push(h)
   box(h,[.082,.05,.02][j],size+.147,.033,j===2?0xf5501e:0xf4f1d6,0,(size-.14)/2,0)
 })
 cylinder(root,.081,.073,gold,0,0,.541,'z')
 return {radius:3.07,rot:[.23,-.34,.26],controls:[swatch('Strap',strap,[['Cognac','#513022'],['Navy','#192943'],['Pine','#214239']]),options('View',['Full watch','Dial'],i=>root.scale.setScalar(i?1.84:1))],animate:t=>{
   gears.forEach((g,i)=>g.rotation.z=t*(i%2?-1:1)*[.31,.36,.52,.29][i])
   hands[0].rotation.z=.95-t/6875;hands[1].rotation.z=-1.05-t/573;hands[2].rotation.z=-t*tau/60
 }}
}
function bottle(root){
 const fluid=material('#e1a35a',.15,.28),black=material(0x181a1f,.24,.35),gold=material(0xd8ab67,.24,.71)
 const clear=material(0xeaf3fc,.11,.17,{transparent:true,opacity:.22,depthWrite:false})
 box(root,2.38,2.74,1.24,clear,0,-.43,0,.21)
 box(root,2.176,2.43,1.036,fluid,0,-.443,0,.176)
 box(root,2.128,.192,1.05,0xcabda7,0,-1.691,0,.072)
 cylinder(root,.419,.343,gold,0,1.043,0)
 const cap=group(root);cylinder(cap,.64,.789,black,0,1.6,0);cylinder(cap,.642,.052,gold,0,1.261,0)
 cylinder(root,.254,.361,gold,0,1.331,0)
 box(root,1.514,1.316,.021,0xeee8d9,0,-.364,.635)
 tag(root,'V E I L',0,-.206,.65,1.06,.33,'#151820')
 tag(root,'EAU DE PARFUM',0,-.666,.65,.97,.131,'#151820')
 const notes=['Bergamot · Cardamom · Amber','Fig leaf · Iris · Cedar','Rose · Plum · Musk']
 const api={radius:2.444,rot:[.1,-.39,0],note:notes[0],controls:[swatch('Fragrance',fluid,[['Amber','#e1a35a'],['Grove','#53916f'],['Bloom','#c8768b']],i=>api.note=notes[i]),options('Cap',['On','Lift'],i=>cap.position.y=i*.533)]}
 return api
}
function can(root){
 const metal=material(0xc6d0de,.245,.82),body=material(0xffffff,.36,.21)
 const label=cylinder(root,.836,2.99,body,0,0,0,'y',96)
 for(const s of [-1,1]){
   cylinder(root,s>0?.72:.832,.247,metal,0,s*1.588,0,'y',80,s>0?.832:.72)
   loop(root,.721,.043,metal,0,s*1.728,0,'y')
 }
 loop(root,.588,.017,metal,0,1.721,0,'y')
 const tab=loop(root,.156,.048,metal,0,1.753,.046,'y');tab.scale.y=1.73
 const ice=[]
 for(let j=0;j<22;j++){
   const cube=box(root,.33,.33,.33,material(0xcbeaf1,.124,.12,{transparent:true,opacity:.545}),0,0,0,.095)
   ice.push(cube)
 }
 const flavors=['CITRUS','CHERRY','LIME'],colors=['#f47521','#bc204b','#89af28']
 function design(i){
   body.map?.dispose()
   body.map=textMap((c,w,h)=>{
     c.fillStyle=colors[i];c.fillRect(0,0,w,h)
     for(let j=0;j<12;j++){
       c.strokeStyle='#ffffff54';c.lineWidth=4;c.beginPath();c.ellipse(762,734,190+j*23,122+j*20,-.47,0,tau);c.stroke()
     }
     c.textAlign='center';c.fillStyle='#fff7db'
     c.font='bold 36px Arial';c.fillText('S P A R K L I N G',w/2,137)
     c.font='bold italic 172px Arial';c.fillText('ZEST',w/2,396,614)
     c.font='bold 57px Arial';c.fillText(flavors[i],w/2,496)
     c.font='bold 32px Arial';c.fillText('330 ML',w/2,933)
   },1710,1000)
   body.needsUpdate=true;label.rotation.y=PI
 }
 design(0)
 function scrub(k){
   root.rotation.set(.21+.34*sin(k*PI),-.36+tau*k,.47-k*.93)
   root.scale.setScalar(.91+.36*sin(PI*k))
   ice.forEach((c,j)=>{
     const a=j*2.4+k*4
     c.position.set((1.54+j%4*.19)*sin(a),3.4*((j%7)/7-.41)+1.51*(k-.5),1.27*cos(a));c.rotation.set(a,j,k*6)
   })
 }
 scrub(.074)
 return {radius:2.78,rot:[0,0,0],campaign:true,controls:[options('Flavour',['Citrus','Cherry','Lime'],design),slider('Scroll the scene',scrub,.074)]}
}
function lens(root){
 const metal=material(0x222934,.356,.73),edge=material(0xbcc2cd,.219,.83),glass=material(0x0a3456,.089,.74),red=material(0xd24a17,.452)
 const parts=[]
 for(let j=0;j<6;j++){
   const p=group(root);parts.push(p)
   const r=[.963,1.147,1.159,1.106,1.1,1.132][j],m=[edge,metal,red,metal,edge,metal][j]
   cylinder(p,r,.32,m,0,0,0,'z',80)
   loop(p,r-.034,.034,edge,0,0,.159)
   cylinder(p,.908,.022,0x0d1218,0,0,.174,'z')
   for(let i=0;i<5;i++)loop(p,.817-i*.055,.021,metal,0,0,.189)
   const front=mesh(p,new T.SphereGeometry(1,50,28),glass,0,0,.201);front.scale.set(.59,.59,.082)
   if(j%2)for(let k=0;k<68;k++){
     const t=k*tau/68
     box(p,.047,.044,.268,metal,r*sin(t),r*cos(t),0).rotation.z=-t
   }
 }
 tag(parts[5],'A S P H E R I C A L',0,.966,.216,.833,.116)
 tag(parts[5],'50 mm   F1.4',0,-.968,.22,.659,.12)
 function separate(x){parts.forEach((p,j)=>p.position.z=(j-2.5)*(.361+.618*x))}
 separate(.64)
 return {radius:3.035,rot:[.387,-.936,0],controls:[slider('Separate elements',separate,.64),options('Focus ring',['Orange','Silver','Black'],i=>red.color.set([0xd24a17,0xdadce3,0x1d2127][i]))]}
}
return [car,r=>home(r,true),sneaker,watch,r=>home(r,false),bottle,can,lens]
})()

