;(()=>{
 const form=document.querySelector('.inquiry'),fields=form.elements,byId=id=>document.getElementById(id)
 // Editable sample estimates in USD. Replace these with published rates when available.
 const costs={base:[400,800,1400,1100,500],additionalPage:95,model:300,animation:180,shop:350}
 const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
 const items=['model','animation','shop']
 function update(){
   const amount=costs.base[fields.type.selectedIndex]+(fields.pages.value-1)*costs.additionalPage+items.reduce((v,key)=>v+(fields[key].checked?costs[key]:0),0)
   byId('page-number').value=fields.pages.value
   byId('total').value=money.format(amount)+' – '+money.format(Math.round(amount*1.45/25)*25)
 }
 const reference=document.querySelector('.reference'),status=byId('form-status')
 const prompt='Choose WhatsApp or Gmail to review your draft before sending.'
 const attachment=byId('design-attachment'),include=byId('include-design'),feedback=byId('file-status')
 const recipient=byId('copy-recipient'),phone=byId('copy-number')
 let proof=null

 const native=byId('native-image')
 function resetDraft(){
   status.textContent=prompt
 }
 function sharingHelp(){
   resetDraft()
   byId('share-contacts').hidden=true
   byId('share-help').textContent=include.checked
     ? (proof?.branded?'Anyone with the link can view this design and a small copy of your logo. Links do not expire. For full quality, attach the saved PNG.':'The link reopens your customized product and does not expire.')
     : 'Your draft will contain text only. Copy or save the image to attach it manually.'
   feedback.textContent=''
 }
 include.onchange=sharingHelp
 function setProof(link){
   resetDraft()
   proof=null
   attachment.hidden=true
   native.hidden=true
   include.checked=false
   const thumbnail=byId('see-design').querySelector('img')
   if(thumbnail)thumbnail.removeAttribute('src')
   if(!link?.capturePreview)return
   const image=link.capturePreview()
   // Prepare the file before submission to keep share() within the user gesture.
   const binary=atob(image.url.split(',')[1]),bytes=new Uint8Array(binary.length)
   for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
   const file=new File([bytes],image.name,{type:'image/png'})
   proof={...image,file}
   thumbnail.src=image.url
   byId('file-title').textContent=file.name
   let canShare=false
   try{canShare=!!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
   native.hidden=!canShare
   include.checked=!!image.view
   byId('include-row').hidden=!image.view
   byId('copy-design').hidden=!(window.ClipboardItem&&navigator.clipboard?.write)
   attachment.hidden=false
   sharingHelp()
 }
 byId('see-design').onclick=byId('save-design').onclick=()=>proof?.open()
 byId('copy-design').onclick=async()=>{
   if(!proof)return
   try{
     await navigator.clipboard.write([new ClipboardItem({'image/png':proof.file})])
     feedback.textContent='Image copied. Paste it into the draft before sending.'
   }catch{feedback.textContent='Couldn’t copy the image. Use Save PNG to attach it instead.'}
 }
 for(const contact of [recipient,phone])contact.onclick=async()=>{
   try{
     await navigator.clipboard.writeText(contact.textContent.trim())
     feedback.textContent=contact===phone?'WhatsApp number copied.':'Email address copied.'
   }catch{feedback.textContent='Select and copy the contact above.'}
 }
 let demo='',settings='',suggestion=''
 function suggest(){
   const intro=['I’d like a website like this for my business. Can we discuss cost and timing?',
     'Could you tell me more about how this works and what’s included?', ''][fields.intent.selectedIndex]
   const draft=demo?intro:''
   if(!fields.brief.value.trim()||fields.brief.value===suggestion){
     fields.brief.value=draft
     fields.brief.setCustomValidity('')
   }
   suggestion=draft
 }
 function setDemo(name,options='',link){
   setProof(link)
   demo=name
   settings=options
   reference.hidden=!demo
   reference.querySelector('strong').textContent=demo
   reference.querySelector('p').textContent=settings
   fields.intent.options[0].textContent=demo?'I want a website like this':'I want a website'
   suggest()
   update()
   status.textContent=prompt
 }
 function selections(link){
   if(link.closest('#builder'))return link.dataset.settings||''
   if(link.closest('#showroom')){
     return [...document.querySelectorAll('.choices fieldset')].map(group=>{
       const option=group.querySelector('[aria-pressed="true"]')
       const range=group.querySelector('input')
       return group.querySelector('legend').textContent+': '+(option?option.textContent:range.value+'%')
     }).join(' · ')
   }
   if(link.closest('#product'))return 'Finish: '+document.querySelector('.finishes span').textContent
   if(link.closest('.original-dialog')){
     const tools=document.querySelector('.demo-tools')
     const finish=tools.querySelector('[aria-pressed="true"]'),city=tools.querySelector('select'),slider=tools.querySelector('input')
     if(finish)return 'Finish: '+finish.getAttribute('aria-label')
     if(city)return 'Host city: '+city.value
     if(slider)return 'Parts separated: '+slider.value+'%'
   }
   return ''
 }
 document.querySelectorAll('.plan-demo').forEach(link=>link.addEventListener('click',()=>{
   fields.type.selectedIndex=Number(link.dataset.type)
   fields.intent.selectedIndex=0
   setDemo(link.dataset.demo,selections(link),link)
   link.closest('dialog')?.close()
 }))
 document.querySelector('.remove-demo').onclick=()=>{
   setDemo('')
   fields.type.focus({preventScroll:true})
 }
 fields.intent.onchange=suggest
 setDemo('')
 function brief(){
   const extras=items.filter(k=>fields[k].checked).map(k=>fields[k].parentElement.textContent.trim())
   const context=demo?['Demo — '+demo,...(settings?['Selections — '+settings]:[])]:[]
   return ['Hello Raymond,','',...context,'Request — '+fields.intent.value,fields.brief.value.trim(),'','Website type — '+fields.type.value,'Pages — '+fields.pages.value,'Extras — '+(extras.join(', ')||'None selected'),'Sample estimate — '+byId('total').value+' USD','Budget — '+fields.budget.value,'Timeline — '+fields.timeline.value,'',fields.client.value.trim(),fields.email.value.trim()].join('\n')
 }
 form.addEventListener('input',e=>{e.target.setCustomValidity('');update();resetDraft()})
 function addressed(via,subject,body){
   const email=document.querySelector('.email a').textContent.trim()
   if(via==='mail')return 'mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
   const url=new URL(document.querySelector('.contact-links a[href^="'+(via==='gmail'?'https://mail.google.com/':'https://wa.me/')+'"]').href)
   if(via==='gmail'){url.searchParams.set('su',subject);url.searchParams.set('body',body)}
   else url.searchParams.set('text',body)
   return url.href
 }
 form.onsubmit=async e=>{
   e.preventDefault()
   for(const input of [fields.client,fields.brief]){
     if(!input.value.trim()){input.setCustomValidity('Please fill out this field.');input.reportValidity();return}
   }
   resetDraft()
   const via=e.submitter?.value||'gmail',subject='Project inquiry — '+(demo||fields.type.value)
   const app={gmail:'Gmail',whatsapp:'WhatsApp',mail:'your email app'}[via]
   const selected=proof
   if(via==='file'){
     if(!selected)return
     byId('share-contacts').hidden=false
     status.textContent='Choose an app and select Raymond as the recipient.'
     try{
       await navigator.share({files:[selected.file],text:brief(),title:subject})
       if(proof===selected)status.textContent='Check the recipient, PNG and brief in the selected app.'
     }catch(error){
       if(proof===selected)status.textContent=error.name==='AbortError'?'Sharing canceled. Your design is still here.':'File sharing failed. Choose WhatsApp or Gmail below to send a link.'
     }
     return
   }
   const link=selected?.view&&include.checked?new URL(selected.view,location.href).href:''
   const message=brief()+(link?'\n\nView product design\n'+link:'')
   const href=addressed(via,subject,message)
   status.textContent='Review your draft to Raymond in '+app+' before sending.'
   if(via==='mail'){location.href=href;return}
   window.open(href,'_blank','noopener,noreferrer')
 }
 form.querySelector('.copy-brief').onclick=async()=>{
  try{await navigator.clipboard.writeText(brief());status.textContent='Brief copied. Paste it into WhatsApp, Gmail or Fiverr.'}
  catch{const area=document.createElement('textarea');area.value=brief();area.readOnly=true;status.textContent='Select and copy your brief below.';status.append(area);area.select()}
 }
 update()
 const lite=document.querySelector('.lite')
 function mode(on){
   window.liteMode=on
   document.documentElement.classList.toggle('lite-on',on)
   lite.setAttribute('aria-pressed',on);lite.textContent=on?'Lite on':'Lite mode'
   window.dispatchEvent(new Event('quality'));window.dispatchEvent(new Event('resize'))
 }
 let value=null
 try{value=localStorage.getItem('rmLite')}catch{}
 mode(value===null?!!navigator.connection?.saveData:value==='true')
 lite.onclick=()=>{mode(!window.liteMode);try{localStorage.setItem('rmLite',String(window.liteMode))}catch{}}
})()
