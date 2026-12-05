const LILAC = '#A99AFF'
const PALE = '#D3CBFF'
const CORAL = '#FF966C'
const TEAL = '#72D8CC'
const INK = '#34344A'

function mix(a, b, fraction) {
  const from = parseInt(a.slice(1), 16)
  const to = parseInt(b.slice(1), 16)
  const t = Math.max(0, Math.min(1, fraction))
  const channel = shift => Math.round(((from >> shift) & 255) * (1 - t) + ((to >> shift) & 255) * t)
  return '#' + [channel(16), channel(8), channel(0)].map(n => n.toString(16).padStart(2, '0')).join('')
}

function pointOnPath(points, amount) {
  const progress = Math.max(0, Math.min(1, amount)) * (points.length - 1)
  const start = Math.min(points.length - 2, Math.floor(progress))
  const part = progress - start
  return points[start].map((n, i) => n + (points[start + 1][i] - n) * part)
}

function sample(count, at) {
  return Array.from({ length: count }, (_, i) => at(i / (count - 1)))
}

// A small feature map with a diagonal ridge. The same measured input value
// drives the height of each matching column in all three arrays.
const features = []
for (let x = 0; x < 5; x++) {
  for (let z = 0; z < 5; z++) {
    const ridgeDistance = x - z * 0.72 - 0.75
    const height = 0.075 + 0.925 * Math.exp(-(ridgeDistance ** 2) / 1.1) * (0.8 + 0.2 * Math.cos(z * 0.75))
    features.push({ x: (x - 2) * 0.31, z: (z - 2) * 0.33, height })
  }
}
const peakFeature = Math.max(...features.map(cell => cell.height))
features.forEach(cell => { cell.height /= peakFeature })

const inputX = -3.7
const outputX = 3.7
const joinX = 2.08
const baseY = -0.94
const carryColor = '#AA9BFF'
const editColor = '#FFA275'
const panelSize = [1.84, 0.14, 1.95]

function drawFeatureMap(scene, cx, carry, edit) {
  scene.box([cx, baseY - 0.15, 0], panelSize, '#3D3B52', { edge: '#706883' })
  scene.box([cx, baseY - 0.065, 0], [1.70, 0.07, 1.78], '#252A42', { edge: '#766D90' })
  for (const cell of features) {
    const x = cx + cell.x, z = cell.z
    const carryHeight = cell.height * carry * 1.19
    const editHeight = cell.height * edit * 1.19
    if (carryHeight === 0 && editHeight === 0) {
      scene.box([x, baseY - 0.018, z], [0.286, 0.026, 0.30], '#2E3047', { edge: '#4C4A61' })
      continue
    }
    if (carryHeight > 0) {
      scene.box([x, baseY + carryHeight / 2, z], [0.286, carryHeight, 0.30],
        mix('#7360C4', '#C7BDFF', cell.height), { edge: '#A79CDE', edgeWidth: 0.55 })
    }
    if (editHeight > 0) {
      scene.box([x, baseY + carryHeight + editHeight / 2, z], [0.286, editHeight, 0.30],
        mix('#BC6449', '#FFBD88', cell.height), { edge: '#F3AE87', edgeWidth: 0.55 })
    }
  }
}

function curve(a, b, c, d, n = 32) {
  return sample(n, t => a.map((x, i) => (1 - t) ** 3 * x + 3 * (1 - t) ** 2 * t * b[i]
    + 3 * (1 - t) * t ** 2 * c[i] + t ** 3 * d[i]))
}

const portY = baseY + 0.10
const join = [joinX, portY, 0.18]
const carryPath = [
  [inputX, portY, -0.77],
  ...curve([inputX, portY, -0.77], [inputX, 1.48, -0.77], [inputX + 0.12, 1.56, -0.77], [inputX + 1.15, 1.56, -0.77], 20),
  ...sample(23, t => [inputX + 1.15 + 3.52 * t, 1.56, -0.77]),
  ...curve([inputX + 4.67, 1.56, -0.77], [2.19, 1.56, -0.77], [joinX, 0.92, 0.17], join, 25)
]
const feedPath = [[inputX + 0.89, portY, 0.18], [-0.88, portY, 0.18]]
const editPath = [[0.88, portY, 0.18], join]
const outputPath = [join, [outputX - 0.89, portY, 0.18]]

function cable(scene, points, color, strength) {
  const width = 2.4 + Math.min(1, strength) * 2.4
  if (strength === 0) {
    scene.line(points, '#7D7894', 1.4, { dashed: true, alpha: 0.72 })
    return
  }
  scene.line(points, color, width + 3.0, { alpha: 0.14 })
  scene.line(points, mix(INK, color, 0.65), width)
  scene.line(points, mix(color, '#FFFFFF', 0.30), Math.max(1, width * 0.38))
}

// These two paths start together and arrive at the adder on the same beat.
// The packet past the junction represents their sum, including the zero cases.
const editRoute = [
  ...sample(13,t=>pointOnPath(feedPath,t)),
  ...sample(10,t=>[-0.88+1.76*t,portY+0.50*Math.sin(Math.PI*t),0.18]),
  ...sample(13,t=>pointOnPath(editPath,t))
]

function signal(scene, path, phase, amount, color) {
  if (amount <= 0) return
  scene.sphere(pointOnPath(path,phase),0.075+0.075*Math.sqrt(amount),color,{glow:6})
}

function residualValues(state) {
  const gain = Number(state.gain)
  const active = state.skip === 'on'
  return { gain, active, out: gain + (active ? 1 : 0) }
}

export const resnet = {
  id: 'resnet',
  short: 'ResNet',
  title: 'Residual connections',
  year: 2015,
  paper: 'Deep Residual Learning for Image Recognition',
  authors: 'Kaiming He, Xiangyu Zhang, Shaoqing Ren & Jian Sun',
  arxiv: '1512.03385',
  sceneTitle: 'How a signal survives an edit',
  description: 'Imagine touching up a photo on a separate layer. One path keeps the original, a second supplies the edit, and the two meet at the output. This lets a network learn small changes even when it has many layers.',
  experiment: 'Set the edit strength to zero. Predict what will be left at the output when you disconnect the shortcut.',
  formula: 'y = x + F(x)',
  formulaNote: 'Each column is a feature, such as the strength of an edge in an image. Height uses the same scale in all three grids. Here the edit F(x) is a fraction of the input x. A real network learns a different edit for each feature and can lower a feature too.',
  question: 'When the edit is zero, how can the next layer still receive the entire pattern?',
  answer: 'The shortcut carries a copy around the editing path. Adding a zero edit to that copy reproduces every input value.',
  legend: [['Original signal', carryColor], ['Learned edit', editColor]],
  controls: [
    { key: 'skip', label: 'Copy shortcut', type: 'select', options: [['on', 'Connected'], ['off', 'Disconnected']], value: 'on' },
    { key: 'gain', label: 'Edit strength', type: 'range', min: 0, max: 1, step: 0.05, value: 0.40, format: n => Math.round(100 * Number(n)) + '%' }
  ],
  guide: [
    { title: 'Keep the original', body: 'The edit tray is empty. Follow a pulse over the purple bridge and through the plus sign. The ridge on the right is a copy of the ridge on the left.', state: { skip: 'on', gain: 0 } },
    { title: 'Add an edit', body: 'Each output column gains an orange cap. The tallest purple column was 1.00 high, so a 65% edit takes it to 1.65.', state: { skip: 'on', gain: 0.65 } },
    { title: 'Cut the shortcut', body: 'The purple part disappears from the output. The orange edit still gets through, leaving a peak of 0.65.', state: { skip: 'off', gain: 0.65 } }
  ],
  metrics(state) {
    const { gain, out } = residualValues(state)
    return [['Tallest edit', gain.toFixed(2)], ['Tallest output', out.toFixed(2)]]
  },
  insight(state) {
    const { gain, active, out } = residualValues(state)
    if (!gain) return active
      ? 'The edit tray is empty. The purple shortcut delivers the original ridge to the output at exactly the same height.'
      : 'The shortcut is off and the edit is zero. Nothing reaches the output tray.'
    return active
      ? 'The output stacks the orange edit on the purple original. At the tallest column, 1.00 + ' + gain.toFixed(2) + ' gives ' + out.toFixed(2) + '.'
      : 'The shortcut is off, so only the orange edit reaches the output. Its tallest column is ' + out.toFixed(2) + '.'
  },
  draw(scene, state, time) {
    const { gain, active, out } = residualValues(state)
    drawFeatureMap(scene, inputX, 1, 0)
    drawFeatureMap(scene, 0, 0, gain)
    drawFeatureMap(scene, outputX, active ? 1 : 0, gain)

    cable(scene, feedPath, carryColor, 1)
    cable(scene, carryPath, carryColor, active ? 1 : 0)
    cable(scene, editPath, editColor, gain)
    const sumColor = gain && active ? '#FFE0CA' : active ? carryColor : editColor
    cable(scene, outputPath, sumColor, out)
    const cycle = time*0.38%1
    if (cycle < 0.79) {
      const phase = cycle/0.79
      signal(scene,carryPath,phase,active?1:0,'#D8D0FF')
      signal(scene,editRoute,phase,phase<0.35?1:gain,phase<0.35?carryColor:editColor)
    } else {
      signal(scene,outputPath,(cycle-0.79)/0.21,out,sumColor)
    }
    scene.sphere(join, 0.22, '#444055', { glow: 4 })
    scene.label(join, '+', { size: 13, weight: 700, color: '#FFFBEE', avoidOverlap: false })
    const w = scene.width || 800
    const labelSize = w < 480 ? 11 : 13
    scene.label([-0.92, 1.87, -0.77], active ? 'Copy shortcut' : 'Copy path off',
      { size: labelSize, color: active ? '#D8D0FF' : '#BDB6C9' })
    for (const [cx, name] of [[inputX, 'Original'], [0, 'Edit'], [outputX, 'Output']]) {
      scene.label([cx, -1.44, 0.75], name, { size: labelSize, weight: 600, color: '#F2EFFE' })
    }
  }
}

const tokens = ['The', 'surfer', 'rides', 'waves']
const queries = [
  [3.50, 0.25, -0.40, 0.10],
  [-0.10, 3.50, 0.20, 0],
  [-0.40, 0.20, 3.60, 0],
  [-0.10, 3.00, 0.20, 0]
]
const keys = [
  [0, 0.10, -0.55, 0.90],
  [1.15, 0.35, -0.40, 0.10],
  [0.15, 1.00, 0.05, 0],
  [-0.35, 0.10, 1.10, 0.15]
]
const values = [0.10, 0.35, 0.55, 1.00]
const tokenX = [-3.65, -1.22, 1.22, 3.65]

function attentionValues(state) {
  const index = tokens.indexOf(state.query)
  const q = queries[index]
  const logits = keys.map(k => k.reduce((sum, coordinate, j) => sum + coordinate * q[j], 0) / (Math.sqrt(q.length) * Number(state.temperature)))
  const peak = Math.max(...logits)
  const exps = logits.map(logit => Math.exp(logit - peak))
  const total = exps.reduce((sum, x) => sum + x, 0)
  const weights = exps.map(x => x / total)
  const mixed = values.reduce((sum, v, j) => sum + weights[j] * v, 0)
  return { index, weights, mixed, best: logits.indexOf(peak) }
}

// The receiving token is shown separately so every source can be labeled,
// including its own contribution to its updated representation.
const receiver = [0, 1.50, -0.79]
const podiumY = -1.03

function drawAttentionPod(scene, x, z, weight, leading) {
  const accent = leading ? TEAL : LILAC
  const bottom = podiumY + 0.08
  const height = 1.48 * weight
  scene.box([x, podiumY - 0.12, z], [1.55, 0.18, 1.17], '#424257', { edge: '#807C94' })
  scene.box([x, podiumY, z], [1.43, 0.09, 1.05], '#282D42', { edge: accent })
  // A translucent frame marks 100% height beside each measured share.
  const lx = x - 0.59, lz = z - 0.42
  scene.line([[lx, bottom, lz], [lx, bottom + 1.48, lz]], '#868299', 1, { alpha: 0.50 })
  for (const tick of [0, 0.5, 1]) {
    const y = bottom + 1.48 * tick
    scene.line([[lx, y, lz], [lx + 0.16, y, lz]], '#B7B0C5', 1, { alpha: 0.51 })
  }
  // Split a single measured column into three cells across its top face.
  for (let n = -1; n <= 1; n++) {
    scene.box([x + n * 0.32, bottom + height / 2, z], [0.295, Math.max(0.014, height), 0.66],
      mix(INK, accent, 0.70 + weight * 0.30), { edge: mix(accent, '#FFFFFF', 0.34) })
  }
  return [x, bottom + height + 0.05, z]
}

function receiverRing(scene, radius, y, color) {
  const points = sample(37, t => [receiver[0] + radius * Math.cos(t * 2 * Math.PI), y,
    receiver[2] + radius * Math.sin(t * 2 * Math.PI)])
  scene.line(points, color, 1.45)
}

function shareText(weight) {
  const percent = 100 * weight
  if (percent < 0.1) return '<0.1%'
  if (percent > 99.9 && percent < 100) return '>99.9%'
  return percent.toFixed(1).replace(/\.0$/, '') + '%'
}

export const attention = {
  id: 'attention',
  short: 'Attention',
  title: 'Self-attention',
  year: 2017,
  paper: 'Attention Is All You Need',
  authors: 'Ashish Vaswani et al.',
  arxiv: '1706.03762',
  sceneTitle: 'How words share attention',
  description: 'In “The surfer rides waves,” the word “waves” tells you what is being ridden. Attention gives each word a share of the influence on the word being read. Those shares determine how the model blends information from the whole sentence.',
  experiment: 'Keep “rides” selected and turn the temperature up. Watch whether the influence spreads to more words.',
  formula: 'Attention(Q, K, V) = softmax(QKᵀ / √dₖ)V',
  formulaNote: 'The selected word’s query (Q) is compared with each word’s key (K). Temperature divides the match scores before softmax turns them into shares totaling 100%. At temperature 1 this gives the paper’s formula. Each value (V) is a single number here. In sentence order the values are 0.10, 0.35, 0.55 and 1.00. The word matches are hand-set for this example.',
  question: 'If “waves” received all the attention, what would happen to the blend?',
  answer: 'It would equal the value carried by “waves,” which is 1.00 in this example. The other three values would contribute nothing to this update.',
  legend: [['Receiving word', CORAL], ['Largest share', TEAL], ['Other shares', LILAC]],
  controls: [
    { key: 'query', label: 'Word to read', type: 'select', options: tokens.map(token => [token, token]), value: 'rides' },
    { key: 'temperature', label: 'Attention temperature', type: 'range', min: 0.25, max: 3, step: 0.05, value: 1, format: n => Number(n).toFixed(2) }
  ],
  guide: [
    { title: 'Spread the attention', body: 'Several words help explain “rides.” Follow their paths into the orange word. The short bar beside it adds up each word’s share times the value it carries.', state: { query: 'rides', temperature: 3 } },
    { title: 'Sharpen the focus', body: '“Waves” now carries almost the entire blend. Its example value is 1.00, so the bar beside “rides” fills nearly to the end.', state: { query: 'rides', temperature: 0.45 } },
    { title: 'Read a different word', body: 'Keep the temperature low and switch to “surfer.” The bright path moves to “rides,” because a different receiving word asks for different information.', state: { query: 'surfer', temperature: 0.45 } }
  ],
  metrics(state) {
    const { weights, mixed, best } = attentionValues(state)
    return [['Largest share', shareText(weights[best])], ['Blended value', mixed.toFixed(2)]]
  },
  insight(state) {
    const { weights, mixed, best } = attentionValues(state)
    const share = shareText(weights[best])
    return '“' + tokens[best] + '” gets ' + share + ' of the say in how “' + state.query + '” is read. The four weighted values combine to give ' + mixed.toFixed(2) + '.'
  },
  draw(scene, state, time) {
    const { index, weights, best, mixed } = attentionValues(state)
    const w = scene.width || 800
    const small = w < 500
    const words = []
    for (let j = 0; j < tokens.length; j++) {
      const x = tokenX[j]
      const z = Math.abs(x) > 2 ? 0.27 : 0.75
      const weight = weights[j]
      const strongest = j === best
      const accent = strongest ? TEAL : LILAC
      const source = drawAttentionPod(scene, x, z, weight, strongest)
      const end = [receiver[0] + x * 0.05, receiver[1] - 0.31, receiver[2] + 0.15]
      const arc = curve(source, [x, source[1] + 0.68, z - 0.03],
        [0.35 * x, end[1] - 0.22, receiver[2] - 0.04], end, 25)
      const width = 0.8 + weight * (small ? 6 : 9)
      scene.line(arc, accent, width + 3, { alpha: 0.07 + 0.06 * weight })
      scene.line(arc, mix('#58536B', accent, 0.42 + 0.58 * Math.sqrt(weight)), width)
      if (weight > 0.01) {
        const t = (time * 0.39 + j * 0.21) % 1
        const pulse = pointOnPath(arc, t)
        scene.sphere(pulse, 0.033 + 0.082 * Math.sqrt(weight), mix(accent, '#FFFFFF', 0.55),
          { glow: strongest ? 6 : 0 })
      }
      // A directional mark stays legible with the animation paused.
      const p = pointOnPath(arc, 0.62), tip = pointOnPath(arc, 0.71)
      if (weight > 0.04) scene.line([p, tip], accent, Math.max(1.2, width * 0.68),
        { arrowEnd: true, arrowSize: small ? 4.5 : 6.5 })
      words.push([x, -1.47, z + 0.28])
    }
    scene.sphere(receiver, 0.35, CORAL, { glow: 8 })
    receiverRing(scene, 0.55, receiver[1] - 0.06, '#FFBA98')
    // Unlike the input columns (shares), the output fills by share × word value.
    const railStart = 0.49, railLength = 2.62, railY = receiver[1], railZ = receiver[2]
    scene.line([[railStart,railY,railZ],[railStart+railLength,railY,railZ]],'#6D6275',2)
    let filled = 0
    weights.forEach((weight,j)=>{
      const segment = railLength*weight*values[j]
      if (segment > 0.009) {
        scene.box([railStart+filled+segment/2,railY,railZ],[segment,0.21,0.26],
          j===best?TEAL:LILAC,{edge:'#E6DBF8',edgeWidth:0.5})
      }
      filled += segment
    })
    scene.sphere([railStart+filled,railY,railZ],0.092,'#FFF1D9',{glow:3})
    scene.label([railStart+railLength*0.72,railY+0.46,railZ],(small?'Mix ':'Blend ')+mixed.toFixed(2),
      {size:small?10:12,color:'#FFE1C8',weight:650})
    scene.label([receiver[0], receiver[1] + 0.64, receiver[2]], 'Reading “' + tokens[index] + '”',
      { size: small ? 12 : 14, weight: 600, color: '#FFDDC7' })
    for (let j = 0; j < words.length; j++) {
      const accent = j === best ? '#B0FAE8' : '#DAD3F6'
      if (small) {
        const name = tokens[j]+(j===best?' '+shareText(weights[j]):'')
        scene.label(words[j],name,{size:11,weight:600,color:accent,offsetY:4})
      } else {
        scene.label(words[j], tokens[j], { size: 15, weight: 600, color: '#F2EEFF' })
        scene.label(words[j], shareText(weights[j]), { offsetY: 19, size: 13, color: accent })
      }
    }
  }
}
