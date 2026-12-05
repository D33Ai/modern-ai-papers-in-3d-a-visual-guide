import { loadTexture } from './engine.js';

export const families = [
  { code:'LLM', name:'Large language model', role:'Work with text', dimension:'Scale of a language model',
    intro:'Give a language model a written surf report and ask for a caption. It reads the report as tokens and generates an answer one token at a time.',
    model:'Generate a caption from the written report.', control:'Change the written report', options:['Orange board','Mint board'] },
  { code:'SLM', name:'Small language model', role:'Work with text, compactly', dimension:'Scale of a language model',
    intro:'Give a compact language model the same caption task. Its smaller set of learned numbers can make it easier to run on a device with limited memory.',
    model:'Use a smaller language model for the same caption task.', control:'Change the written report', options:['Orange board','Mint board'] },
  { code:'LVM', name:'Large vision model', role:'Find a region in an image', dimension:'Vision at scale',
    intro:'Here LVM means a large model built for vision. One example is a segmenter. Give it an image and a point on an object, and it can mark the pixels belonging to that object.',
    model:'Group pixels around the selected point into an object.', control:'Move the point prompt', options:['Point at board','Point at rider'] },
  { code:'VLM', name:'Vision-language model', role:'Answer about an image', dimension:'Image and language',
    intro:'A vision-language model connects visual features to words. Give it the image and ask what color the board is. Changing the board changes the evidence for the answer.',
    model:'Connect the question to the pictured board.', control:'Change the board in the image', options:['Orange board','Mint board'] },
  { code:'World', name:'World model', role:'Predict what happens next', dimension:'Prediction over time',
    intro:'A world model learns how a scene changes. An action-conditioned world model can start from the same observation and predict different futures for different actions.',
    model:'Predict a possible future position given the action.', control:'Choose the rider’s action', options:['Hold the line','Turn up the wave'] }
]
const sources = [
  ['GPT-3','https://arxiv.org/abs/2005.14165'],['Phi-3','https://arxiv.org/abs/2404.14219'],
  ['Segment Anything','https://arxiv.org/abs/2304.02643'],['LLaVA','https://arxiv.org/abs/2304.08485'],
  ['World Models','https://arxiv.org/abs/1803.10122']
]
export function example(f,option) {
  const color = option===0?'orange':'mint'
  const board = option===0?'an orange board':'a mint board'
  if(f.code==='LLM'||f.code==='SLM') return {
    input:'Written note · “One rider on '+board+'. Clean wave.”',
    output:'“A surfer rides a clean wave on '+board+'.”',
    brief:'“Surfer on '+board+'.”',
    caption:'The model receives the written note. The picture shows the scene that the note describes.'}
  if(f.code==='LVM')return {input:'Image and a point on the '+(option?'rider':'board')+'.',
    output:'A pixel mask highlighting the '+(option?'rider’s silhouette':'surfboard')+'.',
    brief:option?'Rider’s outline highlighted.':'Surfboard highlighted.',
    caption:'The small cross marks the prompt. Mint highlights the selected object.'}
  if(f.code==='VLM')return {input:'Image and the question “What color is the board?”',
    output:'“The board is '+color+'.”', caption:'The question stays fixed. Switch the board color to change the visual evidence.'}
  return {input:'Current scene and the action “'+(option?'turn up the wave':'hold the line')+'.”',
    output:option?'A possible next position higher on the wave.':'A possible next position farther along the wave.',
    brief:option?'Rider could move higher.':'Rider could move farther along.',
    caption:'The solid rider is the current observation. The dotted line and outline mark one possible future.'}
}

const stops = [
  {
    title:'Turn a note into a caption',
    body:'The large language model reads “Surfer. Orange board.” from the photographer’s note. It writes a caption one piece at a time. Every detail it gets about this scene comes from the note.',
    input:'Field note', output:'Written caption'
  },
  {
    title:'Write the same caption on a smaller model',
    body:'A small language model can turn that same note into a caption. The shorter stack stands for fewer learned numbers. A smaller model can need less memory, which matters on a phone.',
    input:'Same field note', output:'Written caption'
  },
  {
    title:'Find the board in the photo',
    body:'Point at the surfboard. A large vision model built for segmentation marks the pixels belonging to the board. The mint shape on the right is that selection, enlarged so you can see its edges.',
    input:'Photo + point', output:'Board outline'
  },
  {
    title:'Ask about what you see',
    body:'A vision-language model gets both the photo and the question “What color is the board?” It can answer “Orange” because it can see the board.',
    input:'Photo + question', output:'“Orange.”'
  },
  {
    title:'Picture the rider’s next move',
    body:'Give an action-conditioned world model the current scene and a possible action, such as turning up the wave. The hollow dot shows one possible next position. A different action could lead somewhere else.',
    input:'Scene + action', output:'Possible next position'
  }
]

const palette = {
  photo:'#59a8b0', note:'#dda16d', text:'#ffc597', mask:'#82e0bf',
  layer:'#9189be', layerEdge:'#c5bddf', base:'#384054', frame:'#65778a', dark:'#263041'
}
const photoURL = new URL('./surf-study.webp', import.meta.url).href
const noteX = -3.55
const resultX = 3.42
const faceZ = .31

function selectedIndex(state) {
  const i = Number(state?.familyIndex)
  return Number.isInteger(i) && i >= 0 && i < stops.length ? i : 0
}

function words(scene, x, y, text, options={}) {
  scene.label([x, y, options.z ?? faceZ], text, {
    color:options.color || '#fff0d9', weight:options.weight || 600,
    size:options.size || (scene.width<520?12:15), leader:false,
    fontFamily:'Inter, system-ui, sans-serif', ...options
  })
}

// Each print stands upright on a narrow foot. The textured sheet and all marks
// share the same plane, so the pointer tracks the board when the camera orbits.
function plate(scene,x,w,h,face,edge) {
  scene.box([x,.12,0],[w,h,.18],face,{edge})
  scene.box([x,.12-h/2-.11,0],[w*.87,.2,.69],palette.base,{edge:'#75818a'})
}

function corners(x,w,h,z=.105) {
  const y=.12
  return [[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],[x-w/2,y-h/2,z]]
}

const printWidth = 3.18, printHeight = printWidth * 2 / 3
function markOnPhoto(u,v,z=.122) {
  return [noteX+(u-.5)*printWidth, .12+(.5-v)*printHeight, z]
}

function photo(scene,point) {
  plate(scene,noteX,printWidth+.16,printHeight+.15,'#c2b69e','#ead5ab')
  scene.imageQuad(corners(noteX,printWidth,printHeight),loadTexture(photoURL))
  if(point) {
    // The board is at (335, 236) on a 630 × 420 reference print.
    const u=335/630, v=236/420
    const ring=Array.from({length:29},(_,i)=>
      markOnPhoto(u+.052*Math.cos(i*Math.PI/14),v+.078*Math.sin(i*Math.PI/14),.145))
    scene.line(ring,'#fff9d4',1.9)
    scene.sphere(markOnPhoto(u,v,.16),.047,'#ffc081')
  }
}

function paperCard(scene,x,lines,color) {
  plate(scene,x,3.05,1.94,'#344050',color)
  // A fold and a short rule give the text a visible page to sit on.
  scene.poly([[x+.93,1.07,.115],[x+1.51,.51,.115],[x+1.51,1.07,.115]],color,{edge:false})
  scene.line([[x-1.19,-.47,.13],[x-.37,-.47,.13]],color,1.65)
  const top=lines.length>1 ? .49 : .18
  lines.forEach((text,i)=>words(scene,x,top-.72*i,text,{color:'#fff4df',z:.14,avoidOverlap:false}))
}

function modelStack(scene,index) {
  const layers=[6,2,4,4,4][index]
  const color=index===2?palette.photo:index===4?'#bd8e69':palette.layer
  const edge=index===2?'#b9e1dd':index===4?'#f8ce9b':palette.layerEdge
  for(let i=0;i<layers;i++){
    const y=-.68+i*.22
    scene.box([0,y,0],[1.47,.15,1.28],index===3 && i%2 ? palette.photo:color, {edge})
  }
  scene.box([0,-.89,0],[1.75,.2,1.52],palette.base,{edge:'#7d8292'})
  words(scene,0,-1.38,families[index].code,{color:'#ede9f8',weight:700,background:'#303443'})
}

// Boundary points measured on the photographed board, magnified on the mask print.
const boardEdge = [
  [243,221],[253,222],[265,225],[285,226],[313,229],[350,234],
  [402,239],[415,240],[409,244],[395,246],[372,247],[338,245],
  [311,241],[281,236],[258,231],[247,226]
]

function plotFrame(scene,edge) {
  // An open display frame keeps the map and mask visible from either side.
  const frame=corners(resultX,3.02,1.92,.06)
  scene.line([...frame,frame[0]],edge,1.3,{alpha:.84})
  scene.box([resultX,-.95,0],[2.68,.2,.69],palette.base,{edge:'#75818a'})
}

function mask(scene) {
  plotFrame(scene,palette.mask)
  const shape=boardEdge.map(([px,py])=>[resultX+(px-329)/65,.15-(py-234)/65,.13])
  scene.poly(shape,'#7adbb6',{edge:'#d4ffde'})
}

function future(scene,t) {
  plotFrame(scene,palette.photo)
  for(let row=0;row<4;row++) {
    const points=Array.from({length:16},(_,i)=>{
      const s=i/15
      return [resultX-1.37+s*2.74,-.59+.31*row+.16*Math.sin(s*4+.45*row),.13]
    })
    scene.line(points,'#6fa5a7',.85,{alpha:.68})
  }
  const path=Array.from({length:17},(_,i)=>{
    const u=i/16
    return [resultX-1.03+2*u,-.39+.91*u*u,.18]
  })
  scene.line(path,'#f2c899',2,{dashed:[3,4],arrowEnd:true,arrowSize:6})
  scene.sphere(path[0],.09,palette.note)
  const end=path.at(-1)
  const ring=Array.from({length:25},(_,i)=>[end[0]+.14*Math.cos(i*Math.PI/12),end[1]+.14*Math.sin(i*Math.PI/12),.2])
  scene.line(ring,'#c4f5d5',2)
  scene.sphere(path[Math.floor(t*16)],.045,'#fff3ce',{glow:2})
}

function transport(scene,x0,x1,t) {
  const route=[[x0,-.24,0],[x1,-.24,0]]
  scene.line(route,'#c7b79c',1.6,{arrowEnd:true,arrowSize:6,alpha:.85})
  scene.sphere([x0+(x1-x0)*t,-.24,0],.058,'#ffdfad',{glow:4})
}

function draw(scene,state,time=0) {
  const index=selectedIndex(state), t=((time*.42)%1+1)%1
  if(index<2){
    paperCard(scene,noteX,['Surfer.','Orange board.'],palette.note)
    paperCard(scene,resultX,['A surfer rides','an orange board.'],palette.text)
  } else {
    photo(scene,index===2)
    if(index===2) mask(scene)
    if(index===3) paperCard(scene,resultX,['Orange.'],palette.text)
    if(index===4) future(scene,t)
  }
  const small=scene.width<520, size=small?11:14
  const labels=[
    ['Field note','Written caption'],['Same field note','Written caption'],
    ['Photo + point','Board mask'],['Photo + question','Answer'],['Scene + action','Possible future']
  ]
  words(scene,noteX,1.66,labels[index][0],{size,color:'#ffdfbd',weight:650})
  words(scene,resultX,1.66,labels[index][1],{size,color:'#c9f7dd',weight:650})
  if(index===3)words(scene,noteX,-1.53,'“What color?”',{size,background:'#283541'})
  if(index===4)words(scene,noteX,-1.53,'Turn up the wave',{size,background:'#283541'})
  transport(scene,noteX+1.72,-.92,t)
  transport(scene,.99,resultX-1.61,(t+.5)%1)
  modelStack(scene,index)
}

export const familiesLab = {
  id:'families', short:'Model families', title:'Five models, one surf session',
  sceneTitle:'Five models, one surf session', year:2021,
  paper:'On the Opportunities and Risks of Foundation Models',
  authors:'Rishi Bommasani and colleagues',
  sourceUrl:'https://arxiv.org/abs/2108.07258',
  description:'One surf session can become a caption, a selection of pixels or a prediction about the next moment. Follow what each model receives and what it gives back.',
  guide:stops.map((stop,i)=>({title:stop.title,body:stop.body,state:{familyIndex:i}})),
  controls:[],
  draw
}

export function mountFamilies(element) {
  const rows=families.map((f,i)=>`<tr data-family-index="${i}">
    <th scope="row"><span class="family-code">${f.code}</span><span class="family-name">${f.name}</span></th>
    <td>${stops[i].input}</td><td>${stops[i].output}</td>
  </tr>`).join('')
  const links=sources.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`).join('')
  element.classList.add('family-sheet')
  element.innerHTML=`<table class="family-table">
    <caption>Model families at a glance</caption>
    <colgroup><col class="family-column"><col><col></colgroup>
    <thead><tr><th scope="col">Family</th><th scope="col">Receives</th><th scope="col">Returns</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="family-notes"><strong>These labels can overlap.</strong> Large and small describe size. There’s no universal cutoff. Vision and language describe what a model works with. World models predict how a scene changes.</p>
  <p class="family-notes">A <strong>foundation model</strong> learns from broad data before people adapt it to many tasks. Language and vision models can both qualify.</p>
  <details class="family-sources"><summary>Original research</summary><div>${links}</div></details>`
  updateFamily(element,{familyIndex:0})
}

export function updateFamily(element,state) {
  const index=selectedIndex(state)
  for (const row of element.querySelectorAll('[data-family-index]')) {
    if(Number(row.dataset.familyIndex)===index)row.setAttribute('aria-current','step')
    else row.removeAttribute('aria-current')
  }
}
