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

function drawMap(scene, token, nearest) {
  const small = scene.width < 500
  const axisColor = '#737993'
  for (const k of [0,2,4,6,8,10]) {
    scene.line([mapPoint([k,0,0]), mapPoint([k,0,10])], axisColor, 0.7, {alpha:0.48})
    scene.line([mapPoint([0,0,k]), mapPoint([10,0,k])], axisColor, 0.7, {alpha:0.48})
  }
  for (const [end,name,offset] of [
    [[10,0,0], 'Motion', [3,12]],
    [[0,10,0], 'Outdoors', [-12,-8]],
    [[0,0,10], 'Gear', [-8,8]]
  ]) {
    scene.line([origin,mapPoint(end)], '#AEABBF', 1.4, {arrowEnd:true,arrowSize:5})
    scene.label(mapPoint(end),name,{color:'#D1CADC',size:small?10:12,offsetX:offset[0],offsetY:offset[1]})
  }
  const point = mapPoint(token.vector)
  const floor = mapPoint([token.vector[0],0,token.vector[2]])
  scene.line([floor, point],coral,1.3,{dashed:true,alpha:0.75})
  scene.sphere(floor,0.055,coral)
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
    {title:'Compare two neighbors',body:'Switch to “skateboard.” The first piece now uses row 7, yet “skate” lands close to “surf” because their ratings are similar.',state:{word:'skateboard',index:'1'}},
    {title:'Look up a shared piece',body:'The second piece, “board,” opens row 18. Try “keyboard” with the second piece selected. The starting point stays the same until later layers bring in context.',state:{word:'skateboard',index:'2'}}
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
      scene.label([x,y+0.07,0.06],entry.piece,{color:selected?'#FFE5D3':'#CCBEDF',size:small?12:15,weight:650,background:selected?'#674338':'#353147'})
      scene.label([x,y-0.25,0.06],'ID '+id,{color:selected?'#FFC394':'#B7AFC9',size:small?10:11,offsetY:4})
    })
    const y = top-index*1.22
    const source = [x+1.20,y,-.25]
    const end = mapPoint(token.vector)
    const elbow = [-.68,y,-.25]
    scene.line([source,elbow,end],coral,1.5,{alpha:.65})
    const t = (time*.55)%1
    scene.sphere(t<.35?lerp(source,elbow,t/.35):lerp(elbow,end,(t-.35)/.65),.065,'#FFDEC4',{glow:3})
    drawMap(scene,token,nearest)
  }
}
