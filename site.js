const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const header=$('header'),menu=$('.menu'),film=$('#film'),track=$('#motion'),play=$('.play')
function nav(open){
 header.classList.toggle('open',open);menu.setAttribute('aria-expanded',open)
}
menu.onclick=()=>nav(!header.classList.contains('open'))
all('header a').forEach(a=>a.onclick=()=>nav(false))
addEventListener('keydown',e=>{if(e.key==='Escape')nav(false)})
function stars(){
 const el=$('#stars'),c=el.getContext('2d')
 const w=el.width=el.clientWidth,h=el.height=el.clientHeight
 let seed=18618
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<w*h/3100;i++){
   const x=rand()*w,y=rand()*h
   c.fillStyle='rgba(183,207,255,'+(.09+rand()*.46)*(x<w*.42?.45:1)+')'
   c.beginPath();c.arc(x,y,rand()**3*.95+.35,0,Math.PI*2);c.fill()
 }
}
stars();addEventListener('resize',stars)
// Scrub exact frames from the film independently of MP4 seeking support.
const scrub=$('#scrub'),context=scrub.getContext('2d')
let manual=false,pending=false,desired=0,displayed=-1,playingAt=0
const sheets=new Map()
function getSheet(id){
 if(id<0||id>15)return
 if(!sheets.has(id)){
   const image=new Image()
   image.decoding='async'
   image.onload=()=>{if(Math.floor(desired/6)===id)paintFrame()}
   image.onerror=()=>sheets.delete(id)
   sheets.set(id,image)
   image.src='frame-'+String(id).padStart(2,'0')+'.jpg'
 }
 return sheets.get(id)
}
function counter(t){
 $('.time').textContent='0:0'+Math.min(6,Math.floor(t))+' / 0:06'
}
function paintFrame(){
 if(manual)return
 const group=Math.floor(desired/6),tile=desired%6,img=getSheet(group)
 if(img?.naturalWidth&&displayed!==desired){
   context.drawImage(img,tile%2*960,Math.floor(tile/2)*540,960,540,0,0,960,540)
   displayed=desired
   scrub.dataset.frame=desired
   counter(desired*6/95)
 }
 getSheet(group+1);getSheet(group-1)
 for(const id of sheets.keys())if(Math.abs(id-group)>2)sheets.delete(id)
}
function page(){
 pending=false
 const y=scrollY+innerHeight*.34,active=all('main>section').filter(el=>el.offsetTop<=y).at(-1)
 const id=innerHeight+scrollY>=document.documentElement.scrollHeight-3?'contact':active?.id==='quote'?'contact':active?.id
 header.classList.toggle('scrolled',scrollY>35)
 header.classList.toggle('in-scene',(id==='motion'||id==='gallery')&&!header.classList.contains('open'))
 for(const a of all('nav a')){
   if(a.hash==='#'+id)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
 }
 const top=track.getBoundingClientRect().top
 const height=$('.cinema').offsetHeight
 const t=Math.max(0,Math.min(1,(height*.65-top)/(track.offsetHeight-height*.35)))
 if(manual&&Math.abs(scrollY-playingAt)>4)followScroll()
 desired=Math.round(95*t)
 if(!manual&&top<height*1.5&&top>-track.offsetHeight){
   paintFrame()
   $('.progress div').style.transform='scaleX('+t+')'
 }
 const work=$('#work'),reveal=Math.min(1,Math.max(0,1-work.getBoundingClientRect().top/(innerHeight*.33)))
 work.style.opacity=reveal
 work.style.pointerEvents=reveal>.55?'auto':'none'
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(page)}}
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',schedule)
film.addEventListener('timeupdate',()=>{if(manual){counter(film.currentTime);$('.progress div').style.transform='scaleX('+(film.currentTime/film.duration||0)+')'}})
function pauseReel(){
 film.pause()
 $('.play path').setAttribute('d','M6 4L21 12 6 20Z');play.setAttribute('aria-label','Play film')
}
function startReel(reset){
 const start=reset||film.ended||desired>=94?0:manual?film.currentTime:desired/16
 manual=true;playingAt=scrollY
 scrub.hidden=true
 film.currentTime=start
 $('.play path').setAttribute('d','M5 4H10V20H5ZM14 4H19V20H14Z');play.setAttribute('aria-label','Pause film')
 film.play().catch(followScroll)
}
function followScroll(){
 if(manual){manual=false;scrub.hidden=false;pauseReel();counter(desired*6/95);schedule()}
}
film.onended=pauseReel

for(const link of all('a[href^="#"]'))link.addEventListener('click',followScroll)
play.onclick=()=>film.paused?startReel(false):pauseReel()
$('.reel').onclick=()=>{
 nav(false);window.scrollTo({top:track.offsetTop,behavior:'instant'});startReel(true)
}
page()
const hero=Studio.mount($('#hero-art'))
hero.setModel(0,0,[.26,-.3,.35],1.04)
const swatches=all('.controls button')
swatches.forEach((btn,i)=>btn.onclick=()=>{
 swatches.forEach((node,j)=>node.setAttribute('aria-pressed',i===j))
 hero.setMaterial(i)
 $('.glow').style.setProperty('--h',[226,232,14][i])
})
$('.copy').onclick=async()=>{
 const a=$('.email a')
 try{
   await navigator.clipboard.writeText(a.textContent)
   $('.feedback').textContent='Email address copied'
 }catch{
   const range=document.createRange();range.selectNodeContents(a)
   getSelection().removeAllRanges();getSelection().addRange(range)
   $('.feedback').textContent='Email selected. Copy to clipboard.'
 }
 setTimeout(()=>$('.feedback').textContent='',2500)
}
galleryRoom()
startDemos()

