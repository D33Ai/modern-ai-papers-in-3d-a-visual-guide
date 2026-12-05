const endings = ['bumpy', 'mixed', 'clean']
const reports = {
  offshore: {
    prompt: 'Offshore wind left the face',
    records: ['clean', 'mixed', 'bumpy', 'clean', 'clean', 'clean', 'bumpy', 'clean', 'clean', 'clean']
  },
  onshore: {
    prompt: 'Onshore wind left the face',
    records: ['bumpy', 'mixed', 'mixed', 'bumpy', 'clean', 'bumpy', 'mixed', 'bumpy', 'bumpy', 'mixed']
  }
}

const lastStep = 30
const learningRate = 0.65
const evidence = '#C5B79B'
const prediction = '#7EE0C7'
const gapColor = '#FFB489'

function softmax(scores) {
  const peak = Math.max(...scores)
  const weights = scores.map(score => Math.exp(score - peak))
  const total = weights.reduce((a, b) => a + b, 0)
  return weights.map(weight => weight / total)
}

// A one-hot input selects a row of three weights. Each row learns from ten
// equally weighted examples, so training the two rows can be done independently.
function trainRow(records) {
  const counts = endings.map(word => records.filter(record => record === word).length)
  const fractions = counts.map(count => count / records.length)
  const scores = [0, 0, 0]
  const steps = []
  for (let step = 0; step <= lastStep; step++) {
    const chances = softmax(scores)
    const loss = -fractions.reduce((sum, share, i) => sum + share * Math.log(chances[i]), 0)
    steps.push({chances, loss})
    for (let i = 0; i < scores.length; i++) {
      scores[i] -= learningRate * (chances[i] - fractions[i])
    }
  }
  return {counts, steps}
}

const rows = Object.fromEntries(Object.entries(reports).map(([id, diary]) => [id, trainRow(diary.records)]))
const percent = chance => (chance * 100).toFixed(1) + '%'

function scoresFor(state) {
  return rows[state.context].steps[state.steps]
}

// Three equal platforms share a vertical scale. One diary entry and ten
// percentage points occupy the same height, even as the camera rotates.
function drawColumns(scene, state, time = 0) {
  const {chances} = scoresFor(state)
  const {counts} = rows[state.context]
  const small = scene.width < 500
  const base = -1.39
  const unit = 0.36
  endings.forEach((word, i) => {
    const center = (i - 1) * 3.19
    const xSeen = center - 0.56, xGuess = center + 0.55
    const zSeen = 0.19, zGuess = -0.20
    scene.box([center, base - 0.10, 0], [2.38, 0.20, 1.40], '#27383C', {edge:'#698084'})
    for (let n = 0; n < counts[i]; n++) {
      scene.box([xSeen, base + (n + 0.5) * unit, zSeen], [0.80, unit - 0.025, 0.78],
        evidence, {edge:'#EBDFBF',edgeWidth:0.65})
    }
    const height = chances[i] * 10 * unit
    scene.box([xGuess, base + height / 2, zGuess], [0.76,height,0.85], '#51AF9E', {edge:prediction})
    scene.box([xGuess, base + height - 0.015, zGuess], [0.80,0.03,0.89], prediction, {edge:'#BFFCE6'})
    const observed = base + counts[i] * unit
    const estimated = base + height
    // The target line carries the observed height across to the front of the
    // prediction bar. A marker points along the difference on their common scale.
    const front = .28, gauge = xGuess + .32
    scene.line([[xSeen + .32, observed, front], [gauge+.11, observed, front]],
      evidence,1.35,{dashed:[3,3],alpha:.86})
    if (Math.abs(observed - estimated) > .075) {
      const start = [gauge,estimated,front], end = [gauge,observed,front]
      scene.line([start,end],gapColor,1.65,{arrowEnd:true,arrowSize:4,alpha:.91})
      const t = (time * .48 + .32) % 1
      scene.sphere([gauge,estimated+(observed-estimated)*t,front],.06,gapColor,{glow:3})
    }
    scene.label([xSeen, base + counts[i] * unit, zSeen], String(counts[i]), {
      color:'#EEE1CD',size:small?11:13,weight:650,offsetY:-9
    })
    scene.label([xGuess, base + height, zGuess], Math.round(chances[i] * 100) + '%', {
      color:'#BCFAE9',size:small?11:13,weight:650,offsetY:-9
    })
    scene.label([center, base - 0.27, 0.80], word, {
      color:'#F4F1E9',size:small?12:15,weight:650,offsetY:8
    })
  })
}

export const training = {
  id:'training',
  short:'Pretraining',
  title:'Learning the next token',
  year:2003,
  paper:'A Neural Probabilistic Language Model',
  authors:'Yoshua Bengio, Réjean Ducharme, Pascal Vincent & Christian Jauvin',
  sourceUrl:'https://www.jmlr.org/papers/v3/bengio03a.html',
  sceneTitle:'How a model learns what comes next',
  description:'Cover the last word of a surf report. The model makes a guess, uncovers the real word, and adjusts its scores. Repeat that across many sentences and the text supplies its own training examples.',
  experiment:'Watch which prediction climbs toward the seven matching reports.',
  formula:'new score = old score + 0.65 × (observed share − predicted chance)',
  formulaNote:'The miniature model uses a separate row of three scores for two phrases. We use ten invented examples per phrase and measure how well its predictions match the recorded endings.',
  question:'What happens to the guess when the wind description changes?',
  answer:'The same trained scores give different odds because a different phrase supplies the context.',
  controls:[
    {key:'context',label:'Phrase to complete',type:'select',options:Object.entries(reports).map(([key,d])=>[key,d.prompt+' …']),value:'offshore'},
    {key:'steps',label:'Training steps',type:'range',min:0,max:lastStep,step:1,value:0}
  ],
  legend:[['Report endings',evidence],['Predicted chance',prediction],['Gap to reports',gapColor]],
  sequence:{key:'steps',label:'Run training',secondsPerStep:0.24},
  guide:[
    {title:'Cover the final word',body:'Ten reports begin “Offshore wind left the face …” Seven end with “clean.” Before training, the model gives all three endings equal odds.',state:{context:'offshore',steps:0}},
    {title:'Let each miss adjust the odds',body:'The solid bars show guesses. The stacks show examples. After a few updates, “clean” gets more weight because it keeps appearing in the reports.',state:{context:'offshore',steps:5}},
    {title:'Read the same phrase again',body:'After 30 updates, the model gives “clean” about 70%. It learned the pattern in these ten reports. That probability describes a word, not tomorrow’s surf.',state:{context:'offshore',steps:30}}
  ],
  metrics(state) {
    const {chances,loss} = scoresFor(state)
    return [['Average loss',loss.toFixed(3)+' nats'],['Bumpy · mixed · clean',chances.map(percent).join(' · ')]]
  },
  insight(state) {
    const {counts} = rows[state.context]
    const {chances} = scoresFor(state)
    const leader = counts.indexOf(Math.max(...counts))
    if (Number(state.steps) === 0) return 'The three guesses start even. Each sand-colored block is one example from the surf log.'
    return '“'+endings[leader]+'” ended '+counts[leader]+' of the ten '+state.context+' reports. After '+state.steps+' training '+(Number(state.steps) === 1 ? 'step' : 'steps')+', the model gives it a '+percent(chances[leader])+' chance.'
  },
  draw:drawColumns
}
