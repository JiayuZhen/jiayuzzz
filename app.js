const art=document.querySelector('.art'),out=document.querySelector('output'),targets=document.querySelector('.targets')
const img=art.querySelector('img'), buttons=[...targets.children]
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const TAU=Math.PI*2, clamp=n=>Math.max(0,Math.min(1,n)), ease=n=>(1-Math.cos(Math.PI*clamp(n)))/2
let timer,frame,paused=reduce.matches,elapsed=0,last=0,spin=-10,blink=-10
let aimX=0,aimY=0,x=0,y=0
function layer(left,top,w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;c.setAttribute('aria-hidden','true')
 Object.assign(c.style,{position:'absolute',pointerEvents:'none',left:left/15.86+'%',top:top/9.92+'%',width:w/15.86+'%',height:h/9.92+'%'})
 art.insertBefore(c,targets)
 const g=c.getContext('2d')
 g.translate(-left,-top)
 return g
}
function eye(){
 const g=layer(475,235,64,36)
 const lid=new Path2D('M480 257 Q495 237 530 247 Q508 269 480 257Z')
 return (dt,t)=>{
  const a=1-Math.exp(-dt*13)
  x+=(aimX-x)*a;y+=(aimY-y)*a
  g.clearRect(475,235,64,36)
  g.save();g.clip(lid)
  g.drawImage(img,504,245,15,16,478,242,54,21)
  const px=499+x*12,py=253+y*4-x*2
  const iris=g.createRadialGradient(px,py,4,px,py,12)
  iris.addColorStop(0,'#823213');iris.addColorStop(.72,'#c66115');iris.addColorStop(1,'#321505')
  g.fillStyle=iris;g.beginPath();g.arc(px,py,12,0,TAU);g.fill()
  g.fillStyle='#130b08';g.beginPath();g.arc(px,py,7,0,TAU);g.fill()
  g.fillStyle='#fff3d3';g.beginPath();g.arc(px+3,py-3,1.6,0,TAU);g.fill()
  const shadow=g.createLinearGradient(500,243,502,260)
  shadow.addColorStop(0,'#180906ee');shadow.addColorStop(.6,'#36130300');shadow.addColorStop(1,'#33150377')
  g.fillStyle=shadow;g.fillRect(475,236,64,34)
  const close=ease((t-blink)*10)-ease((t-blink-.11)*7)
  if(close){g.fillStyle='#634531';g.fillRect(478,239,56,25*close)}
  g.restore()
 }
}
// Project a torus once into a depth buffer. Each frame advances its painted
// pastry texture around the major axis while the light stays in world space.
function halo(){
 // Local file previews cannot sample pixels from a sibling image.
 // The original painting already contains a static halo.
 if(location.protocol==='file:' && img.src.startsWith('file:')) return ()=>{}
 const back=layer(364,25,290,180),g=layer(355,-10,310,222)
 const glow=back.createRadialGradient(506,120,15,506,120,131)
 glow.addColorStop(0,'#fffaad');glow.addColorStop(.5,'#ffbd50');glow.addColorStop(1,'#e99840')
 const mask=new Path2D('M387 155 C383 109 491 43 581 58 Q635 65 626 113 Q618 152 530 174 Q396 211 387 155')
 back.save();back.clip(mask);back.fillStyle=glow;back.fillRect(366,32,283,170)
 let seed=182
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<720;i++){
  const a=rand()*TAU;back.strokeStyle='rgba(255,251,192,'+rand()*.5+')'
  back.beginPath();back.moveTo(507,119);back.lineTo(507+Math.cos(a)*165,119+Math.sin(a)*165);back.stroke()
 }
 back.restore()
 const tex=document.createElement('canvas');tex.width=1024;tex.height=256
 const c=tex.getContext('2d',{willReadFrequently:true})
 // Brush texture sampled from the original crust, tiled with mirrored edges.
 for(let i=0;i<16;i++)for(let j=0;j<8;j++){
  c.save();c.translate((i+i%2)*64,(j+j%2)*32);c.scale(i%2?-1:1,j%2?-1:1)
  c.drawImage(img,483,81,61,30,0,0,64,32);c.restore()
 }
 const pixels=c.getImageData(0,0,1024,256).data
 const w=266,h=154,display=document.createElement('canvas')
 display.width=w;display.height=h
 const surface=display.getContext('2d'),data=surface.createImageData(w,h),buf=data.data
 const depth=new Float32Array(w*h).fill(-999),uv=new Uint32Array(w*h),lit=new Float32Array(w*h)
 const active=[]
 for(let i=0;i<2400;i++){
  const u=i*TAU/2400,cu=Math.cos(u),su=Math.sin(u)
  for(let j=0;j<512;j++){
   const v=j*TAU/512,cv=Math.cos(v),sv=Math.sin(v)
   const r=87+35*cv+1.2*Math.sin(5*u+v)+.8*Math.sin(9*u-2*v)
   const z=33*sv,px=r*cu,py=r*su*.25-z*.968
   const k=Math.round(133+.96*px+.28*py)+w*Math.round(77-.28*px+.96*py)
   const d=r*su*.968+z*.25
   if(depth[k]>=d)continue
   if(depth[k]===-999)active.push(k)
   depth[k]=d;uv[k]=(j>>1)*1024+Math.floor(i*1024/2400)
   lit[k]=.55+.62*Math.max(0,.36*cu*cv+.12*su*cv+.92*sv)+.24*Math.max(0,-sv)
  }
 }
 let prev=-1
 return t=>{
  const shift=Math.floor(t*38+1024*ease((t-spin)/1.55))%1024
  if(prev===shift)return
  prev=shift
  for(const k of active){
   const p=uv[k],s=4*((p&~1023)+((p-shift)&1023)),d=k*4,l=lit[k]
   buf[d]=pixels[s]*l+12;buf[d+1]=pixels[s+1]*l;buf[d+2]=pixels[s+2]*l*.88;buf[d+3]=255
  }
  surface.putImageData(data,0,0)
  g.clearRect(355,-10,310,222)
  g.drawImage(display,374,37+5*Math.sin(t*1.25))
 }
}
// The support plate stays fixed. Its soft edges meet the original painting
// in the sky and fabric, away from the hands, the computer and the ports.
function mountSupport(plate){
 const background=layer(0,160,400,400)
 const size=plate.naturalWidth
 background.canvas.width=size
 background.canvas.height=size
 background.drawImage(plate,0,0)
 background.globalCompositeOperation='destination-in'
 for(const vertical of [false,true]){
  const fade=background.createLinearGradient(0,0,vertical?0:size,vertical?size:0)
  const stops=vertical?[.16,.244,.86,.99]:[.215,.31,.815,.94]
  stops.forEach((pos,i)=>fade.addColorStop(pos,i===0||i===3?'transparent':'black'))
  background.fillStyle=fade
  background.fillRect(0,0,size,size)
 }
}

function laptop(){
 const plate=document.querySelector('#support')
 if(!plate.naturalWidth)return ()=>{}
 mountSupport(plate)
 const g=layer(108,225,225,155)
 g.canvas.width=900
 g.canvas.height=620
 g.setTransform(4,0,0,4,-432,-900)
 const button=buttons[0]
 const logo=new Path2D('M0 -6 C-4 -9 -9 -7 -9 -1 C-9 4 -5 11 -2 9 Q0 8 3 9 Q6 10 9 3 Q3 0 8 -5 Q5 -9 0 -6 M0 -7 Q-1 -11 5 -12 Q5 -8 0 -7')
 const deck=new Path2D('M134 349.5 L267 348 L312 359 L206 366.5 Z')
 function metal(x,y,endX,endY,colors){
  const gradient=g.createLinearGradient(x,y,endX,endY)
  colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color))
  return gradient
 }
 let closed=false,progress=0,previous=-1
 button.setAttribute('aria-pressed','false')
 button.addEventListener('click',()=>{
  closed=!closed
  button.setAttribute('aria-pressed',String(closed))
  button.dataset.note=closed?'MacBook asleep. Pigeon still on call.':'Back to work.'
  if(paused)draw(1)
 })
 function draw(dt){
  progress=paused?Number(closed):clamp(progress+(closed?1:-1)*dt/.98)
  if(previous===progress)return
  previous=progress
  const fraction=ease(progress)
  const angle=(1-fraction)*Math.PI*.54
  const up=Math.sin(angle),reach=Math.cos(angle)
  // The inner face rotates about the two rear corners of the keyboard.
  const ax=206-74*reach-26*up,ay=366.5-16.4*reach-107*up
  const bx=312-44*reach-31*up,by=359-11*reach-79*up
  const lid=new Path2D()
  lid.moveTo(ax+5,ay+(by-ay)*.045)
  lid.lineTo(bx-5,by-(by-ay)*.045)
  lid.quadraticCurveTo(bx,by,bx+(312-bx)*.045,by+(359-by)*.045)
  lid.lineTo(311.5,358)
  lid.quadraticCurveTo(312,359,309,359.2)
  lid.lineTo(210,366.4)
  lid.quadraticCurveTo(206,366.5,204,365.5)
  lid.lineTo(ax+(206-ax)*.05,ay+(366.5-ay)*.05)
  lid.quadraticCurveTo(ax,ay,ax+5,ay+(by-ay)*.045)
  g.clearRect(108,225,225,155)
  g.save()
  g.fillStyle='rgba(28,18,11,'+(.09+.55*fraction**3)+')'
  g.fill(deck)
  g.fillStyle='#251f1c'
  g.fill(lid)
  const dx=1.65*up,dy=-2.7+1.1*up
  g.fillStyle=metal(135,345,312,363,['#c3b7a7','#635a53','#e2d7c9','#504941'])
  for(let i=1;i<=6;i++){
   g.translate(dx/6,dy/6)
   g.fill(lid)
  }
  g.fillStyle=metal(ax,ay,284,382,['#e0d5c5','#c2b8af','#958f89','#746c66','#4c4641'])
  g.fill(lid)
  g.save()
  g.clip(lid)
  const glint=145+114*fraction
  g.fillStyle=metal(glint-42,330,glint+42,302,['#fff4d600','#fff9e242','#fff4d600'])
  g.fill(lid)
  const cx=(ax+bx+518)/4,cy=(ay+by+725.5)/4
  g.translate(cx,cy)
  g.transform((bx-ax+106)/240,(by-ay-7.5)/240,(518-ax-bx)/220,(725.5-ay-by)/190,0,0)
  g.fillStyle='#191715'
  g.fill(logo)
  g.restore()
  g.strokeStyle=metal(ax,ay,290,366,['#fff8de','#cfc4b7','#635952'])
  g.lineWidth=.8
  g.stroke(lid)
  g.restore()
  button.style.setProperty('--x',cx/15.86+'%')
  button.style.setProperty('--y',cy/9.92+'%')
 }
 return draw
}

function clearNote(){
 clearTimeout(timer);out.textContent=''
 targets.querySelector('.chosen')?.classList.remove('chosen')
}
function flash(){
 const light=document.createElement('div'),r=buttons[4].getBoundingClientRect()
 light.className='flash'
 light.style.setProperty('--cx',r.left+r.width/2+'px')
 light.style.setProperty('--cy',r.top+r.height/2+'px')
 document.body.append(light)
 light.animate([{opacity:0},{opacity:.94,offset:.09},{opacity:.28,offset:.38},{opacity:0}],{duration:490}).onfinish=()=>light.remove()
}
// Hinged shoulder and outer flight feathers, in the painting's coordinates.
function wings(){
 const g=layer(780,0,710,252)
 const far=new Path2D(`M1049 193 Q1012 179 1019 149 Q987 120 943 126
 Q920 129 850 141 Q847 151 895 155 L879 156 Q888 171 938 169
 L918 171 Q929 185 958 187 Q943 207 963 212 L980 208 Q978 239 999 224
 L997 242 Q1012 229 1036 208 L1062 207 Z`)
 const near=new Path2D(`M1184 142 Q1197 116 1186 101 Q1172 69 1211 43 L1268 -1
 H1427 Q1415 21 1350 54 Q1370 68 1324 94 Q1341 109 1311 124
 Q1327 135 1297 164 Q1247 132 1184 142Z`)
 const foreground=new Path2D(`M778 245 L987 245 Q1008 239 1037 208 L1066 206
 L1056 194 L1047 191 L1034 187 L1035 180 L1018 169 L1029 160 L1016 153
 L1022 144 L1021 100 L1169 91 L1179 139 Q1201 137 1230 136
 Q1258 135 1289 159 L1298 158 Q1315 137 1335 132 L1376 105
 L1476 102 L1476 255 L778 255 Z`)
 const plate=document.createElement('canvas')
 plate.width=710;plate.height=252
 const sky=plate.getContext('2d')
 sky.translate(-780,0)
 // Replace only the sky uncovered by the feathers, behind the original figure.
 sky.lineWidth=26;sky.filter="blur(7px)";sky.lineJoin='round'
 for(const path of [far,near]){sky.fill(path);sky.stroke(path)}
 sky.filter='none'
 sky.lineWidth=4
 for(const path of [far,near]){sky.fill(path);sky.stroke(path)}
 sky.globalCompositeOperation='source-in'
 sky.drawImage(img,781,8,222,107,777,-3,725,260)
 sky.globalCompositeOperation='source-atop'
 sky.drawImage(img,765,36,246,86,780,101,277,152)
 sky.globalCompositeOperation='source-atop'
 sky.fillStyle='rgba(5,26,30,.05)';sky.fillRect(780,0,710,252)
 let since=-10,active=false
 function wing(path,x,y,angle,spread,tip,delay){
  g.save();g.translate(x,y);g.rotate(angle);g.translate(-x,-y)
  // The distal feathers trail the shoulder; the coverts hide the joint.
  g.save();g.clip(path);g.drawImage(img,0,0);g.restore()
  g.save();g.translate(tip,y-47);g.rotate(delay);g.translate(-tip,47-y)
  g.clip(path);g.beginPath()
  if(spread<0)g.rect(790,0,tip-790,200)
  else g.rect(tip,0,1460-tip,125)
  g.clip();g.drawImage(img,0,0);g.restore()
  g.restore()
 }
 function draw(t){
  if(!active)return
  const time=(performance.now()-since)/1000
  g.clearRect(780,0,710,252)
  if(paused||time>=4.8){active=false;art.getAnimations().filter(a=>a.id==='wing-view').forEach(a=>a.cancel());return}
  // Two lifts, with a softer second stroke and a brief rest between them.
  function stroke(s){
   return ease((s-.35)/.88)-ease((s-1.23)/1.03)+
    .83*(ease((s-2.32)/.86)-ease((s-3.18)/1.07))
  }
  const lift=stroke(time),trail=stroke(time-.12)
  if(!lift&&!trail)return
  g.drawImage(plate,780,0)
  wing(far,1054,202,.315*lift,-1,966,.22*(trail-lift))
  wing(near,1287,158,-.26*trail,1,1270,.18*(trail-lift))
  g.save();g.clip(new Path2D('M997 240 Q1003 220 1011 199 L1048 183 L1063 205 L1039 211Z'))
  g.drawImage(img,0,0);g.restore()
  // Anchor the overlapping shoulder feathers under the robe.
  g.save()
  g.clip(new Path2D('M1184 141 L1196 113 Q1228 108 1253 125 Q1283 138 1303 117 L1313 144 L1297 164 L1234 160 Z'))
  g.drawImage(img,0,0);g.restore()
  g.save();g.clip(foreground);g.drawImage(img,0,0);g.restore()
 }
 function play(){
  if(paused||active)return
  since=performance.now();active=true
  // On narrow displays pan from the plug to the angel and back.
  const rect=art.getBoundingClientRect()
  const offset=Math.min(rect.width*.33,Math.max(0,rect.left+.92*rect.width-innerWidth))
  if(offset>2){
   const pan='translateX(-'+offset+'px)'
   art.animate([{transform:'none'},{transform:pan,offset:.16},{transform:pan,offset:.84},{transform:'none'}],
     {duration:4800,easing:'ease-in-out',id:'wing-view'})
  }
 }
 return {play,draw}
}

function start(){
 const gaze=eye(),ring=halo(),lid=laptop(),angel=wings()
 let visible=true
 function tick(now){
  const dt=Math.min((now-last)/1000,.05);last=now
  elapsed+=dt
  gaze(dt,elapsed);ring(elapsed);lid(dt);angel.draw(elapsed)
  if(!paused&&visible)frame=requestAnimationFrame(tick)
 }
 function resume(){
  cancelAnimationFrame(frame)
  if(paused){document.querySelectorAll(".flash").forEach(f=>f.remove());art.style.translate='none';aimX=aimY=x=y=0}
  tick(performance.now())
 }
 reduce.addEventListener('change',()=>{paused=reduce.matches;resume()})
 const observer=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible) resume()
  else cancelAnimationFrame(frame)
 })
 observer.observe(art)
 targets.hidden=false
 document.addEventListener('click',e=>{
  clearNote()
  let b=e.target.closest('.targets button')
  if(!b&&e.target===img){
   const r=img.getBoundingClientRect()
   const u=(e.clientX-r.left)*1586/r.width,v=(e.clientY-r.top)*992/r.height
   if(u>732&&u<819&&v>257&&v<309){buttons[2].click();return}
   const shut=buttons[0].getAttribute('aria-pressed')==='true'
   if((u>132&&u<310&&v>338&&v<378)||(!shut&&u>188&&u<310&&v>261&&v<=338)){
    buttons[0].click();return
   }
  }
  if(!b)return
  b.classList.add('chosen');out.textContent=b.dataset.note
  if(!paused&&!reduce.matches){
   if(b===buttons[2])angel.play()
   if(b===buttons[4])flash()
   if(b===buttons[3]&&elapsed-spin>1.55)spin=elapsed
   if(b===buttons[1])blink=elapsed
  }
  timer=setTimeout(clearNote,3400)
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape')clearNote()})
 function look(e){
  if(paused||!visible)return
  const r=img.getBoundingClientRect()
  const dx=e.clientX-r.left-r.width*.315,dy=e.clientY-r.top-r.height*.255
  const d=Math.hypot(dx,dy,55)
  aimX=dx/d;aimY=dy/d
  if(e.pointerType==='mouse')art.style.translate=(.5-e.clientX/innerWidth)*12+'px '+(.5-e.clientY/innerHeight)*8+'px'
 }
 document.addEventListener('pointermove',look)
 document.addEventListener('pointerdown',look)
 document.documentElement.addEventListener('pointerleave',()=>{aimX=aimY=0})
 resume()
}
if(document.readyState==='complete')start()
else window.addEventListener('load',start,{once:true})

const panels = document.querySelectorAll('dialog')
for (const panel of panels) {
 const id = panel.querySelector('section').id
 const link = document.querySelector('nav a[href="#'+id+'"]')
 link.setAttribute('aria-haspopup','dialog')
 link.addEventListener('click',event=>{
  event.preventDefault()
  panel.showModal()
  panel.scrollTop=0
 })
 panel.addEventListener('click',event=>{
  if(event.target===panel) panel.close()
 })
 if(location.hash==='#'+id) panel.showModal()
}

