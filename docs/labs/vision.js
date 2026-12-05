import { loadTexture } from '../engine.js'

const photo = loadTexture(new URL('../surf-study.webp', import.meta.url))
const gold = '#F6C683'
const sea = '#8EDBCC'
const ivory = '#F4E9D7'
const dark = '#263732'
const slate = '#70867D'
const baseYaw = Math.atan2(5, 10)

// Mean RGB of each 315 × 210 crop of the distributed 1260 × 840 photograph.
// Rows are read top to bottom, columns left to right. Values are in 0–255.
const colors = [
  [109.166,113.138,109.860],[93.055,104.401,104.523],[83.539,98.705,99.946],[81.281,96.721,98.937],
  [171.312,158.679,141.451],[84.044,98.895,83.304],[59.440,92.459,81.516],[61.642,89.610,87.649],
  [119.589,118.667,112.073],[76.569,88.902,77.334],[55.775,79.334,69.560],[56.917,84.532,83.534],
  [138.518,131.112,115.762],[141.866,135.875,124.891],[141.353,137.114,127.758],[138.306,132.836,122.237]
]
const wholeColor = colors[0].map((_,i)=>colors.reduce((sum,rgb)=>sum+rgb[i]/colors.length,0))
const colorHex = rgb => '#' + rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('')
const colorText = rgb => rgb.map(Math.round).join(' · ')
const lerp = (a,b,t) => a.map((x,i)=>x+(b[i]-x)*t)
const add = (a,b,scale=1) => a.map((x,i)=>x+b[i]*scale)
function reveal(state) {
  const t=Math.max(0,Math.min(1,state._reveal??1))
  return t*t*(3-2*t)
}

function mount(scene) {
  // Keep the prints readable as the camera moves. Their thickness, exploded
  // offsets, shadows and the unmounted 3D vector map retain visible parallax.
  const right = scene.right || [Math.cos(baseYaw),0,-Math.sin(baseYaw)]
  const yaw = Math.atan2(-right[2],right[0])
  const tilt = yaw - 0.14 - 0.58*Math.sin(yaw-baseYaw)
  const c = Math.cos(tilt), s = Math.sin(tilt)
  return ([x,y,z]) => [c*x+s*z,y,-s*x+c*z]
}

function rect(x,y,z,w,h) {
  return [[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],[x-w/2,y-h/2,z]]
}

function face(scene, at, bounds, color, options={}) {
  scene.poly(bounds.map(at),color,{edge:false,...options})
}

function rim(scene, at, bounds, color, width=1) {
  scene.line([...bounds,bounds[0]].map(at),color,width)
}

function label(scene, pos, text, color=ivory, options={}) {
  scene.label(pos,text,{size:scene.width<500?11:13,color,weight:600,
    fontFamily:'Inter, system-ui, sans-serif',background:dark,...options})
}

function print(scene,at,x,y,z,w,h,patch=-1,selected=false) {
  const front=rect(x,y,z,w,h), depth= Math.min(0.09,h*0.12)
  const back=rect(x,y,z-depth,w,h)
  const edge=selected?gold:'#C7B99D'
  for (let side=0;side<4;side++) {
    const n=(side+1)%4
    face(scene,at,[back[side],back[n],front[n],front[side]],side%2?'#645E4C':'#9C8F73')
  }
  // The underlying mount is a real color sample while the image loads.
  if (!scene.imageQuad || !photo?.complete || !photo.naturalWidth) {
    face(scene,at,front,colorHex(patch<0?wholeColor:colors[patch]))
  }
  const uv=patch<0?[0,0,1,1]:[(patch%4)/4,Math.floor(patch/4)/4,0.25,0.25]
  const surface=rect(x,y,z+0.008,w,h)
  scene.imageQuad?.(surface.map(at),photo,{srcRect:uv})
  rim(scene,at,rect(x,y,z+0.014,w,h),edge,selected?2.1:0.65)
}

function trace(scene,at,points,color,width=1.3,opts={}) {
  scene.line(points.map(at),color,width,opts)
}

function bead(scene,at,path,phase,color,size=0.06) {
  const p=(phase%1)*(path.length-1)
  const i=Math.min(Math.floor(p),path.length-2)
  scene.sphere(at(lerp(path[i],path[i+1],p-i)),size,color,{glow:2})
}

function channels(scene,at,x,y,z,vector,withNames) {
  const tones=['#ECA28B','#A2CC92','#8CBFD9']
  vector.forEach((v,i)=>{
    const top=y-i*0.30
    const width=1.84, length=width*v/255
    const unfilled=width-length
    face(scene,at,rect(x-width/2+length+unfilled/2,top,z,unfilled,0.14),'#49554C')
    face(scene,at,rect(x-width/2+length/2,top,z,length,0.14),tones[i])
    if (withNames) label(scene,at([x-width/2-0.18,top,z]),'RGB'[i],tones[i],{size:10})
  })
}

function gridPos(index,x,y,w,gap=0) {
  const col=index%4, row=Math.floor(index/4)
  const cw=w/4, ch=cw*2/3
  return [x+(col-1.5)*(cw+gap), y+(1.5-row)*(ch+gap)]
}

function inspectPhoto(scene,state,time,at) {
  const picX=-1.45, centerY=0.07, width=6.25, height=width*2/3
  const picked=Number(state.patch)-1, split=state.stage==='patches'
  const settled=reveal(state), gap=split?0.115*settled:0
  const [sx,sy]=gridPos(picked,picX,centerY,width,gap)
  let lift=0.035
  if(split) {
    lift=0.035+0.365*settled
    colors.forEach((_,i)=>{
      const [x,y]=gridPos(i,picX,centerY,width,gap)
      print(scene,at,x,y,i===picked?lift:0,width/4,height/4,i,i===picked)
    })
  } else {
    print(scene,at,picX,centerY,0,width,height)
    rim(scene,at,rect(sx,sy,lift,width/4,height/4),gold,2.1)
  }
  const sampleX=3.56, sampleY=0.64
  const route=[[sx+width/8,sy,lift+0.04],[1.95,sy,0.10],[2.20,sampleY,0.12]]
  trace(scene,at,route,gold,1.2,{dashed:[3,4],alpha:0.88})
  bead(scene,at,route,time*0.35,gold)
  print(scene,at,sampleX,sampleY,0.22,2.44,2.44*2/3,picked,true)
  channels(scene,at,sampleX,-0.69,0.18,colors[picked],scene.width>500)
  label(scene,at([sampleX,1.83,0.20]),'Patch '+(picked+1),gold)
  label(scene,at([sampleX,-1.73,0.14]),'Mean RGB',ivory)
}

function ribbonPoint(index) {
  // Fold one continuous strip back on itself. The reading order stays 1…16.
  const row=Math.floor(index/8), col=row?15-index:index
  return [(col-3.5)*1.12,row?-0.87:0.90,row?0.34:-0.38]
}

function patchRibbon(scene,state,time,at) {
  const picked=Number(state.patch)-1
  const settled=reveal(state)
  const path=[]
  for (let i=0;i<16;i++) {
    const [x,y,z]=ribbonPoint(i)
    path.push([x,y,z-0.14])
    if(i===7) path.push([x+0.72,y-0.46,z],[x+0.72,y-1.32,z+0.54])
  }
  trace(scene,at,path,'#88846B',2.2)
  colors.forEach((_,i)=>{
    const [ox,oy]=gridPos(i,-1.45,0.07,6.25,0.115)
    const [x,y,z]=lerp([ox,oy,0],ribbonPoint(i),settled)
    const depth=z+(i===picked?0.28:0)+Math.sin(settled*Math.PI)*0.22*(i%4)
    const w=1.5625+(0.96-1.5625)*settled
    print(scene,at,x,y,depth,w,w*2/3,i,i===picked)
    if(settled>0.60)face(scene,at,rect(x,y-0.44,depth,0.84,0.095),colorHex(colors[i]))
    if(i===picked) label(scene,at([x,y+0.60,depth]),'Patch '+(i+1),gold)
  })
  for(const [a,b] of [[1,2],[12,13]]) {
    const [x,y,z]=ribbonPoint(a),[u,v,w]=ribbonPoint(b)
    const arrow=[[x,y-0.71,z],[u,v-0.71,w]]
    trace(scene,at,arrow,sea,1.7,{arrowEnd:true,arrowSize:5})
  }
  // The fold connects 8 to 9, rather than starting another independent row.
  const bend=path.slice(7,11)
  bead(scene,at,bend,time*0.49,sea,0.08)
  label(scene,at([-4.50,1.72,-0.35]),'1 · start',ivory)
  label(scene,at([-4.38,-1.88,0.32]),'16 · end',ivory)
}

function pool(scene,state,time,at) {
  const picked=Number(state.patch)-1
  const settled=reveal(state)
  const hub=[0.55,0.13,0.22]
  colors.forEach((rgb,i)=>{
    const [endX,endY]=gridPos(i,-2.90,0.07,3.38,0.10)
    const center=lerp(ribbonPoint(i),[endX,endY,i===picked?0.27:-0.16],settled)
    const [x,y,z]=center
    const line=[center,[x+0.22,y,z-0.50],[-0.46,y*0.58,-0.34],hub]
    trace(scene,at,line,i===picked?gold:'#80958B',i===picked?2.2:0.7,{alpha:i===picked?1:0.30})
    if(i===picked) bead(scene,at,line,time*0.5,gold,0.085)
    print(scene,at,x,y,z,0.80,0.53,i,i===picked)
    face(scene,at,rect(x,y-0.33,z,0.64,0.07),colorHex(rgb))
  })
  scene.sphere(at(hub),0.33,gold,{glow:4})
  const output=[[0.84,0.13,0.23],[2.24,0.13,0.23]]
  trace(scene,at,output,gold,2.3,{arrowEnd:true,arrowSize:6})
  bead(scene,at,output,time*0.55,gold,0.06)
  const qx=3.30
  face(scene,at,rect(qx,0.08,0.02,2.16,1.99),'#35453D',{edge:'#A69E81'})
  face(scene,at,rect(qx,0.55,0.045,1.81,0.34),colorHex(wholeColor))
  channels(scene,at,qx,0.14,0.28,wholeColor,false)
  label(scene,at([0.55,-0.72,0.18]),'Class token',gold)
  label(scene,at([qx,-1.40,0.02]),'Image summary',ivory)
  label(scene,at([-2.9,-1.76,-0.04]),'16 patches',ivory)
}

const stages=[['photo','Photo'],['patches','Patches'],['sequence','Sequence'],['class','Class token']]
export const vision={
  id:'vision',short:'ViT',title:'How a transformer sees a photo',year:2020,
  paper:'An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale',
  authors:'Alexey Dosovitskiy et al.',arxiv:'2010.11929',sourceUrl:'https://arxiv.org/abs/2010.11929',
  sceneTitle:'From pixels to picture tokens',
  description:'Where do you see a surfer? You probably looked at the whole picture. A vision transformer starts with rectangles of pixels. It turns each rectangle into numbers, remembers its position, then lets patches exchange information.',
  experiment:'Follow the gold outline from the surfer to the board. When the picture unfolds into a strip, look for the same orange board tip in patch 11.',
  formula:'Image → patches + positions → transformer → class token',
  formulaNote:'For this photograph we measure each patch’s average red, green and blue on a scale of 0–255. Our class token takes their equal-weight average. A trained ViT learns how to project all the pixels into many features, uses learned position information and lets attention mix those features. Its final class token can feed a classifier.',
  question:'Could two patches have the same average color even if one shows a person and the other shows water?',
  answer:'Yes. Rearrange every pixel in a patch and the average stays the same. A trained patch projection can give different weights to different pixel positions, so edges, shapes and their arrangement can affect the result.',
  legend:[['Selected patch',gold],['Reading order',sea]],
  controls:[
    {key:'stage',type:'select',label:'Follow the photograph',options:stages,value:'photo'},
    {key:'patch',type:'range',label:'Patch to follow',min:1,max:16,step:1,value:6}
  ],
  guide:[
    {title:'Find the rider',body:'The gold outline sits over the surfer. The print on the right is an enlargement of that exact region. Its three bars measure average red, green and blue in those pixels.',state:{stage:'photo',patch:6}},
    {title:'Cut the image into patches',body:'Sixteen rectangles lift apart. Patch 11 catches the tip of the orange board and some surrounding water. Averaging all those pixels produces a darker color than the board itself.',state:{stage:'patches',patch:11}},
    {title:'Read the picture in order',body:'Read the upper strip left to right, then follow the fold and read the lower strip right to left. Patch 11 carries the same pixels. Its position tells the model where it came from.',state:{stage:'sequence',patch:11}},
    {title:'Build an image summary',body:'Follow one gold path into the class token. All 16 patches contribute here. We average their colors so you can check the result. A trained vision transformer learns which features to combine for its task.',state:{stage:'class',patch:11}}
  ],
  metrics(s) {
    const i=Number(s.patch)-1
    return s.stage==='class'?[['Contributions','16 × 1/16'],['Summary RGB',colorText(wholeColor)]]:
      [['Original position','Row '+(1+Math.floor(i/4))+' · column '+(1+i%4)],['Patch RGB',colorText(colors[i])]]
  },
  insight(s) {
    const i=Number(s.patch)-1
    if(s.stage==='class')return 'Every patch has the same share in this example. The summary is the photograph’s average color, RGB '+colorText(wholeColor)+'.'
    if(s.stage==='sequence')return 'Patch '+(i+1)+' is token '+(i+1)+' on the folded strip. Its place in the original grid is carried along with its features.'
    return 'Patch '+(i+1)+' contains 315 × 210 pixels. Its measured average color is RGB '+colorText(colors[i])+'.'
  },
  draw(scene,s,time) {
    const at=mount(scene)
    if(s.stage==='sequence')patchRibbon(scene,s,time,at)
    else if(s.stage==='class')pool(scene,s,time,at)
    else inspectPhoto(scene,s,time,at)
  }
}

const prompts=[
  {id:'surf',name:'Surfing',text:'A surfer rides a breaking wave.',lines:['A surfer rides','a breaking wave.'],vector:[0.97,0.98,0.87]},
  {id:'paddle',name:'Paddling',text:'A paddler rests on a quiet lake.',lines:['A paddler rests','on a quiet lake.'],vector:[0.96,0.78,0.12]},
  {id:'cycle',name:'Cycling',text:'A cyclist races down a hill.',lines:['A cyclist races','down a hill.'],vector:[0.04,0.05,1.00]}
]
const pictureVector=[0.96,0.89,1.00]
const unit = vector => {
  const length=Math.hypot(...vector)
  return vector.map(n=>n/length)
}
const dot = (a,b) => a.reduce((sum,n,i)=>sum+n*b[i],0)
const imageDirection=unit(pictureVector)
const captions=prompts.map(p=>{
  const direction=unit(p.vector), score=dot(imageDirection,direction)
  return {...p,direction,score,angle:Math.acos(Math.max(-1,Math.min(1,score)))}
})
const captionFor=s=>captions.find(c=>c.id===s.caption) || captions[0]
const degrees = radians=>Math.round(radians*180/Math.PI)+'°'
const features=['Water','Board','Motion']

function featureStripes(scene,at,x,y,raw,color) {
  raw.forEach((v,i)=>{
    const left=x-1.16, cy=y-i*0.26
    const remaining=2.32*(1-v)
    if(remaining>0)face(scene,at,rect(left+2.32*v+remaining/2,cy,0.11,remaining,0.10),'#46584E')
    face(scene,at,rect(left+v*1.16,cy,0.15,v*2.32,0.10),color)
  })
}

function encodePair(scene,caption,time,at) {
  const x=2.58, y=0.80
  print(scene,at,-x,y,0,3.96,2.64)
  const w=3.96, h=2.64
  face(scene,at,rect(x,y,-0.05,w+0.07,h+0.07),'#95826F')
  face(scene,at,rect(x,y,0.04,w,h),'#E7DCC4',{edge:'#BFB096',edgeWidth:1})
  // The folds, thin rules and type distinguish the written input from the print.
  face(scene,at,[[x+w/2-0.30,y+h/2,0.07],[x+w/2,y+h/2,0.07],[x+w/2,y+h/2-0.30,0.07]],'#AB9C82')
  trace(scene,at,[[x-1.47,y+0.74,0.07],[x+1.14,y+0.74,0.07]],'#B4A689',1.0)
  caption.lines.forEach((line,i)=>label(scene,at([x,y,0.08]),line,'#332D26',
    {size:scene.width<500?11:16,weight:550,background:'#E7DCC4',leader:false,
      offsetY:(i-0.5)*(scene.width<500?18:26),avoidOverlap:false}))
  for(const [cx,raw,color,title] of [[-x,pictureVector,gold,'Image encoder'],[x,caption.vector,sea,'Text encoder']]) {
    const path=[[cx,-0.58,0.03],[cx,-1.14,0.05]]
    trace(scene,at,path,color,1.65,{arrowEnd:true,arrowSize:5})
    bead(scene,at,path,time*0.5,color,0.055)
    featureStripes(scene,at,cx,-1.32,raw,color)
    label(scene,at([cx,-2.22,0.10]),title,color)
  }
}

// The image and caption arrows share an orthonormal basis. Orbit changes the
// view of that fixed basis, so perspective never enters the cosine calculation.
function compareDirections(scene,caption,settled,at) {
  print(scene,at,-3.46,0.37,0,2.75,2.75*2/3)
  label(scene,at([-3.44,-1.05,0]),'Surf photograph',gold)
  label(scene,at([-3.44,-1.62,0]),caption.name+' caption',sea)
  const center=at([0.20,-1.40,0.20]), radius=2.85
  const toWorld=(u,length=radius)=>{
    const [water,board,motion]=u
    // Positive water and board point to opposite sides in depth. Motion points up.
    const local=[0.84*water+0.54258639865*board,motion,-0.54258639865*water+0.84*board]
    return add(center,local,length)
  }
  const axis=[[1,0,0],[0,1,0],[0,0,1]]
  for(let i=0;i<3;i++) {
    const end=toWorld(axis[i],radius*1.07)
    scene.line([center,end],'#A8A797',1.15,{alpha:0.73,arrowEnd:true,arrowSize:5})
    label(scene,end,features[i],'#D3D4C5',{size:scene.width<500?9:11,offsetY:i===2?-9:11})
  }
  // Three great-circle arcs trace the octant of a unit sphere.
  for(const [a,b] of [[0,1],[0,2],[1,2]]) {
    const arc=Array.from({length:19},(_,i)=>{
      const p=[0,0,0], t=Math.PI/2*i/18
      p[a]=Math.cos(t); p[b]=Math.sin(t)
      return toWorld(p)
    })
    scene.line(arc,slate,1,{alpha:0.56,dashed:[3,4]})
  }
  // Let the second comparison visibly turn away from the original surf caption.
  const direction=unit(lerp(captions[0].direction,caption.direction,settled))
  const angle=Math.acos(Math.max(-1,Math.min(1,dot(imageDirection,direction))))
  const img=toWorld(imageDirection),cap=toWorld(direction)
  // Spherical interpolation gives the exact angle swept in the plane of both vectors.
  const sinTheta=Math.sin(angle)
  const arc=Array.from({length:21},(_,i)=>{
    const t=i/20
    const dir=imageDirection.map((v,j)=>(v*Math.sin((1-t)*angle)+
      direction[j]*Math.sin(t*angle))/sinTheta)
    return toWorld(dir,radius*0.67)
  })
  for(let i=1;i<arc.length;i++)scene.poly([center,arc[i-1],arc[i]],'#D8A66D',{alpha:0.13,edge:false})
  scene.line(arc,'#F0D6A5',1.6)
  scene.line([center,img],gold,4,{arrowEnd:true,arrowSize:7})
  scene.line([center,cap],sea,2.5,{arrowEnd:true,arrowSize:6})
  scene.sphere(img,0.095,gold,{glow:3})
  scene.sphere(cap,0.068,sea,{glow:2})
  scene.sphere(center,0.085,ivory)
  label(scene,at([2.51,-2.18,0]),'Angle '+degrees(angle),ivory)
}

function ranking(scene,caption,at) {
  print(scene,at,-3.08,0.24,0,3.55,3.55*2/3)
  label(scene,at([-3.08,-1.47,0]),'Same photograph',gold)
  const x0=0.18, width=3.52
  const order=[...captions].sort((a,b)=>b.score-a.score)
  order.forEach((c,i)=>{
    const y=1.20-i*1.25, selected=c===caption, color=selected?sea:'#8A9D91'
    const length=width*c.score
    const rest=width-length
    face(scene,at,rect(x0+length+rest/2,y,-0.06,rest,0.30),'#384A40')
    face(scene,at,rect(x0+length/2,y,0.035,length,0.30),color)
    face(scene,at,[[x0,y+0.15,0.035],[x0+length,y+0.15,0.035],[x0+length,y+0.20,-0.045],[x0,y+0.20,-0.045]],
      selected?'#BEEDDA':'#AEC0B4')
    label(scene,at([x0,y+0.42,0.05]),c.name,selected?sea:ivory,{align:'left'})
    label(scene,at([x0+width+0.46,y,0.04]),c.score.toFixed(3),selected?sea:ivory,{size:scene.width<500?10:12})
  })
  label(scene,at([1.91,-1.98,0]),'Cosine similarity',ivory)
}

export const multimodal={
  id:'multimodal',short:'CLIP',title:'How pictures and words can match',year:2021,
  paper:'Learning Transferable Visual Models From Natural Language Supervision',authors:'Alec Radford et al.',
  arxiv:'2103.00020',sourceUrl:'https://proceedings.mlr.press/v139/radford21a.html',
  sceneTitle:'One picture, three possible captions',
  description:'A photograph and a sentence arrive in different forms. CLIP trains two encoders to turn them into lists of numbers that can be compared. During training, matching image–text pairs are pulled toward similar directions relative to other pairs.',
  experiment:'Predict which caption comes second after surfing. Watch how much the paddling sentence shares with the picture, then compare its score with cycling.',
  formula:'Similarity = (image · caption) ÷ (image length × caption length)',
  formulaNote:'An encoder maps an input to a vector, a list of numbers. We hand-picked three coordinates for water, board and motion so you can see the arithmetic. CLIP learns many coordinates from pairs of images and text. A cosine of 1 means identical direction, 0 means a right angle, and −1 means opposite directions. Similarity is a score, not a probability.',
  question:'What extra part would let a system write a fresh description rather than rank these three captions?',
  answer:'A language decoder can generate a sentence one token at a time using visual information. The CLIP encoders in this lesson score the captions you provide. This type of image encoder can also be a component in a larger system that generates text.',
  legend:[['Image direction',gold],['Caption direction',sea]],
  controls:[
    {key:'view',type:'select',label:'Comparison view',options:[['inputs','Two encoders'],['space','Shared space'],['rank','Rank captions']],value:'inputs'},
    {key:'caption',type:'select',label:'Caption to compare',options:captions.map(c=>[c.id,c.text]),value:'surf'}
  ],
  guide:[
    {title:'Give each input an encoder',body:'One encoder reads the photograph. Another reads the sentence. Our three teaching coordinates measure water, board and motion, in that order from the top. CLIP learns its own coordinates from examples.',state:{view:'inputs',caption:'surf'}},
    {title:'Compare two directions',body:'The gold photo arrow and green surfing arrow point almost the same way. Their small angle gives a cosine close to 1. The lengths were set equal so direction is what you compare.',state:{view:'space',caption:'surf'}},
    {title:'Try a plausible mismatch',body:'A paddler on a quiet lake still has water and a board. The caption has much less motion in this example. Watch the green arrow tilt away from the gold one as the angle widens.',state:{view:'space',caption:'paddle'}},
    {title:'Rank the captions',body:'Surfing is the closest of these three captions. Paddling keeps a partial match and cycling ranks last. These scores compare existing captions. A system that writes a new sentence also needs a text generator.',state:{view:'rank',caption:'surf'}}
  ],
  metrics(s) {
    const c=captionFor(s)
    return [['Direction gap',degrees(c.angle)],['Cosine similarity',c.score.toFixed(3)]]
  },
  insight(s) {
    const c=captionFor(s)
    if(s.view==='inputs')return 'The image and caption each get three illustrative numbers. The bars show water, board and motion from top to bottom.'
    if(s.view==='rank')return 'The '+c.name.toLowerCase()+' caption scores '+c.score.toFixed(3)+' against the surf photo. The three bars show the scores in descending order.'
    return 'The angle for the '+c.name.toLowerCase()+' caption is '+degrees(c.angle)+'. The cosine of that angle is '+c.score.toFixed(3)+'.'
  },
  draw(scene,s,time) {
    const at=mount(scene), c=captionFor(s)
    if(s.view==='space')compareDirections(scene,c,reveal(s),at)
    else if(s.view==='rank')ranking(scene,c,at)
    else encodePair(scene,c,time,at)
  }
}
