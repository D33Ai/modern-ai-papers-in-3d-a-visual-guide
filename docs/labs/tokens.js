// Each ID is a row address. The three teaching coordinates use the same 0–10 scale.
const vocabulary = [
  { piece: 'surf',  id: 42, vector: [9, 9, 3] },
  { piece: 'skate', id: 7,  vector: [8, 8, 4] },
  { piece: 'key',   id: 43, vector: [1, 1, 9] },
  { piece: 'board', id: 18, vector: [2, 6, 8] }
]
const byId = new Map(vocabulary.map(entry => [entry.id, entry]))
const words = ['surfboard', 'skateboard', 'keyboard']
const coral = '#FFAA7D'
const mint = '#80DECC'
const lilac = '#AB9CE8'
const neutral = '#6C6D89'

function tokenize(word) {
  const output = []
  let offset = 0
  while (offset < word.length) {
    const match = vocabulary.find(entry => word.startsWith(entry.piece, offset))
    if (!match) throw new Error('Word is outside the teaching vocabulary')
    output.push(match.id)
    offset += match.piece.length
  }
  return output
}

function selection(state) {
  const ids = tokenize(state.word)
  const index = Number(state.index) - 1
  const token = byId.get(ids[index])
  const others = vocabulary.filter(v => v !== token)
  const distance = candidate => Math.hypot(...candidate.vector.map((v,i) => v - token.vector[i]))
  const nearest = others.reduce((a,b) => distance(a) < distance(b) ? a : b)
  return { ids, index, token, nearest }
}

const origin = [0.25, -1.5, 1.55]
const scale = 0.31
// Positive depth goes toward the rear of the cube. Keep unit length identical on all axes.
const mapPoint = ([motion,outdoors,gear]) =>
  [origin[0] + scale*motion, origin[1] + scale*outdoors, origin[2] - scale*gear]
const lerp = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t)
const list = values => '[' + values.join(', ') + ']'

function drawMap(scene, token, nearest, progress) {
  const small = scene.width < 500
  const axisColor = '#737993'
  for (const k of [0,2,4,6,8,10]) {
    scene.line([mapPoint([k,0,0]), mapPoint([k,0,10])], axisColor, 0.7, {alpha:0.48})
    scene.line([mapPoint([0,0,k]), mapPoint([10,0,k])], axisColor, 0.7, {alpha:0.48})
  }
  for (const [end,name,offset] of [
    [[10,0,0], 'Motion', [3,12]],
    [[0,10,0], 'Outdoors', [small?10:-12,-9]],
    [[0,0,10], 'Gear', [-8,8]]
  ]) {
    scene.line([origin,mapPoint(end)], '#AEABBF', 1.4, {arrowEnd:true,arrowSize:5})
    scene.label(mapPoint(end),name,{color:'#D1CADC',size:small?10:12,offsetX:offset[0],offsetY:offset[1]})
  }
  const point = mapPoint(token.vector)
  const floor = mapPoint([token.vector[0],0,token.vector[2]])
  const [x,y,z] = token.vector
  // The path follows the three entries in order on an equal-scale grid.
  const route = [origin, mapPoint([x,0,0]), mapPoint([x,y,0]), point]
  const lengths = [x,y,z].map(n => n / (x+y+z))
  let start = 0
  for (let i = 0; i < 3; i++) {
    const a = route[i], b = route[i+1]
    const fraction = (progress - start) / lengths[i]
    scene.line([a,b],coral,1.5,{alpha:.57})
    if (fraction > 0) {
      const head = lerp(a,b,Math.min(fraction,1))
      scene.line([a,head],coral,2.3,{alpha:.94})
      if (fraction < 1) scene.sphere(head,.09,'#FFE2C6',{glow:4})
    }
    scene.sphere(a,.045,coral)
    start += lengths[i]
  }
  scene.line([floor, point],neutral,1,{dashed:true,alpha:.7})
  scene.sphere(floor,.045,neutral)
  scene.line([point,mapPoint(nearest.vector)],mint,2.5)
  for (const entry of vocabulary) {
    const active = entry === token, near = entry === nearest
    const color = active ? coral : near ? mint : lilac
    const p = mapPoint(entry.vector)
    scene.sphere(p,active ? .17 : near ? .13 : .09,color,{glow:active?5:0})
    if (!small || active || near) {
      scene.label(p,entry.piece,{
        size:small?12:14,color:active?'#FFE1C8':near?'#BDFFEE':'#D2C6EE',
        weight:active||near?650:450,offsetY:active?-16:near?17:12,leader:true
      })
    }
  }
}

export const tokens = {
  id:'tokens',
  short:'Tokens',
  title:'Tokens and embeddings',
  year:2003,
  paper:'A Neural Probabilistic Language Model',
  authors:'Yoshua Bengio, Réjean Ducharme, Pascal Vincent & Christian Jauvin',
  sourceUrl:'https://jmlr.org/papers/v3/bengio03a.html',
  sceneTitle:'How a word becomes a point',
  description:'A language model reads pieces of text called tokens. Each piece has an ID, like a row number in a spreadsheet. The numbers stored in that row give the piece a starting position on a map. That list of numbers is its embedding.',
  experiment:'Select the second piece of “surfboard.” Change the word to “keyboard” and watch the highlighted point. Why does it stay put even though the whole word changed?',
  formula:'embedding = table[token ID]',
  formulaNote:'Our map rates motion, outdoors and gear from 0 to 10. We chose these three ratings so you can see them. Real models learn many coordinates from text. The 2003 paper learned vectors for whole words. This example uses smaller pieces, as many modern tokenizers do.',
  question:'The IDs for “surf” and “key” are 42 and 43. Does that put them side by side on the map?',
  answer:'Their IDs tell you which rows to open. Distance comes from the numbers inside those rows. Here “surf” sits closer to “skate,” whose ID is 7.',
  legend:[['Selected token',coral],['Closest token',mint],['Other tokens',lilac]],
  controls:[
    {key:'word',label:'Word to split',type:'select',options:words.map(w=>[w,w]),value:'surfboard'},
    {key:'index',label:'Piece to look up',type:'select',options:[['1','First piece'],['2','Second piece']],value:'1'}
  ],
  guide:[
    {title:'Split a familiar word',body:'The tokenizer breaks “surfboard” into “surf” and “board.” The first piece opens row 42, whose three numbers place the orange dot.',state:{word:'surfboard',index:'1'}},
    {title:'Compare two neighbors',body:'Now read “skateboard.” Its first piece opens row 7. The numbers inside that row place “skate” close to “surf” on our example map.',state:{word:'skateboard',index:'1'}},
    {title:'Look up a shared piece',body:'In “skateboard,” the piece “board” opens row 18. The same piece in “surfboard” starts at those same coordinates. Later layers use the surrounding text to tell the two meanings apart.',state:{word:'skateboard',index:'2'}}
  ],
  metrics(state) {
    const {token} = selection(state)
    return [['Token ID',String(token.id)],['Embedding',list(token.vector)]]
  },
  insight(state) {
    const {token,nearest} = selection(state)
    if (token.piece === 'board') return '“board” opens row 18 in each of these words. Later layers can use its neighbors to tell a keyboard from a surfboard.'
    return '“'+token.piece+'” opens row '+token.id+', giving the three ratings '+list(token.vector)+'. The green neighbor, “'+nearest.piece+'”, has the closest set of ratings on this map.'
  },
  draw(scene,state,time) {
    const {ids,index,token,nearest} = selection(state)
    const small = scene.width < 500
    const x = -3.15, top = 0.76
    scene.label([x,1.84,0],state.word,{color:'#F2ECFE',weight:650,size:small?14:17})
    ids.forEach((id,i) => {
      const selected = i === index
      const entry = byId.get(id)
      const y = top - i*1.22
      const edge = selected ? coral : neutral
      scene.box([x,y,-0.25],[2.42,0.85,0.42],selected?'#744A3F':'#38354D',{edge})
      const title = small ? entry.piece+' · '+id : entry.piece
      scene.label([x,y+(small?0:.07),.06],title,{color:selected?'#FFE5D3':'#CCBEDF',size:small?10:15,weight:650,background:selected?'#674338':'#353147'})
      if (!small) scene.label([x,y-.25,.06],'ID '+id,{color:selected?'#FFC394':'#B7AFC9',size:11,offsetY:4})
    })
    scene.label([x,-1.57,0], 'Row '+token.id+' → '+list(token.vector), {
      size:small?10:13,color:'#FFD8B9',weight:600,background:'#342831'
    })
    const y = top-index*1.22
    const source = [x+1.20,y,-.25]
    const elbow = [-.63,y,-.25]
    scene.line([source,elbow,origin],coral,1.4,{dashed:[3,4],alpha:.7})
    const t = (time*.27+.13)%1
    if (t < .27) {
      const bead = t < .11 ? lerp(source,elbow,t/.11) : lerp(elbow,origin,(t-.11)/.16)
      scene.sphere(bead,.085,'#FFDEC4',{glow:3})
    }
    drawMap(scene,token,nearest,Math.min(1,(t-.27)/.57))
  }
}
