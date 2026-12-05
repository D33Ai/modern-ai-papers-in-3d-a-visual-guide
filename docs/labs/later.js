const lilac = '#A99AFF'
const coral = '#FF966C'
const mint = '#72D8CC'
const lavender = '#DDD8FE'
const muted = '#66638A'
const tau = 2 * Math.PI
const percent = x => Math.round(100 * x) + '%'
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f)
const distanceSquared = (a, b) => a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0)

function randomSource(seed) {
  let state = seed >>> 0
  const uniform = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return (state + 0.5) / 4294967296
  }
  return {
    uniform,
    normal: () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(tau * uniform())
  }
}

// The clean distribution gives equal mass to 96 points on a trefoil knot.
const knot = Array.from({length: 96}, (_, i) => {
  const u = tau * i / 96
  const ring = 1.42 + 0.60 * Math.cos(3 * u)
  return [ring * Math.cos(2 * u), ring * Math.sin(2 * u), 0.78 * Math.sin(3 * u)]
})
const steps = 32
const signalAt = t => t === steps ? 0 : Math.cos(t / steps * Math.PI / 2) ** 2
const displayPoint = ([x, y, z]) => [x * 1.3, y * 1.04, z * 1.25]
const cleanPath = [...knot, knot[0]].map(displayPoint)
const diffusionRuns = new Map()

function backwardRun(seed) {
  if (diffusionRuns.has(seed)) return diffusionRuns.get(seed)
  const rng = randomSource(Number(seed))
  const count = 155
  let points = Array.from({length: count}, () => [rng.normal(), rng.normal(), rng.normal()])
  const frames = []
  // Exact discrete-prior reverse kernel: draw x0|xt, then x(t-1)|xt,x0.
  for (let t = steps; t >= 0; t--) {
    let totalDistance = 0
    for (const p of points) {
      let minSquared = Infinity
      for (const q of knot) minSquared = Math.min(minSquared, distanceSquared(p, q))
      totalDistance += Math.sqrt(minSquared)
    }
    frames.push({ points: points.map(displayPoint), distance: totalDistance / count })
    if (t === 0) break
    const aBar = signalAt(t), prev = signalAt(t - 1)
    const a = aBar / prev, beta = 1 - a, noiseVariance = 1 - aBar
    const coefClean = Math.sqrt(prev) * beta / noiseVariance
    const coefNoisy = Math.sqrt(a) * (1 - prev) / noiseVariance
    const sigma = Math.sqrt(beta * (1 - prev) / noiseVariance)
    const centers = knot.map(q => q.map(v => v * Math.sqrt(aBar)))
    points = points.map(p => {
      const logits = centers.map(q => -distanceSquared(p, q) / (2 * noiseVariance))
      const max = Math.max(...logits)
      const weights = logits.map(v => Math.exp(v - max))
      let target = rng.uniform() * weights.reduce((sum, w) => sum + w, 0)
      let i = 0
      while (i < weights.length - 1 && target > weights[i]) target -= weights[i++]
      return p.map((v, j) => coefClean * knot[i][j] + coefNoisy * v + sigma * rng.normal())
    })
  }
  diffusionRuns.set(seed, frames)
  return frames
}

// Keep comparison groups separated on screen while their contents orbit in 3D.
function atSlot(scene, distance, p) {
  const right = scene.right || [0.8944, 0, -0.4472]
  return [p[0] + right[0]*distance, p[1], p[2] + right[2]*distance]
}

function traceCircle(radius, atY, project) {
  return Array.from({length:49}, (_, i) => {
    const angle = tau * i / 48
    return project([radius*Math.cos(angle), atY, radius*Math.sin(angle)])
  })
}

function cloud(scene, points, slot, step, frames, time) {
  const position = p => atSlot(scene, slot, p.map(v => v*0.79))
  const mainColor = slot < 0 ? lilac : rgb(lilac, mint, step/steps)
  // A footprint and short ticks locate each cloud in the same coordinate frame.
  const foot = -2.58
  scene.line(traceCircle(1.82, foot, position), slot < 0 ? muted : mainColor, 1, {alpha:0.46})
  for (let i=0; i<12; i++) {
    const a = tau*i/12
    scene.line([1.75,1.91].map(r => position([r*Math.cos(a),foot,r*Math.sin(a)])), mainColor, 1, {alpha:0.50})
  }
  // A faint reference during the final few steps makes the shrinking gap visible.
  // At the final step the solid line connects actual support locations.
  if (step === steps) {
    scene.line(cleanPath.map(position), mint, 2.5, {alpha:0.82,glow:3})
  } else if (step>=24) {
    scene.line(cleanPath.map(position),'#ACDFD9',1.05,{alpha:0.24+(step-24)*0.035,dashed:[3,4]})
  }
  for (let i=0; i<points.length; i++) {
    const tracked = i % 31 === 0
    const p = position(points[i])
    if (tracked && frames && step > 0) {
      const start = Math.max(0,step-4)
      const path = frames.slice(start,step+1).map(frame => position(frame.points[i]))
      scene.line(path,coral,1.5,{alpha:0.85})
    }
    // Preview one actual move of the seeded sampler. The current position
    // remains fixed until the learner advances the step.
    if (i===0 && frames && step<steps) {
      const next=position(frames[step+1].points[i])
      scene.line([p,next],'#FFCCAA',2.3,{arrowEnd:true,arrowSize:5})
      scene.sphere(mix(p,next,(time*0.60)%1),0.039,'#FFE2BF',{glow:5})
    }
    scene.sphere(p,tracked?0.075:0.048,tracked?coral:mainColor,{edge:false})
  }
}

export const diffusion = {
  id: 'diffusion', short: 'Diffusion', title: 'Denoising diffusion', year: 2020,
  paper: 'Denoising Diffusion Probabilistic Models', authors: 'Jonathan Ho, Ajay Jain & Pieter Abbeel', arxiv: '2006.11239',
  description: 'A diffusion model learns to spot noise in a partly scrambled example. To generate something, it starts with random noise and makes many small corrections. Here, the thing it makes is a knot.',
  experiment: 'Run denoising and watch the right cloud. Then pick a new seed and watch how a different cloud can form the same shape.',
  formula: 'xₜ = √āₜ x₀ + √(1 − āₜ) ε',
  formulaNote: 'This is the forward recipe. Mix a clean point (x₀) with random noise (ε), using āₜ to set the proportions. Our toy knows the knot’s 96 clean locations, so it can calculate each backward step. An image model learns its backward steps from examples.',
  question: 'Will a new starting cloud make exactly the same set of points?',
  answer: 'Each seed changes the random draws, so individual points can end up in different places. The rules for a plausible clean point stay the same, which is why the knot appears each time.',
  sceneTitle: 'Watch a knot emerge',
  legend: [['Starting cloud',lilac],['Denoised cloud',mint],['Tracked points',coral]],
  sequence: {key:'step',label:'Run denoising',secondsPerStep:0.22},
  controls: [
    {key:'step',label:'Denoising step',type:'range',min:0,max:steps,step:1,value:26,format:n=>n+' / '+steps},
    {key:'seed',label:'Starting noise',type:'select',options:[['19','Seed 19'],['42','Seed 42'],['73','Seed 73']],value:'19'}
  ],
  guide: [
    {title:'Start with static',body:'Both clouds show the same 155 randomly placed points. The left cloud stays here for comparison.',state:{step:0,seed:'19'}},
    {title:'Watch the bends appear',body:'The right cloud has taken 25 steps. The orange trails record the last few moves. Follow the bright bead to see where one point will move when you advance one step.',state:{step:25,seed:'19'}},
    {title:'Find the loop',body:'Every point on the right now sits on the knot. Change the seed at this step to get a different set of samples along the same loop.',state:{step:32,seed:'19'}}
  ],
  metrics(s) {
    return [['Noise strength',Math.sqrt(1-signalAt(steps-Number(s.step))).toFixed(2)],['Mean gap to knot',backwardRun(s.seed)[Number(s.step)].distance.toFixed(2)]]
  },
  insight(s) {
    const step=Number(s.step)
    if (step===0) return 'Both clouds are identical random noise. Run denoising to see how the right one changes.'
    if (step===steps) return 'The right cloud now lies on the knot. A new seed moves individual points while keeping the same overall shape.'
    if (step<15) return 'The left cloud keeps its starting positions while the right cloud takes small, random steps. Individual moves can briefly take a point farther from the knot.'
    if (step>=24) return 'The dashed loop marks the clean knot. Compare it with the right-hand points as the gap shrinks. Orange trails show where five points have been.'
    return 'As more noise is removed, the right cloud gathers into bends. Orange trails trace the last four moves of five points.'
  },
  draw(scene,s,time) {
    const step=Number(s.step), frames=backwardRun(s.seed)
    cloud(scene,frames[0].points,-2.48,0,null,time)
    cloud(scene,frames[step].points,2.48,step,frames,time)
    const compact=scene.width<500
    scene.label(atSlot(scene,-2.48,[0,-2.30,0]),compact?'Start':'Starting noise',{color:lavender,size:compact?12:14,background:true})
    scene.label(atSlot(scene,2.48,[0,-2.30,0]),'Step '+step+' / '+steps,{color:step===steps?mint:lavender,size:compact?12:14,background:true})
  }
}

const matrixSide = 8
const singularValues = [3.4, 2.4, 1.5, 0.85]
const basis = (i, n) => Math.sqrt(2 / matrixSide) * Math.cos(Math.PI * (i + 0.5) * n / matrixSide)
const factorB = (row, component) => basis(row, component + 1) * Math.sqrt(singularValues[component])
const factorA = (component, col) => basis(col, 4 - component) * Math.sqrt(singularValues[component])
const lowRank = (row, col, rank) => {
  let total = 0
  for (let i = 0; i < rank; i++) total += factorB(row, i) * factorA(i, col)
  return total
}
const frozenWeight = (i, j) => 0.54 * Math.sin((i + 1) * 1.35 + (j + 1) * 2.61) + 0.22 * Math.cos(i - j)
const errorAtRank = r => Math.sqrt(singularValues.slice(r).reduce((sum, v) => sum + v*v, 0) / singularValues.reduce((sum, v) => sum + v*v, 0))
const rgb = (a, b, t) => {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16)
  const channel = shift => Math.round(((x>>shift)&255) + t * (((y>>shift)&255)-((x>>shift)&255)))
  return '#' + [16,8,0].map(s => channel(s).toString(16).padStart(2,'0')).join('')
}
// Give flat panels a readable oblique angle while the user orbits their relief.
function panelCoordinates(scene, slot, height) {
  const cameraRight=scene.right || [0.8944,0,-0.4472]
  const yaw=Math.atan2(-cameraRight[2],cameraRight[0])
  const faceYaw=yaw-0.65*Math.sin(yaw)
  const c=Math.cos(faceYaw), d=Math.sin(faceYaw)
  return ([x,y,z])=>atSlot(scene,slot,[c*x+d*z,y+height,-d*x+c*z])
}
function rect(project,x,y,z,w,h) {
  return [[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]].map(project)
}
function signedColor(v,dim=false) {
  if (dim) return rgb('#292B3B','#42445C',Math.min(1,Math.abs(v)))
  return rgb('#454752',v>=0?mint:coral,Math.min(1,0.10+Math.abs(v)*1.2))
}
const probeRow=2, probeCol=2, probeColor='#FFE5A5'
function tileBorder(scene,corners,color,width=1.5) {
  scene.line([...corners,corners[0]],color,width)
}
function patternBoard(scene,slot,height,component,active) {
  const project=panelCoordinates(scene,slot,height), pitch=0.157
  const board=rect(project,0,0,-0.035,pitch*8.9,pitch*8.9)
  scene.poly(board,active?'#303443':'#252637',{edge:active?lilac:'#505067',edgeWidth:active?1.35:0.8})
  for (let row=0;row<8;row++) {
    for (let col=0;col<8;col++) {
      const value=factorB(row,component)*factorA(component,col)
      const tile=rect(project,(col-3.5)*pitch,(3.5-row)*pitch,0,pitch*0.90,pitch*0.90)
      scene.poly(tile,signedColor(value,!active),{edge:false})
    }
  }
  // The two thin strips give the eight row and eight column multipliers.
  for (let i=0;i<8;i++) {
    const x=(i-3.5)*pitch, y=(3.5-i)*pitch
    scene.poly(rect(project,x,0.78,0,pitch*0.9,0.075),signedColor(factorA(component,i),!active))
    scene.poly(rect(project,-0.78,y,0,0.075,pitch*0.9),signedColor(factorB(i,component),!active))
  }
  if (active) {
    const x=(probeCol-3.5)*pitch, y=(3.5-probeRow)*pitch
    // Follow a row factor and a column factor to their product in the card.
    scene.line([[-0.78,y,0.022],[x,y,0.022],[x,0.78,0.022]].map(project),probeColor,1.0,{alpha:0.72})
    tileBorder(scene,rect(project,x,y,0.025,pitch,pitch),probeColor)
  }
}

function reliefBoard(scene,view,rank) {
  const project=panelCoordinates(scene,2.48,0.10), pitch=0.328
  const base=rect(project,0,0,-0.07,pitch*8.35,pitch*8.35)
  scene.poly(base,'#303141',{edge:view==='base'?muted:lilac,edgeWidth:1.5})
  for (let row=0;row<8;row++) {
    for (let col=0;col<8;col++) {
      const w0=frozenWeight(row,col), delta=lowRank(row,col,rank)
      const v=view==='base'?w0:view==='adapted'?w0+delta:delta
      const x=(col-3.5)*pitch, y=(3.5-row)*pitch, size=pitch*0.88
      const relief=0.07+Math.min(1.5,Math.abs(v))*0.35
      const foot=rect(project,x,y,0,size,size), top=rect(project,x,y,relief,size,size)
      const color=signedColor(v)
      for (let side=0;side<4;side++) {
        const next=(side+1)%4
        scene.poly([foot[side],foot[next],top[next],top[side]],rgb('#202131',color,0.50+side*0.075))
      }
      scene.poly(top,color,{edge:rgb(color,'#ECEAFF',0.16),edgeWidth:0.4})
      if (row===probeRow && col===probeCol) tileBorder(scene,top,probeColor,1.9)
    }
  }
}
export const lora = {
  id:'lora',short:'LoRA',title:'Low-rank adaptation',year:2021,
  paper:'LoRA: Low-Rank Adaptation of Large Language Models',authors:'Edward J. Hu et al.',arxiv:'2106.09685',
  description:'Imagine adjusting 64 knobs to teach a model a new task. LoRA keeps the original settings and learns a few reusable patterns for turning groups of knobs together. The number of patterns is called the rank.',
  experiment:'Start with one pattern. Add another and watch the large grid change, then inspect the original weights to see what stayed fixed.',
  formula:'W = W₀ + BA',
  formulaNote:'W₀ holds the original weights. Each lit card uses eight row values and eight column values. Multiplying a row value by a column value gives one tile. The product BA adds those patterns together. Here the desired update was built from exactly four patterns.',
  question:'How can 16 learned numbers change all 64 weights?',
  answer:'Choose eight numbers for the rows and eight for the columns. Each of the 64 tiles gets its own change by multiplying its row number by its column number. Sharing those numbers makes one pattern cheap to store.',
  sceneTitle:'Build a change from reusable patterns',
  legend:[['Increase',mint],['Decrease',coral],['Same tile',probeColor]],
  controls:[
    {key:'rank',label:'Reusable patterns (rank)',type:'range',min:1,max:4,step:1,value:2,format:n=>n+' of 4'},
    {key:'view',label:'Show large grid',type:'select',options:[['update','Update'],['base','Original'],['adapted','With update']],value:'update'}
  ],
  guide:[
    {title:'Use one pattern',body:'Follow the gold row and column lines on the lit card. Their two numbers multiply to give the gold-outlined tile a change of −0.33. Find the same tile on the large grid.',state:{rank:1,view:'update'}},
    {title:'Layer another pattern',body:'The second card raises the marked tile, cancelling part of the first card’s decrease. The combined change is now about −0.11.',state:{rank:2,view:'update'}},
    {title:'Match the target',body:'All four cards now add together and match the desired change exactly. In this small example, that takes as many adjustable numbers as changing every weight separately.',state:{rank:4,view:'update'}}
  ],
  metrics(s) {return [['Adjustable numbers',(2*matrixSide*Number(s.rank))+' / 64'],['Error vs. target',percent(errorAtRank(Number(s.rank)))]]},
  insight(s) {
    const r=Number(s.rank)
    if (s.view==='base') return 'The large grid shows the original 64 weights. Move the rank slider and only the pattern cards change.'
    if (s.view==='adapted') return 'The large grid includes the original weights plus the changes from the lit cards. Switch to Original to compare the two.'
    if (r===4) return 'Together, the four lit patterns reproduce the target change exactly. The error has reached zero.'
    return (r===1?'One lit pattern controls':'The '+r+' lit patterns together control')+' all 64 changes in the large grid. Brighter green raises a weight more, and brighter orange lowers it more.'
  },
  draw(scene,s,time) {
    const rank=Number(s.rank), activeColor=s.view==='base'?muted:lilac
    const cards=[[-3.55,0.98],[-1.48,0.98],[-3.55,-0.91],[-1.48,-0.91]]
    cards.forEach(([slot,height],i)=>{
      patternBoard(scene,slot,height,i,i<rank)
      if (i<rank && s.view!=='base') {
        // Traces meet between the small cards and their sum, behind the faces.
        const start=atSlot(scene,slot,[0,height,-0.13])
        const join=atSlot(scene,0.25,[0,0.05,-0.20])
        const bend=atSlot(scene,slot+0.30,[0,height,-0.87])
        scene.line([start,bend,join],activeColor,1,{alpha:0.40})
      }
    })
    if (s.view!=='base') {
      const a=atSlot(scene,0.24,[0,0.05,-0.20]), b=atSlot(scene,1.06,[0,0.05,-0.02])
      scene.sphere(a,0.09,lilac,{glow:3})
      scene.line([a,b],lilac,1.6,{arrowEnd:true,arrowSize:5})
      scene.sphere(mix(a,b,(time*0.50)%1),0.043,lavender)
    }
    reliefBoard(scene,s.view,rank)
    const small=scene.width<500
    scene.label(atSlot(scene,-2.50,[0,-2.0,0]),rank+(rank===1?' active pattern':' active patterns'),{color:lavender,size:small?12:14,background:true})
    const caption=s.view==='base'?'Original weights':s.view==='adapted'?'Adjusted weights':'Combined change'
    scene.label(atSlot(scene,2.48,[0,-2.0,0]),caption,{color:lavender,size:small?12:14,background:true})
    const base=frozenWeight(probeRow,probeCol), update=lowRank(probeRow,probeCol,rank)
    const tile=s.view==='base'?base:s.view==='adapted'?base+update:update
    scene.label(atSlot(scene,2.48,[0,2.04,0]),'Tile '+(tile>=0?'+':'')+tile.toFixed(2),{color:probeColor,size:small?11:13,background:true})
  }
}

function policy(s) {
  const beta = Number(s.beta), sign = s.preference === 'words' ? 1 : -1
  const p = 1 / (1 + Math.exp(-sign / beta)), q = 1 - p
  return {p, q, kl:p * Math.log(2*p) + q * Math.log(2*q)}
}

function answerRack(scene, slot, blocks, color, chosen, label) {
  const point = p => atSlot(scene,slot,p)
  const bottom=-1.53, layer=0.30, half=bottom+5*layer
  const loop = (y,w,d) => [[-w,y,-d],[w,y,-d],[w,y,d],[-w,y,d],[-w,y,-d]].map(point)
  scene.box(point([0,bottom-0.11,0]),[2.22,0.16,1.47],chosen?'#605975':'#414352')
  scene.line(loop(bottom-0.02,1.06,0.69),chosen?color:muted,chosen?2:1,{alpha:0.85})
  // Ten levels of ten blocks. Rounding each probability gives one 100-answer model.
  for (let i=0;i<blocks;i++) {
    const level=Math.floor(i/10), position=i%10
    const row=Math.floor(position/5), col=position%5
    const location=point([(col-2)*0.382,bottom+(level+0.5)*layer,(row-0.5)*0.50])
    const gained = chosen && i>=50
    const blockColor = gained ? rgb(color,'#FFF0D7',0.48) : rgb('#383545',color,0.77+level*0.024)
    scene.box(location,[0.344,layer*0.84,0.445],blockColor,{edge:rgb(color,'#FFFFFF',gained?0.55:0.12),edgeWidth:0.5})
  }
  // An empty cage makes a nearly empty column just as readable as a full one.
  for (const x of [-1.0,1.0]) {
    for (const z of [-0.59,0.59]) {
      scene.line([point([x,bottom,z]),point([x,bottom+10*layer,z])],muted,1,{alpha:0.65})
    }
  }
  scene.line(loop(bottom+10*layer,1.0,0.59),muted,1,{alpha:0.6})
  scene.line(loop(half,1.04,0.64),mint,1.65,{dashed:[5,3],alpha:0.98})
  const compact=scene.width<500
  scene.label(point([0,1.86,0]),blocks+'%',{color,size:compact?16:20,weight:680,background:true})
  scene.label(point([0,-1.97,0]),label,{color:lavender,size:compact?12:14,background:true})
}

export const rlhf = {
  id:'rlhf',short:'RLHF',title:'Learning from human feedback',year:2022,
  paper:'Training language models to follow instructions with human feedback',authors:'Long Ouyang et al.',arxiv:'2203.02155',
  description:'People compare answers and pick the more helpful one. Those choices teach a reward model to score answers. A language model then becomes more likely to give the kinds of answers that score well.',
  experiment:'Choose how the model should explain a circular orbit. Switch your vote, then increase the penalty to see how strongly the model keeps your preference.',
  formula:'maximize Eπ[reward] − β KL(π ‖ π₀)',
  formulaNote:'The original model (π₀) picks each answer half the time. We give your choice one reward point and the other answer zero. Choosing a larger β makes a departure from 50–50 more costly. We solve this tiny problem exactly. The paper learned rewards from many rankings and trained the model using PPO.',
  question:'Does voting for the equation make it more factually correct?',
  answer:'Your vote rewards a style of explanation. The two answers here describe the same physics. In a real system, rewarding a persuasive answer that contains a mistake can make that mistake more frequent.',
  sceneTitle:'Which answer will the model give?',
  legend:[['In words',lilac],['Equation',coral],['Original 50%',mint]],
  controls:[
    {key:'preference',label:'Choose an orbit explanation',type:'select',options:[['words','Words · Gravity bends its path'],['math','Equation · v²/r = GM/r²']],value:'words'},
    {key:'beta',label:'Penalty for changing the odds',type:'range',min:0.2,max:3,step:0.1,value:0.8,format:n=>Number(n).toFixed(1)}
  ],
  guide:[
    {title:'Vote for words',body:'The mint line marks 50 of every 100 answers. Your vote rewards the plain-language answer. The lighter blocks above the line show how many more answers now use words.',state:{preference:'words',beta:0.4}},
    {title:'Reverse the vote',body:'Only your choice changed. Equation answers now earn the reward, and the taller stack switches sides.',state:{preference:'math',beta:0.4}},
    {title:'Keep both options open',body:'The equation still earns the reward. A stronger penalty for leaving the original odds pulls the stacks back toward half each.',state:{preference:'math',beta:3}}
  ],
  metrics(s) {
    const {p,q,kl}=policy(s)
    return [['Chance of your pick',percent(s.preference==='words'?p:q)],['Drift from 50–50',kl.toFixed(3)+' nats']]
  },
  insight(s) {
    const p=policy(s).p
    const words=Math.round(p*100)
    return 'Across 100 answers, expect about '+words+' in words and '+(100-words)+' as equations. Each block represents one expected answer, and the mint marks show the original 50–50 split.'
  },
  draw(scene,s,time) {
    const p=policy(s).p, words=Math.round(p*100), chosen=s.preference==='words'
    answerRack(scene,-2.53,words,lilac,chosen,'In words')
    answerRack(scene,2.53,100-words,coral,!chosen,'Equation')
    const half=-0.03
    const reference=[atSlot(scene,-2.53,[0,half,-0.65]),atSlot(scene,2.53,[0,half,-0.65])]
    scene.line(reference,mint,1.25,{dashed:[5,4],alpha:0.72})
    scene.label(atSlot(scene,0,[0,half+0.08,-0.65]),'50%',{color:mint,size:12,background:true})
    // Connect the missing portion of one stack to the extra portion of the
    // other. Both endpoints move with the actual change in expected share.
    const direction=chosen?-1:1
    const gain=Math.abs(words-50), delta=0.30*gain/10
    const at = t => atSlot(scene,direction*(-1.26+2.52*t),[0,half+delta*(2*t-1)+0.22*Math.sin(Math.PI*t),0])
    const arc=Array.from({length:19},(_,i)=>at(i/18))
    const color=chosen?lilac:coral
    scene.line(arc,color,1.2+gain/28,{arrowEnd:true,arrowSize:6})
    scene.sphere(at((time*0.37)%1),0.065,color,{glow:3})
    scene.label(atSlot(scene,direction*0.52,[0,half+Math.max(0.64,delta+0.2),0]),'+'+gain+' of 100',
      {color:chosen?'#D7CCFF':'#FFE0C9',size:scene.width<500?10:12,background:true})
  }
}
