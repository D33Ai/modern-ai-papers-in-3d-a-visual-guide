import { loadTexture } from '../engine.js'

const surf = loadTexture(new URL('../surf-study.webp', import.meta.url))
const cream = '#EADDC0'
const paperInk = '#282B2D'
const purple = '#AA9BEB'
const mint = '#75DBBB'
const gold = '#FFC083'
const rust = '#EB9A82'
const white = '#F5F1E8'
const mix = (a,b,t) => a.map((v,i) => v + (b[i]-v)*t)
const clamp01 = n => Math.min(1,Math.max(0,n))

// Local x, y and surface depth on a freestanding print. All four sides
// remain attached to the same piece of paper when the viewer orbits.
function printFrame(center, yaw=.27, roll=0, tilt=.10) {
  const right=[Math.cos(yaw),0,-Math.sin(yaw)]
  const up=[-Math.sin(yaw)*Math.sin(tilt),Math.cos(tilt),-Math.cos(yaw)*Math.sin(tilt)]
  const front=[Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)]
  return (x,y,depth=0) => {
    const u=x*Math.cos(roll)-y*Math.sin(roll), v=x*Math.sin(roll)+y*Math.cos(roll)
    return center.map((n,i) => n + right[i]*u + up[i]*v + front[i]*depth)
  }
}
function rect(f,x,y,w,h,z=0) {
  return [f(x-w/2,y+h/2,z),f(x+w/2,y+h/2,z),f(x+w/2,y-h/2,z),f(x-w/2,y-h/2,z)]
}
function sheet(scene,f,w,h,base=cream) {
  const front=rect(f,0,0,w,h), back=rect(f,0,0,w,h,-.075)
  scene.poly(back,'#9C8D76',{edge:'#817764'})
  scene.poly([front[1],back[1],back[2],front[2]],'#AD9E83',{edge:'#9F927C'})
  scene.poly([front[2],back[2],back[3],front[3]],'#B8A88A',{edge:'#AB9C82'})
  scene.poly(front,base,{edge:'#D1C4AB'})
}
const short = scene => scene.width < 510
function type(scene,p,text,color,options={}) {
  scene.label(p,text,{color,size:short(scene)?11:15,weight:620,background:true,...options})
}
function paperType(scene,p,text,size=12,options={}) {
  scene.label(p,text,{color:paperInk,background:cream,size:short(scene)?Math.min(size,11):size,weight:630,...options})
}
// Each inked face is a single immutable texture. Its type follows the page when
// the camera turns, and repeated frames reuse the same projected print.
const printedCards=new Map()
function logFace(day,wind,word,compact) {
  const key=day+'/'+word+'/'+compact
  if(printedCards.has(key))return printedCards.get(key)
  if(typeof document==='undefined')return null
  const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(600,495):document.createElement('canvas')
  canvas.width=600;canvas.height=495
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#F3E9D4';ctx.fillRect(0,0,600,495)
  ctx.fillStyle='#C8D5C9';ctx.fillRect(0,0,600,108)
  for(let i=0;i<280;i++){
    ctx.fillStyle=i%3?'#E8DCC6':'#DFD1B7'
    const x=(i*187)%599, y=112+(i*101)%382
    ctx.fillRect(x,y,1.5+(i%2),1.2)
  }
  ctx.fillStyle='#29473F';ctx.font=compact?'600 52px Georgia, serif':'600 38px Georgia, serif'
  ctx.fillText(day,41,71)
  if(!compact){ctx.textAlign='right';ctx.font='600 24px ui-monospace, monospace';ctx.fillText('SURF LOG',560,69)}
  ctx.textAlign='left';ctx.fillStyle='#7C8177';ctx.fillRect(40,129,520,2)
  ctx.fillStyle='#364941';ctx.font=compact?'500 61px Arial, sans-serif':'500 44px Arial, sans-serif';ctx.fillText(wind+' wind.',40,203)
  ctx.fillStyle='#283E37';ctx.font=compact?'italic 65px Georgia, serif':'italic 55px Georgia, serif';ctx.fillText('The water felt',40,300)
  if(word){
    ctx.fillStyle='#2E6655';ctx.fillText(word+'.',40,396)
    ctx.fillStyle='#769B82';ctx.fillRect(40,408,223,2)
  }else{
    ctx.fillStyle='#3B4846';ctx.fillRect(41,340,256,70)
    ctx.fillStyle='#56635E'
    for(let i=0;i<6;i++)ctx.fillRect(54+i*10,352,2,45)
    ctx.fillStyle='#F4E9D2';ctx.textAlign='center';ctx.font='600 43px ui-monospace, monospace';ctx.fillText('?',189,391)
  }
  const image=canvas.transferToImageBitmap?canvas.transferToImageBitmap():canvas
  printedCards.set(key,image)
  return image
}
function printPhoto(scene,f,detail=true) {
  sheet(scene,f,4.55,3.85,'#EFE3C9')
  const aperture=rect(f,0,.34,4.13,2.71,.035)
  if (!surf?.complete || !surf.naturalWidth) {
    scene.poly(aperture,'#426566',{edge:'#5B817D'})
    const silhouette=[f(-2.04,.13,.06),f(-1.50,.31,.06),f(-.72,.73,.06),
      f(-.16,.87,.06),f(.31,.7,.06),f(.02,.4,.06),f(.41,.18,.06),
      f(1.14,.08,.06),f(2.04,-.01,.06),f(2.04,-.99,.06),f(-2.04,-.99,.06)]
    scene.poly(silhouette,'#8EA99D')
  }
  scene.imageQuad(aperture,surf,{doubleSided:false,depthBias:.12})
  const tape=rect(f,.22,1.88,1.28,.24,.08)
  scene.poly(tape,'#DDC387',{opacity:.88,edge:'#CCAC72'})
  if(detail){
    paperType(scene,f(-.99,-1.44,.08),'Surf study',15,{weight:700,background:'#EFE3C9'})
    for (const [i,crop] of [[0,[.23,.27,.40,.40]],[1,[.59,.58,.35,.35]]]) {
      scene.imageQuad(rect(f,.63+i*.93,-1.42,.84,.53,.07),surf,{srcRect:crop,doubleSided:false,depthBias:.4})
    }
  }
}
function station(x,y,z=0) {
  // The exhibition is built along one fixed axis so orbiting reveals depth.
  return [.8944*x+.4472*z,y,-.4472*x+.8944*z]
}
function tray(scene,x,w,accent) {
  const f=printFrame(station(x,-1.78,.18),.46,0,1.18)
  scene.poly(rect(f,0,0,w,1.8,0),'#3F3E43',{edge:'#73716F'})
  scene.line([f(-w/2,-.83,.03),f(w/2,-.83,.03)],accent,2.6)
}

// These four invented log entries have fixed membership in the two sets.
const logs=[
  {day:'Monday',wind:'Light',word:'smooth'},
  {day:'Tuesday',wind:'Gusty',word:'choppy'},
  {day:'Wednesday',wind:'Light',word:'smooth'},
  {day:'Thursday',wind:'Gusty',word:'choppy'}
]
const practice=logs.slice(0,3)
const held=logs[3]
function guess(report) {
  const counts=new Map()
  for (const example of practice) {
    if (example.wind===report.wind) counts.set(example.word,(counts.get(example.word)||0)+1)
  }
  return [...counts.entries()].sort((a,b)=>b[1]-a[1])[0][0]
}
function collected(scene,reveal,amount) {
  const behind=printFrame(station(-2.31,.03,-.23),.2,-.10,.10)
  sheet(scene,behind,4.58,3.82,'#CDBE9F')
  const specimen=printFrame(station(-2.28,.13,.05),.22,.038,.09)
  printPhoto(scene,specimen)
  const f=printFrame(station(2.43,.16,.15),.62,-.037,.13)
  sheet(scene,f,4.06,3.36)
  const open=reveal && amount>.45
  const surface=logFace(logs[0].day,logs[0].wind,open?logs[0].word:'',short(scene))
  if(surface)scene.imageQuad(rect(f,0,0,4.04,3.33,.025),surface,{doubleSided:false,depthBias:.12})
  else {
    paperType(scene,f(0,1.17,.045),'Monday’s log',14)
    paperType(scene,f(0,.48,.045),'Light wind.',15)
    paperType(scene,f(0,-.14,.045),'The water felt',14)
    paperType(scene,f(0,-.93,.06),open?logs[0].word:'?',16)
  }
  if(reveal && amount<.96) {
    const flap=printFrame(f(-.88,-.36+amount*.24,.17+Math.sin(amount*Math.PI)*.25),.62,-.037,.13+amount*1.5)
    scene.poly(rect(flap,0,-.26,1.72,.55,.03),'#48534F',{edge:'#70767C'})
  }
}
function splitLogs(scene,check,amount) {
  const prediction=guess(held)
  const spread=check?1:amount
  const incline=.09+1.11*spread
  const print=printFrame(station(-2.28-.25*spread,.13-1.78*spread,.05-.38*spread),.22+.2*spread,.038, incline)
  printPhoto(scene,print,false)
  tray(scene,-2.53,4.62,purple)
  tray(scene,2.57,4.22,gold)
  type(scene,station(-2.53,2.03),'Training logs','#E2D9FF',{size:short(scene)?12:16})
  type(scene,station(2.55,2.03),'Held-out log','#FFDCAD',{size:short(scene)?12:16})
  practice.forEach((entry,i)=>{
    const s=clamp01((spread-i*.065)/(1-i*.065))
    const source=station(1.98,.28-i*.08,-.08-i*.08)
    const destination=station(-2.53+i*.045,1.03-i*.9,.07+i*.05)
    const center=mix(source,destination,s)
    center[1]+=Math.sin(s*Math.PI)*(.45-i*.1)
    const f=printFrame(center,.57-.19*s,-.02+i*.017+.09*Math.sin(Math.PI*s),.12)
    sheet(scene,f,4.24,.79)
    scene.poly(rect(f,-1.99,0,.22,.75,.025),purple,{edge:false})
    if(s>.55 || i===0) paperType(scene,f(.10,0,.06),entry.day.slice(0,3)+'  '+entry.wind+' → '+entry.word,short(scene)?10:13)
  })
  const f=printFrame(station(2.57,.28,.18),.57,.025,.13)
  sheet(scene,f,3.92,2.85)
  paperType(scene,f(0,.98,.06),'Thursday',14)
  paperType(scene,f(0,.35,.06),'Gusty wind',13)
  const reveal=check && amount>.48
  const fill=reveal?'#B4CEB8':'#51535A'
  scene.poly(rect(f,0,-.47,3.30,.64,.04),fill,{edge:false})
  paperType(scene,f(0,-.47,.07),reveal?'Actual · '+held.word:'Answer covered',13,{background:fill,color:reveal?paperInk:white})
  if(check) type(scene,station(2.58,-1.37,.35),'Guess · '+prediction,'#CBF7D7',{size:short(scene)?11:14})
}

const dataStates=['collect','reveal','split','check']
export const data={
  id:'data',short:'Data',title:'Data and labels',year:2009,
  paper:'ImageNet: A Large-Scale Hierarchical Image Database',authors:'Jia Deng et al.',
  sourceUrl:'https://svl.stanford.edu/assets/publications/pdfs/ImageNet_CVPR2009.pdf',
  sceneTitle:'A photo, a surf log and a missing word',
  description:'ImageNet paired pictures with names that people checked. A finished sentence can supply its own answer in a similar way. These four invented surf logs let you cover the last word, make a guess and check it. The print is an illustration.',
  experiment:'Keep Thursday’s last word covered. Look for another gusty day among the three training logs. What word would you predict for Thursday?',
  formula:'example = information available + answer to predict',
  formulaNote:'A label is the answer paired with a training example. For next-word prediction, the original text supplies it. The little rule here picks the most common ending among training logs with the same wind.',
  question:'Why put Thursday’s log aside before looking for a pattern?',
  answer:'An example the model has never studied lets you test whether a pattern works on new data. A single correct guess is only one check. A dependable evaluation uses many independent examples.',
  controls:[{key:'view',label:'Inspect the collection',type:'select',options:dataStates.map((s,i)=>[s,['Collect','Reveal answer','Split logs','Check guess'][i]]),value:'collect'}],
  legend:[['Training logs',purple],['Held-out log',gold]],
  guide:[
    {title:'Read Monday’s log',body:'A surfer wrote “Light wind. The water felt ___.” Covering the final word gives the model a question to answer. The original entry lets us check its guess.',state:{view:'collect'}},
    {title:'Uncover the answer',body:'Monday’s report ends with “smooth.” Covering a word in a finished sentence gives a model something to predict and a known answer to check.',state:{view:'reveal'}},
    {title:'Save a day for later',body:'Three practice logs show their endings. Thursday stays separate. Its wind was gusty. Look at Tuesday and guess the hidden word.',state:{view:'split'}},
    {title:'Compare with Thursday',body:'Tuesday suggests “choppy.” Thursday’s recorded word is also “choppy.” The exercise used only the three practice logs to make its guess.',state:{view:'check'}}
  ],
  metrics(state){return [['Training examples',String(practice.length)],['Thursday’s answer',state.view==='check'?held.word:'Covered']]},
  insight(state){return this.guide[dataStates.indexOf(state.view)].body},
  draw(scene,state){
    const t=clamp01(state._reveal??1)
    const amount=t*t*(3-2*t)
    if(state.view==='split'||state.view==='check')splitLogs(scene,state.view==='check',amount)
    else collected(scene,state.view==='reveal',amount)
  }
}

function cable(scene,a,b,color,t,reverse=false,strength=1,progress=(t*.46+.25)%1) {
  const start=reverse?b:a,end=reverse?a:b
  scene.line([start,end],color,2.1+strength,{alpha:.78,arrowEnd:true,arrowSize:5})
  if(progress<0||progress>1)return
  const head=mix(start,end,progress)
  scene.line([mix(start,end,Math.max(0,progress-.09)),head],white,1.2,{alpha:.85})
  scene.sphere(head,.063+.026*strength,color,{glow:4})
}
function ring(scene,point,r,color,w=1.6) {
  const p=Array.from({length:25},(_,i)=>{
    const t=i*Math.PI/12
    return [point[0]+r*Math.cos(t),point[1],point[2]+r*Math.sin(t)]
  })
  scene.line(p,color,w)
}
function gateScores(state) {
  const wave=2*Number(state.wave), wind=-.5*Number(state.wind), total=wave+wind
  return {wave,wind,total,match:total>=4}
}
const signed=n=>n>0?'+'+n:String(n).replace('-','−')
export const neuron={
  id:'neuron',short:'One neuron',title:'One artificial neuron',year:1958,
  paper:'The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain',
  authors:'Frank Rosenblatt',sourceUrl:'https://doi.org/10.1037/h0042519',
  sceneTitle:'Two measurements, one yes-or-no answer',
  description:'Imagine a surfer who likes bigger waves and lighter wind. Their checklist gives each foot of wave two points and takes half a point away for each mile per hour of wind. One artificial neuron can add both contributions and decide whether the total reaches four.',
  experiment:'Keep the wind at 4 mph. Raise the wave height from 2 to 3 feet. What changes exactly at four points?',
  formula:'score = 2 × wave height − 0.5 × wind speed',
  formulaNote:'The two multipliers are weights. A positive weight adds support and a negative weight subtracts it. This example emits a 1 when the score reaches four and a 0 below four. The checklist represents one invented preference.',
  question:'What happens if the waves stay at 3 feet and the wind doubles from 4 to 8 mph?',
  answer:'The wave contribution stays at six points. Wind now subtracts four, leaving two points. The gate outputs zero.',
  controls:[
    {key:'wave',label:'Wave height',type:'range',min:0,max:4,step:1,value:2,format:n=>n+' ft'},
    {key:'wind',label:'Wind speed',type:'range',min:0,max:8,step:2,value:4,format:n=>n+' mph'}
  ],
  legend:[['Wave contribution',purple],['Wind contribution',rust],['Threshold',gold]],
  guide:[
    {title:'Give each reading a weight',body:'Two feet of waves add four points. Wind at four miles per hour takes two away. The total of two falls short of this surfer’s four-point cutoff.',state:{wave:2,wind:4}},
    {title:'Reach the cutoff',body:'Add one foot of wave height. It contributes two more points, so the total reaches four. The neuron changes its answer from zero to one.',state:{wave:3,wind:4}},
    {title:'Let one input offset another',body:'Keep the waves the same and double the wind. The wind now takes away four points. The total falls back to two and the output returns to zero.',state:{wave:3,wind:8}}
  ],
  metrics(state){const s=gateScores(state);return [['Weighted sum',s.total+' points'],['Output',s.match?'1 · match':'0 · no match']]},
  insight(state){const s=gateScores(state);return 'The waves contribute '+signed(s.wave)+' and the wind contributes '+signed(s.wind)+'. Their total is '+s.total+'. The gate '+(s.match?'opens':'stays closed')+'.'},
  draw(scene,state,time){
    const score=gateScores(state),x=-3.63
    const inputs=[
      [1.13,'Waves · '+state.wave+' ft',signed(score.wave)+' points',purple,score.wave],
      [-1.05,'Wind · '+state.wind+' mph',signed(score.wind)+' points',rust,score.wind]
    ]
    const unit=.235, yScore=-1.63+(score.total+4)*unit, yCut=-1.63+8*unit
    const intake=station(-.62,-.46), p=station(0,yScore)
    for (const [y,label,value,color,contribution] of inputs){
      const p=station(x,y)
      scene.sphere(p,.29+.02*Math.abs(contribution),color,{glow:4})
      ring(scene,p,.48,color)
      if(contribution) cable(scene,station(x+.55,y),intake,color,time,false,Math.abs(contribution)/5)
      else scene.line([station(x+.55,y),intake],color,1,{dashed:true,alpha:.52})
      type(scene,station(x,y+.63),label,white)
      type(scene,station(x,y-.53),value,color,{size:short(scene)?10:12})
    }
    const base=station(0,-1.81)
    scene.box(base,[1.47,.25,1.22],'#343C44',{edge:'#747F81'})
    const low=station(0,-1.63),high=station(0,-1.63+12*unit)
    scene.sphere(intake,.105,'#E0D4B9',{glow:2})
    scene.line([intake,p],'#D7D1BD',2.3)
    scene.line([low,high],'#8B949B',4)
    for(let n=-4;n<=8;n+=2){
      const y=-1.63+(n+4)*unit
      scene.line([station(-.16,y),station(.16,y)],'#9AA6A7',1)
    }
    ring(scene,station(0,yCut),.52,gold,2.5)
    scene.sphere(p,.25,score.match?mint:purple,{glow:5})
    type(scene,station(.95,yCut),'Cutoff 4',gold,{size:short(scene)?10:13})
    type(scene,station(0,1.78),'Score '+score.total,white)
    const out=station(3.58,.08)
    const edge=score.match?mint:'#87899E'
    if(score.match)cable(scene,p,station(3.0,.04),mint,time,false,1)
    else scene.line([p,station(3.0,.04)],edge,1.8,{dashed:[4,4]})
    scene.box(station(3.58,-.57),[1.3,.19,1.04],'#39424A',{edge})
    scene.sphere(out,.48,edge,{glow:score.match?9:0})
    type(scene,station(3.58,.91),score.match?'Match':'No match',score.match?mint:white)
    type(scene,station(3.58,-1.04),'Output '+Number(score.match),edge)
  }
}

const phases=['forward','compare','backward','update']
const rates={small:1/64,medium:1/32,large:1/16}
function correction(state) {
  const input=2, target=8, weight=1, outputWeight=2
  const first=input*weight*outputWeight
  const miss=first-target
  const gradient=miss*outputWeight*input
  const next=weight-rates[state.pace]*gradient
  const updated=state.phase==='update'
  const used=updated?next:weight, result=input*used*outputWeight
  return {input,target,weight,first,miss,gradient,next,used,result,loss:(result-target)**2/2}
}
function ratioBar(scene,x,height,color) {
  const y=-1.47,scale=.30
  scene.box(station(x,y+height*scale/2),[.55,height*scale,.62],color,{edge:color})
  return station(x,y+height*scale)
}
const decimal=n=>Number(n.toFixed(3)).toString()
export const backprop={
  id:'backprop',short:'Backpropagation',title:'Learning from a missed prediction',year:1986,
  paper:'Learning representations by back-propagating errors',authors:'David E. Rumelhart, Geoffrey E. Hinton & Ronald J. Williams',
  sourceUrl:'https://www.nature.com/articles/323533a0',
  sceneTitle:'Trace one miss back to the weight that made it',
  description:'A tiny network tries to predict a surfer’s rating. It multiplies wave height by one adjustable weight, then doubles the result. After a miss, backpropagation traces how much the adjustable weight affected the mistake. A training step uses that number to change the weight.',
  experiment:'Compare the starting guess with the surfer’s rating. Send the error backward, then try the updated weight. A different step size changes how far the guess moves.',
  formula:'new weight = old weight − learning rate × gradient',
  formulaNote:'The loss is half the squared difference between guess and rating. At the starting weight the guess is 4 and the rating is 8. Working backward gives (4 − 8) × 2 × 2 = −16. The two factors come from the fixed output multiplier and the wave input. A learning rate of 1/32 lifts the weight from 1 to 1.5.',
  question:'When the next prediction improves, what changed?',
  answer:'The first weight changed. The two-foot waves, the second multiplier and the surfer’s recorded rating all stayed the same.',
  controls:[
    {key:'phase',label:'Training step',type:'select',options:phases.map((p,i)=>[p,['Predict','Compare','Trace error','Update'][i]]),value:'forward'},
    {key:'pace',label:'Learning rate',type:'select',options:[['small','1/64'],['medium','1/32'],['large','1/16']],value:'medium'}
  ],
  legend:[['Prediction',purple],['Error flowing back',rust],['Surfer’s rating',mint]],
  guide:[
    {title:'Make a first guess',body:'The two-foot waves enter on the left. Multiply by a weight of one and then by two. The model predicts a rating of four.',state:{phase:'forward',pace:'medium'}},
    {title:'Measure the miss',body:'The surfer gave this session eight out of ten. The model guessed four. The gap between the two bars supplies a learning signal.',state:{phase:'compare',pace:'medium'}},
    {title:'Follow the error backward',body:'Follow the orange signal to the adjustable weight. Both multiplications affect the mistake. Tracing them backward tells us that raising this weight will reduce the error.',state:{phase:'backward',pace:'medium'}},
    {title:'Try the adjusted weight',body:'The weight rises from one to one and a half. The same waves now produce a six. One update cut the four-point miss in half.',state:{phase:'update',pace:'medium'}}
  ],
  metrics(state){const c=correction(state);return [['Adjustable weight',decimal(c.used)+'×'],['Predicted rating',c.result+' / 10']]},
  insight(state){const c=correction(state);if(state.phase==='backward')return 'The gradient is −16. Subtracting a negative gradient raises the first weight. The chosen learning rate sets the size of that change.';if(state.phase==='update')return 'The new weight is '+decimal(c.used)+'. The rating rises from 4 to '+c.result+' and the loss falls from 8 to '+decimal(c.loss)+'.';return this.guide[phases.indexOf(state.phase)].body},
  draw(scene,state,time){
    const c=correction(state), reverse=state.phase==='backward', compare=state.phase!=='forward', updated=state.phase==='update'
    const ink=reverse?rust:purple, xs=[-4.09,-1.72,.63],y=-.08
    const p=xs.map(x=>station(x,y))
    const step=clamp01(state._reveal??1)
    const visibleWeight=c.weight+(c.used-c.weight)*step*step*(3-2*step)
    const visibleRating=c.input*visibleWeight*2
    const pulse=((time*.34+.09)%1)*(reverse?2:3)
    for(let i=0;i<2;i++){
      const a=station(xs[i]+.46,y),b=station(xs[i+1]-.44,y)
      if(reverse && i===0)scene.line([a,b],purple,1.6,{alpha:.48})
      else cable(scene,a,b,ink,time,reverse,.8,pulse-i)
    }
    scene.sphere(p[0],.34,purple,{glow:3})
    type(scene,station(xs[0],.64),'Waves',white)
    type(scene,station(xs[0],-.72),'2 ft',purple)
    scene.box(p[1],[.72,.51,.68],updated?mint:'#A48CB7',{edge:updated?mint:purple})
    ring(scene,p[1],.53,updated?mint:ink,2)
    type(scene,station(xs[1],.81),'Weight',white)
    type(scene,station(xs[1],-.79),'× '+Number(visibleWeight.toFixed(2)),updated?mint:purple)
    scene.sphere(p[2],.30,'#9F9AAF',{glow:2})
    type(scene,station(xs[2],.64),'Double',white)
    type(scene,station(xs[2],-.73),'× 2','#CECAD9')
    const barX=3.04, targetX=4.37
    cable(scene,station(xs[2]+.46,y),station(barX-.29,-1.47+visibleRating*.30),ink,time,reverse,.8,reverse?pulse:pulse-2)
    scene.box(station(3.68,-1.61),[2.10,.23,1.00],'#353C45',{edge:'#718080'})
    const top=ratioBar(scene,barX,visibleRating,updated?mint:purple)
    type(scene,top,String(Number(visibleRating.toFixed(1))),white,{offsetY:-12})
    type(scene,station(barX,-1.99),'Guess',purple,{size:short(scene)?10:13})
    if(compare){
      const goal=ratioBar(scene,targetX,c.target,mint)
      type(scene,goal,String(c.target),'#BDF6D8',{offsetY:-12})
      type(scene,station(targetX,-1.99),'Actual',mint,{size:short(scene)?10:13})
      if(visibleRating<c.target){
        const above=station(barX,-1.47+c.target*.30)
        scene.line([goal,above,top],rust,1.65,{dashed:[3,4]})
      }
    }
    if(reverse)type(scene,station(-1.71,-1.63),'Gradient −16',rust,{size:short(scene)?10:13})
  }
}
