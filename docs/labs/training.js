const endings = ['water', 'tea', 'coffee']
const diaries = {
  breakfast: {
    prompt: 'At breakfast I drink',
    records: ['coffee', 'tea', 'water', 'coffee', 'coffee', 'coffee', 'water', 'coffee', 'coffee', 'coffee']
  },
  bedtime: {
    prompt: 'At bedtime I drink',
    records: ['water', 'tea', 'tea', 'water', 'coffee', 'water', 'tea', 'water', 'water', 'tea']
  }
}

const lastStep = 30
const learningRate = 0.65
const evidence = '#AD9BED'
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

const rows = Object.fromEntries(Object.entries(diaries).map(([id, diary]) => [id, trainRow(diary.records)]))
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
    scene.box([center, base - 0.10, 0], [2.38, 0.20, 1.40], '#38374D', {edge:'#766D88'})
    for (let n = 0; n < counts[i]; n++) {
      scene.box([xSeen, base + (n + 0.5) * unit, zSeen], [0.80, unit - 0.025, 0.78],
        evidence, {edge:'#CCB9FE',edgeWidth:0.65})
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
      color:'#E6D7FF',size:small?11:13,weight:650,offsetY:-9
    })
    scene.label([xGuess, base + height, zGuess], Math.round(chances[i] * 100) + '%', {
      color:'#BCFAE9',size:small?11:13,weight:650,offsetY:-9
    })
    scene.label([center, base - 0.27, 0.80], word, {
      color:'#F1EAF9',size:small?12:15,weight:650,offsetY:8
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
  description:'Imagine covering the last word in a drink diary. A model guesses that word, checks the real ending, then adjusts its scores so it gives common endings a better chance next time. Pretraining repeats this guessing game across vast collections of text. The text supplies its own answers.',
  experiment:'At step 0, all three drinks have the same chance. Count the purple breakfast blocks, then run training. Which green bar rises? With training finished, switch to bedtime to see what the same model predicts for a different phrase.',
  formula:'new score = old score + 0.65 × (observed share − predicted chance)',
  formulaNote:'Seven coffees in ten breakfast entries gives an observed share of 0.70. If the model gives coffee a 0.33 chance, its score rises. Softmax turns the three scores into chances. Loss measures average surprise per ending in units called nats. This toy model keeps a separate row of scores for each phrase. Large models share weights across contexts.',
  question:'If the bedtime prediction changes when you switch phrases at step 30, did you just train the model again?',
  answer:'Training adjusted scores for both phrases during those 30 steps. Switching phrases reads the scores already learned for that phrase. Using a trained model to make a prediction is called inference.',
  controls:[
    {key:'context',label:'Phrase to complete',type:'select',options:Object.entries(diaries).map(([key,d])=>[key,d.prompt+' …']),value:'breakfast'},
    {key:'steps',label:'Training steps',type:'range',min:0,max:lastStep,step:1,value:0}
  ],
  legend:[['Diary entries',evidence],['Predicted chance',prediction],['Gap to diary',gapColor]],
  sequence:{key:'steps',label:'Run training',secondsPerStep:0.24},
  guide:[
    {title:'Read the evidence',body:'Each purple block is one diary entry. Coffee ends seven of ten breakfast entries. The green bars start tied at one third because every score starts at zero.',state:{context:'breakfast',steps:0}},
    {title:'Watch a score change',body:'After three updates the green coffee bar has risen, and the tea bar has fallen. The loss measures how surprising the recorded endings are to the model. A lower loss means its guesses fit the diary better.',state:{context:'breakfast',steps:3}},
    {title:'Ask the trained model',body:'Both phrases have had 30 updates. Water now leads at bedtime. Switch back to breakfast at this same step to see coffee lead again. Changing the phrase simply reads a different prediction.',state:{context:'bedtime',steps:30}}
  ],
  metrics(state) {
    const {chances,loss} = scoresFor(state)
    return [['Average loss',loss.toFixed(3)+' nats'],['Water · tea · coffee',chances.map(percent).join(' · ')]]
  },
  insight(state) {
    const {counts} = rows[state.context]
    const {chances} = scoresFor(state)
    const leader = counts.indexOf(Math.max(...counts))
    if (Number(state.steps) === 0) return 'Every green bar starts at one third. Each purple block counts one diary entry. The orange markers point from the guesses toward the observed levels.'
    return '“'+endings[leader]+'” ended '+counts[leader]+' of the ten '+state.context+' entries. After '+state.steps+' training '+(Number(state.steps) === 1 ? 'step' : 'steps')+', the model gives it a '+percent(chances[leader])+' chance.'
  },
  draw:drawColumns
}
