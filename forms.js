// Parametric surfaces shared by the WebGL and Canvas renderers.
const Forms = (() => {
  const {sin,cos,PI,sqrt,min,max,abs} = Math, tau=2*PI
  const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
  function unit([x,y,z]){
    const l=1/(sqrt(x*x+y*y+z*z)||1)
    return [x*l,y*l,z*l]
  }
  function center(t,kind) {
    if(kind===1) return [2.22*cos(t),2.22*sin(t),.5*sin(3*t)]
    if(kind===2) return [2.42*cos(t),2.42*sin(t),.81*sin(2*t)]
    return [sin(t)+2*sin(2*t), cos(t)-2*cos(2*t),-1.02*sin(3*t)]
  }
  function model(kind=0,steps=320,sides=100) {
    const rows=steps*sides
    const verts=new Float32Array(rows*7)
    const indices=new Uint16Array(rows*6)
    const centers=Array.from({length:96},(_,i)=>center(i*tau/96,kind))
    for(let i=0;i<steps;i++){
      const t=tau*i/steps, p=center(t,kind)
      const T=unit(sub(center(t+.0001,kind),center(t-.0001,kind)))
      const A=unit(cross(T,[0,0,1])), B=cross(T,A)
      for(let j=0;j<sides;j++){
        const v=j*tau/sides
        let r=.712+.118*sin(t*3-.3)+.1*cos(2*v+3*t+.2)+.033*sin(3*v-5*t)+.022*sin(v*4+7*t)
        if(kind===1)r=1.16+.09*Math.cos(48*t+v*3)+.13*sin(3*t+v*2)
        if(kind===2)r=1.02+.24*cos(5*v-7*t)+.05*sin(10*v-14*t)
        const a=r*cos(v), b=r*sin(v)
        let k=7*(i*sides+j)
        for(let d=0;d<3;d++) verts[k+d]=p[d]+a*A[d]+b*B[d]
      }
    }
    for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){
      const vi=i*sides+j, k=vi*7, r=(i+1)%steps*sides+j,l=(i+steps-1)%steps*sides+j
      const u=i*sides+(j+1)%sides, d=i*sides+(j+sides-1)%sides
      const delta=(a,b)=>[0,1,2].map(h=>verts[a*7+h]-verts[b*7+h])
      const n=unit(cross(delta(u,d),delta(r,l)))
      verts.set(n,k+3)
      let ao=0
      for(const q of centers) {
        const x=q[0]-verts[k],y=q[1]-verts[k+1],z=q[2]-verts[k+2]
        const dist=x*x+y*y+z*z
        const factor=max(0,x*n[0]+y*n[1]+z*n[2]+.47)
        ao+=factor/(dist*dist+.05)
      }
      verts[k+6]=.12+.88*Math.exp(-ao*.39)
      indices.set([vi,u,r,r,u,(i+1)%steps*sides+(j+1)%sides],6*vi)
    }
    return {verts,indices,buf:new Float32Array(verts.length)}
  }
  function matrix(a,b,c) {
    const X=cos(a),x=sin(a),Y=cos(b),y=sin(b),Z=cos(c),z=sin(c)
    return [Z*Y,Z*y*x-z*X,Z*y*X+z*x,z*Y,z*y*x+Z*X,z*y*X-Z*x,-y,Y*x,Y*X]
  }
  function transform(mesh,rot,size,zoom=1){
    const m=matrix(...rot), s=size*zoom/8.36
    const {buf,verts:v}=mesh
    for(let i=0;i<v.length;i+=7){
      const x=v[i],y=v[i+1],z=v[i+2],a=v[i+3],b=v[i+4],c=v[i+5]
      buf[i]=size*.5+s*(x*m[0]+y*m[1]+z*m[2])
      buf[i+1]=size*.5+s*(x*m[3]+y*m[4]+z*m[5])
      buf[i+2]=(x*m[6]+y*m[7]+z*m[8])
      buf[i+3]=a*m[0]+b*m[1]+c*m[2]
      buf[i+4]=a*m[3]+b*m[4]+c*m[5]
      buf[i+5]=a*m[6]+b*m[7]+c*m[8]
      buf[i+6]=v[i+6]
    }
    return buf
  }
  function paint(mesh,rot,size,tex,zoom=1){
    const v=transform(mesh,rot,size,zoom), idx=mesh.indices
    const output=new Uint8ClampedArray(size*size*4)
    const zbuf=new Float32Array(size*size).fill(-100)
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i]*7,b=idx[i+1]*7,c=idx[i+2]*7
      const x=v[a],y=v[a+1],dx=v[b]-x,dy=v[b+1]-y,ex=v[c]-x,ey=v[c+1]-y
      const det=dx*ey-dy*ex
      if(det<=0)continue
      const x0=max(0,Math.ceil(x+min(0,dx,ex))), x1=min(size-1,x+max(0,dx,ex))
      const y0=max(0,Math.ceil(y+min(0,dy,ey))), y1=min(size-1,y+max(0,dy,ey))
      for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
        const B=((px-x)*ey-(py-y)*ex)/det,C=((py-y)*dx-(px-x)*dy)/det,A=1-B-C
        if(B<0||C<0||A<0)continue
        const p=py*size+px, depth=v[a+2]*A+v[b+2]*B+v[c+2]*C
        if(depth<zbuf[p])continue
        zbuf[p]=depth
        const nx=v[a+3]*A+v[b+3]*B+v[c+3]*C,ny=v[a+4]*A+v[b+4]*B+v[c+4]*C,nz=v[a+5]*A+v[b+5]*B+v[c+5]*C
        const sc=511.5/sqrt(nx*nx+ny*ny+nz*nz)
        const uv=4*(((512+sc*nx)|0)+1024*((512-sc*ny)|0))
        const light=(v[a+6]*A+v[b+6]*B+v[c+6]*C)*(.91+depth*.055)
        for(let h=0;h<3;h++)output[p*4+h]=tex[uv+h]*light
        output[p*4+3]=255
      }
    }
    return output
  }
  return {model,matrix,paint}
})()
if(typeof module!=='undefined')module.exports=Forms


