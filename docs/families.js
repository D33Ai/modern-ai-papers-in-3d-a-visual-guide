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
const questions = [
  ['Could a small model also be a vision-language model?','Yes. “Small” describes scale. A model that connects images and language can also have a small number of parameters.'],
  ['What changes when you move the point from the board to the rider?','The requested object changes. A segmenter can return a different pixel mask for the same image.'],
  ['Which example lets you compare the effects of two possible actions?','The world model. It takes the starting observation plus a candidate action and predicts a possible next state for each choice.']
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

function drawSurf(canvas,f,option) {
  const width=canvas.clientWidth, height=canvas.clientHeight
  if(!width||!height)return
  const dpr=Math.min(window.devicePixelRatio||1,2)
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
  const c=canvas.getContext('2d')
  if(!c)return
  c.setTransform(canvas.width/640,0,0,canvas.height/290,0,0)
  const gradient=c.createLinearGradient(0,0,0,235)
  gradient.addColorStop(0,'#27263c');gradient.addColorStop(.65,'#68718a');gradient.addColorStop(1,'#78969d')
  c.fillStyle=gradient;c.fillRect(0,0,640,290)
  const disk=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()}
  disk(510,58,21,'#edc9ae')
  c.beginPath();c.moveTo(0,99);c.bezierCurveTo(51,90,60,84,97,90);c.bezierCurveTo(138,99,166,97,211,112);c.lineTo(0,114);c.fillStyle='#656b83';c.fill()
  c.fillStyle='#647c8d';c.fillRect(0,110,640,180)
  for(let i=0;i<8;i++){
    c.beginPath();c.moveTo(0,112+i*3);c.bezierCurveTo(240,110+i*3,360,115+i*3,640,112+i*3)
    c.strokeStyle=i%2?'#87a0a8':'#526d81';c.lineWidth=.9;c.stroke()
  }
  // A consistent wave face provides a spatial reference across all five tasks.
  function ridge(y) {
    c.moveTo(-15,180+y);c.bezierCurveTo(59,178+y,93,128+y,148,102+y)
    c.bezierCurveTo(190,81+y,233,95+y,264,122+y)
    c.bezierCurveTo(220,105+y,205,130+y,230,152+y)
    c.bezierCurveTo(309,229+y,478,176+y,655,169+y)
  }
  const water=c.createLinearGradient(0,90,0,285)
  water.addColorStop(0,'#89c0b7');water.addColorStop(.48,'#487b83');water.addColorStop(1,'#273b55')
  c.beginPath();ridge(0);c.lineTo(655,295);c.lineTo(-15,295);c.closePath();c.fillStyle=water;c.fill()
  for(let j=0;j<14;j++){
    c.save();c.translate(0,18*j);c.scale(1,1-.04*j);c.beginPath();ridge(0)
    c.strokeStyle=j===0?'#cde7dc':'rgba(173,218,208,'+(.40-.019*j)+')';c.lineWidth=j===0?2:1;c.stroke();c.restore()
  }
  const isVision=f.code==='LVM', world=f.code==='World'
  const boardColor=isVision&&option===0?'#9bfbe2':(!world&&!isVision&&option?'#9ae3cf':'#ffa477')
  function rider(x,y,ghost=false) {
    c.save();c.translate(x,y);c.globalAlpha=ghost?.5:1
    const body=ghost?'#c9ffe9':isVision&&option===1?'#85f1d5':'#24263c'
    c.fillStyle=ghost?'#a4e7d4':boardColor;c.strokeStyle=ghost?'#caffea':isVision&&option===0?'#dafff0':'#4c3e4a'
    c.lineWidth=2;c.beginPath();c.moveTo(-43,2);c.quadraticCurveTo(-5,10,41,-6);c.quadraticCurveTo(49,-9,49,-13);c.quadraticCurveTo(20,-7,-43,2);c.closePath();c.fill();c.stroke()
    c.lineCap='round';c.lineJoin='round'
    function limb(points,w){c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.lineWidth=w;c.strokeStyle=body;c.stroke()}
    limb([[-2,-30],[-13,-17],[-23,0]],7);limb([[-2,-30],[14,-22],[18,-4]],7)
    limb([[-2,-30],[4,-49]],10);limb([[3,-45],[15,-38],[27,-43]],5);limb([[3,-45],[-12,-41],[-27,-47]],5)
    disk(6,-59,7,body);c.restore()
  }
  const x=310,y=193
  if(world){
    const endY=option?143:189
    c.save();c.strokeStyle='#baf7dc';c.lineWidth=2.5;c.setLineDash([4,6]);c.beginPath();c.moveTo(x+29,y+9);c.quadraticCurveTo(400,197,473,endY+7);c.stroke();c.restore()
    rider(487,endY,true)
  }
  rider(x,y)
  if(isVision){
    const px=x+(option?2:26),py=y+(option?-40:-7)
    c.strokeStyle='#ffdbac';c.lineWidth=2;c.beginPath();c.arc(px,py,8,0,2*Math.PI);c.stroke()
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){c.beginPath();c.moveTo(px+dx*4,py+dy*4);c.lineTo(px+dx*13,py+dy*13);c.stroke()}
  }
}

export function mountFamilies(element) {
  element.classList.add('fam')
  element.innerHTML=`
    <header class="fam-heading"><div class="metadata"><span>Slide 13 / 13</span></div><h2>Five ways to model one scene</h2><p>A surfer rides a clean wave. Give different models a written note, an image, or a possible next move and see what each can return.</p></header>
    <div class="fam-selector" role="group" aria-label="Choose a model family"></div>
    <div class="fam-lab">
      <div class="fam-figure">
        <div class="fam-fig-top"><span>Surf session</span><span>Illustrated example</span></div>
        <canvas role="img" aria-label="Surf session illustration"></canvas>
        <p class="fam-figcaption"></p>
        <div class="fam-switch"><span class="fam-ctl-label"></span><div role="group" class="fam-choices"></div><p class="fam-mobile-output" aria-live="polite" aria-atomic="true"><strong>Output</strong><span></span></p></div>
      </div>
      <section class="fam-detail" aria-live="polite" aria-atomic="true">
        <div class="fam-dimension"></div><h3></h3><p class="fam-intro"></p>
        <dl class="fam-flow"><div><dt>Input</dt><dd></dd></div><div><dt>Model</dt><dd></dd></div><div><dt>Example output</dt><dd></dd></div></dl>
      </section>
    </div>
    <div class="fam-bottom">
      <section><h3>These labels can overlap</h3><p>A <strong>foundation model</strong> learns from a broad range of data before people adapt it to many different tasks, so language and vision models can both qualify.</p><p><strong>Large and small</strong> describe relative scale. There is no universal parameter count where an SLM becomes an LLM. A parameter is one number learned during training.</p><p><strong>Vision and language</strong> describe the information a model works with. <strong>World modeling</strong> describes its job of predicting how things change. One system can have all three capabilities.</p></section>
      <section><h3>Check your intuition</h3><div class="fam-quizzes"></div></section>
    </div>
    <details class="fam-sources"><summary>Original research behind the examples</summary><div></div></details>`
  const find=s=>element.querySelector(s)
  const selector=find('.fam-selector'),group=find('.fam-choices'),canvas=find('canvas')
  let selected=0
  const choices=families.map(()=>0)
  const current=()=>families[selected]
  function update() {
    const f=current(), option=choices[selected], data=example(f,option)
    for(let i=0;i<families.length;i++)selector.children[i].setAttribute('aria-pressed',String(i===selected))
    for(let i=0;i<f.options.length;i++){
      group.children[i].textContent=f.options[i]
      group.children[i].setAttribute('aria-pressed',String(i===option))
    }
    find('.fam-figcaption').textContent=data.caption
    find('.fam-mobile-output span').textContent=data.brief||data.output
    find('.fam-ctl-label').textContent=f.control;group.setAttribute('aria-label',f.control)
    find('.fam-dimension').textContent=f.dimension;find('.fam-detail h3').textContent=f.name
    find('.fam-intro').textContent=f.intro
    const rows=element.querySelectorAll('.fam-flow dd')
    ;[data.input,f.model,data.output].forEach((t,i)=>{rows[i].textContent=t})
    canvas.setAttribute('aria-label','Illustrated surf session. '+data.input+' '+data.output)
    drawSurf(canvas,f,option)
  }
  const compactRoles = ['Text','Compact','Vision','Image + text','Future']
  for(const [i,f] of families.entries()){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',f.name)
    const code=document.createElement('strong');code.textContent=f.code
    const role=document.createElement('span');role.textContent=f.role
    const compact=document.createElement('small');compact.textContent=compactRoles[i]
    b.append(code,role,compact);b.onclick=()=>{selected=i;update()};selector.append(b)
  }
  for(let i=0;i<2;i++){
    const b=document.createElement('button');b.type='button';b.onclick=()=>{choices[selected]=i;update()};group.append(b)
  }
  for(const [q,a] of questions){
    const details=document.createElement('details'),summary=document.createElement('summary'),p=document.createElement('p')
    summary.textContent=q;p.textContent=a;details.append(summary,p);find('.fam-quizzes').append(details)
  }
  for(const [name,url] of sources){
    const a=document.createElement('a');a.href=url;a.textContent=name;a.target='_blank';a.rel='noopener noreferrer';find('.fam-sources div').append(a)
  }
  update()
  const observer=new ResizeObserver(()=>drawSurf(canvas,current(),choices[selected]))
  observer.observe(canvas)
  return ()=>observer.disconnect()
}
