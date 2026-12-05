// A forward pass through a 2 → 2 → 1 network. The two biases set
// thresholds. The last multiplication expresses the output in rating points.
const purple = '#B5A3FF'
const amber = '#FFAB80'
const mint = '#74E2CF'
const muted = '#666B83'
const tau = Math.PI * 2

function predict(state) {
  const wave = Number(state.feet) / 4
  const smooth = 0.5
  const push = Math.max(0, wave + smooth - 1)
  const ride = Math.max(0, 0.5 * wave + smooth - 0.5)
  const score = 8 * (Number(state.weight) * push + ride)
  return { wave, smooth, push, ride, score }
}

const input = [[-3.85, 1.05, 0.08], [-3.85, -1.22, 0.25]]
const hidden = [[-0.42, 1.05, -0.16], [-0.42, -1.22, 0.26]]
const output = [3.56, 0.13, 0.06]

function cable(a, b, bend) {
  return Array.from({ length: 21 }, (_, i) => {
    const t = i / 20
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t + Math.sin(Math.PI * t) * bend
    ]
  })
}

const paths = [
  cable(input[0], hidden[0], .14), cable(input[1], hidden[0], -.55),
  cable(input[0], hidden[1], .6), cable(input[1], hidden[1], -.12),
  cable(hidden[0], output, .28), cable(hidden[1], output, -.24)
]

function onCable(path, progress) {
  const tick = Math.max(0, Math.min(1, progress)) * 20
  const i = Math.min(19, Math.floor(tick))
  return path[i].map((v, j) => v + (path[i + 1][j] - v) * (tick - i))
}

function signal(scene, path, weight, value, color, progress) {
  const thickness = 1.2 + 2.5 * weight
  if (weight === 0 || value === 0) {
    scene.line(path, muted, 1, { dashed: [3, 5], alpha: 0.76 })
    return
  }
  scene.line(path, color, thickness + 4, { alpha: 0.1 })
  scene.line(path, color, thickness, { alpha: 0.67 })
  scene.line([path[12], path[14]], color, thickness, { arrowEnd: true, arrowSize: 6 })
  if (progress >= 0 && progress <= 1) {
    const head = onCable(path, progress)
    scene.line([onCable(path, progress - .10), head], '#F6EEFF', thickness, {alpha:.9})
    scene.sphere(head, .056 + .08 * Math.sqrt(Math.min(1, value * weight)), '#FFF1DF', {glow:4})
  }
}

const shells = new Map([...input, ...hidden, output].map(position => [
  position, [0, Math.PI * .39].map(pitch =>
    Array.from({ length: 25 }, (_, i) => {
      const t = tau * i / 24, radius = .49
      return [position[0] + radius * Math.cos(t),
        position[1] + radius * Math.sin(t) * Math.sin(pitch),
        position[2] + radius * Math.sin(t) * Math.cos(pitch)]
    })
  )
]))

function neuron(scene, position, value, color, name, reading, compact, pulse) {
  const active = value > 0
  const ink = active ? color : muted
  scene.sphere(position, .14 + .30 * Math.cbrt(Math.max(0, value)), ink,
    {glow:active ? 4 + pulse * 8 : 0})
  for (const ring of shells.get(position)) scene.line(ring, ink, 1 + pulse * .7, {alpha: .47 + pulse * .43})
  const size = compact ? 11 : 14
  scene.label([position[0], position[1] + 0.64, position[2]], name, {
    size, color: '#F0EDFF', weight: 600, background: '#262537'
  })
  scene.label([position[0], position[1] - 0.55, position[2]], reading, {
    size: compact ? 11 : 13, color, weight: 650
  })
}

export const network = {
  id: 'network', short: 'Neural network', title: 'How a neural network learns', year: 2016,
  paper: 'Deep Learning, Chapter 6 · Deep Feedforward Networks',
  authors: 'Ian Goodfellow, Yoshua Bengio & Aaron Courville',
  sourceUrl: 'https://www.deeplearningbook.org/contents/mlp.html',
  sceneTitle: 'From two readings to a surf rating',
  description: 'Suppose you want a computer to predict how much a surfer will enjoy a session. It starts with wave height and water smoothness. Each middle circle is a neuron. It multiplies each reading by a number called a weight, adds the results, and passes a signal to the right.',
  experiment: 'Set the waves to 4 ft and the orange link to 0.5×. The surfer gave this session 8 out of 10. How much weight would make the prediction match?',
  formula: 'signal = max(0, weighted sum − threshold)',
  formulaNote: 'A threshold acts like a gate. Anything below zero comes out as zero. This rule is called ReLU. Here, wave height is divided by 4 and smoothness stays at 0.5. Extra push = max(0, wave + smoothness − 1). Base ride = max(0, half the wave + smoothness − 0.5). The final rating is eight times (base ride + weight × extra push). These are invented ratings for a teaching example.',
  question: 'If a neuron sends zero, what happens when you turn up the weight on its outgoing link?',
  answer: 'Nothing happens to the rating. Multiplying zero by a larger number still gives zero. Try a 2 ft wave, change the orange link, then repeat with a 4 ft wave.',
  legend: [['Inputs', purple], ['Middle neurons', amber], ['Rating', mint]],
  controls: [
    { key: 'feet', label: 'Wave height', type: 'range', min: 0, max: 4, step: 0.25, value: 4, format: n => Number(n) + ' ft' },
    { key: 'weight', label: 'Weight on extra push', type: 'range', min: 0, max: 1.5, step: 0.1, value: 0.5, format: n => Number(n).toFixed(1) + '×' }
  ],
  guide: [
    { title: 'See a neuron stay quiet', body: 'With 2 ft waves, the base-ride neuron carries the rating to 2 out of 10. The extra-push neuron has just reached its threshold and still sends zero.', state: { feet: 2, weight: 0.5 } },
    { title: 'Change the conditions', body: 'At 4 ft, both middle neurons send a signal. The network predicts 6 out of 10, while our example surfer gave this session an 8.', state: { feet: 4, weight: 0.5 } },
    { title: 'Learn from the miss', body: 'With the same water and waves, raising the orange weight from 0.5× to 1× brings the prediction to 8. Training uses errors like this across many examples to adjust weights.', state: { feet: 4, weight: 1 } }
  ],
  metrics(state) {
    const { push, score } = predict(state)
    return [['Extra-push signal', push.toFixed(2)], ['Predicted rating', score.toFixed(1) + ' / 10']]
  },
  insight(state) {
    const { push, ride, score } = predict(state)
    if (push === 0) return 'The extra-push neuron sends zero. Only the base-ride path contributes, so changing the orange weight leaves the rating at ' + score.toFixed(1) + ' out of 10.'
    return 'The base-ride path supplies ' + (8 * ride).toFixed(1) + ' points. The orange link adds ' + (8 * push * Number(state.weight)).toFixed(1) + ', bringing the rating to ' + score.toFixed(1) + ' out of 10.'
  },
  draw(scene, state, time) {
    const { wave, smooth, push, ride, score } = predict(state)
    const w = Number(state.weight)
    const compact = scene.width < 520
    // Both inputs arrive before the middle layer sends its computed response.
    const cycle = (time * .34 + .15) % 1
    const inbound = cycle / .41, outbound = (cycle - .51) / .39
    const pulse = center => Math.max(0, 1 - Math.abs(cycle - center) / .12)
    signal(scene, paths[0], 1, wave, purple, inbound)
    signal(scene, paths[1], 1, smooth, purple, inbound)
    signal(scene, paths[2], .5, wave, purple, inbound)
    signal(scene, paths[3], 1, smooth, purple, inbound)
    signal(scene, paths[4], w, push, amber, outbound)
    signal(scene, paths[5], 1, ride, '#BBBBD0', outbound)
    neuron(scene, input[0], wave, purple, 'Waves', Number(state.feet) + ' ft', compact, pulse(.05))
    neuron(scene, input[1], smooth, purple, compact ? 'Smoothness' : 'Water smoothness', '0.50', compact, pulse(.05))
    neuron(scene, hidden[0], push, amber, 'Extra push', push.toFixed(2), compact, pulse(.46))
    neuron(scene, hidden[1], ride, amber, 'Base ride', ride.toFixed(2), compact, pulse(.46))
    neuron(scene, output, score / 10, mint, 'Surf rating', score.toFixed(1) + ' / 10', compact, pulse(.94))
    if (!compact) scene.label([1.51, 0.99, 0.2], 'Weight ' + w.toFixed(1) + '×', {size:12,color:'#FFD6B5',background:'#322A32'})
  }
}
