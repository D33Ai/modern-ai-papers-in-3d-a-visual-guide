const lilac = '#A99AFF';
const coral = '#FF966C';
const mint = '#72D8CC';
const ink = '#D9D5EA';
const muted = '#8992AB';
const inactive = '#41475D';

const softWhite = '#F6F3FF';
const labelStyle = { color: ink, size: 13, fontFamily: 'Inter, system-ui, sans-serif', weight: 600 };

function pathPulse(scene, points, time, color) {
  const scaled = ((time % 1) + 1) % 1 * (points.length - 1);
  const segment = Math.floor(scaled);
  const position = points[segment].map((v, i) => v + (points[segment + 1][i] - v) * (scaled - segment));
  scene.sphere(position, 0.083, color, { glow: 5 });
}

function beam(scene, from, to, dip, color, time, active) {
  const path = Array.from({ length: 21 }, (_, i) => {
    const f = i / 20;
    const p = from.map((v, k) => v + f * (to[k] - v));
    p[1] += Math.sin(Math.PI * f) * dip;
    return p;
  });
  scene.line(path, color, active ? 1.9 : 1.15, { dashed: !active, arrowEnd: active, arrowSize: 5 });
  if (active) pathPulse(scene, path, time, color);
}

function frustum(scene, center, lowR, highR, height, color, cap = color) {
  const [x, y, z] = center;
  const n = 16;
  const ring = (r, level) => Array.from({ length: n }, (_, i) => {
    const angle = Math.PI * 2 * i / n;
    return [x + r * Math.cos(angle), y + level, z + r * Math.sin(angle)];
  });
  const low = ring(lowR, 0);
  const high = ring(highR, height);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const light = 0.78 + 0.18 * Math.cos(i / n * 2 * Math.PI - 1.4);
    const shade = [1, 3, 5].map(k => Math.round(parseInt(color.slice(k, k + 2), 16) * light).toString(16).padStart(2, '0')).join('');
    scene.poly([low[i], low[j], high[j], high[i]], '#' + shade, { edge: false });
  }
  scene.poly(low, color, { edge: false });
  scene.poly(high, cap, { edge: false });
}

function moon(scene, x, y, z, color) {
  const frame = (t, inner, depth) => {
    const a = Math.PI * t;
    const u = -(inner ? 0.035 : 0.45) * Math.sin(a);
    const v = -0.39 * Math.cos(a);
    return [x + (u * 0.94 - v * 0.34) + 0.12, y + 0.42 + (u * 0.34 + v * 0.94), z + depth];
  };
  for (let i = 0; i < 14; i++) {
    const a = i / 14, b = (i + 1) / 14;
    for (const depth of [-0.10, 0.1]) {
      scene.poly([frame(a, false, depth), frame(b, false, depth), frame(b, true, depth), frame(a, true, depth)], color, { edge: false });
    }
    for (const inside of [false, true]) {
      scene.poly([frame(a, inside, -0.1), frame(b, inside, -0.1), frame(b, inside, 0.1), frame(a, inside, 0.1)], '#777D98', { edge: false });
    }
  }
}

function wordObject(scene, word, x, y, z, color) {
  if (word === 'lamp') {
    frustum(scene, [x, y, z], 0.27, 0.23, 0.075, color);
    frustum(scene, [x, y + 0.075, z], 0.055, 0.055, 0.34, color);
    frustum(scene, [x, y + 0.41, z], 0.41, 0.20, 0.37, color);
  } else if (word === 'moon') {
    moon(scene, x, y, z, color);
  } else {
    frustum(scene, [x, y + 0.01, z], 0.12, 0.12, 0.41, color);
    frustum(scene, [x, y + 0.42, z], 0.13, 0.25, 0.24, color);
    frustum(scene, [x, y + 0.66, z], 0.25, 0.25, 0.08, color, softWhite);
    scene.box([x, y + 0.28, z + 0.11], [0.07, 0.13, 0.025], '#455164');
  }
}

const contexts = {
  desk: { words: 'my desk', winner: 0 },
  sky: { words: 'the sky', winner: 1 },
  cave: { words: 'the cave', winner: 2 }
};
const candidates = ['lamp', 'moon', 'torch'];

function wordProbabilities(state) {
  const winner = contexts[state.ending].winner;
  const weights = candidates.map((_, i) => state.context === 'both' && i === winner ? 8 : 1);
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map(w => w / sum);
}

export const bert = {
  id: 'bert', short: 'BERT', title: 'Bidirectional context', year: 2018,
  paper: 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding',
  authors: 'Jacob Devlin et al.', arxiv: '1810.04805',
  description: 'With “A bright ___” you might guess lamp, moon, or torch. BERT learned to fill gaps in text by reading the words before and after each gap.',
  experiment: 'Hide the ending and predict which bars will tie. Reveal “lit my desk,” then try “lit the sky.”',
  formula: 'Word share = its weight ÷ total weight',
  formulaNote: 'Each word starts with one vote. A matching clue raises its total to eight, giving it eight out of ten votes. Real BERT learned how to weigh clues by practicing on text.',
  question: 'If the first two words stay the same, what can move the tallest bar?',
  answer: 'The ending. “Lit my desk” favors a lamp, while “lit the sky” favors the moon. Reading in both directions lets the same blank take different meanings.',
  sceneTitle: 'What fills the gap?',
  legend: [['Visible words', lilac], ['Blank', coral], ['Best guess', mint], ['Before the clue', '#B8B6D1']],
  guide: [
    { title: 'Cover the ending', body: 'Read “A bright ___.” The three bars are level because these first words fit every choice.', state: { context: 'left', ending: 'desk' } },
    { title: 'Reveal the desk', body: 'Follow “lit my desk” back to the blank. The lamp now gets eight of ten votes. Its tower rises above the dashed mark that shows where all three started.', state: { context: 'both', ending: 'desk' } },
    { title: 'Change one clue', body: 'Keep “A bright” and replace the desk with the sky. Watch the tall bar move to the moon.', state: { context: 'both', ending: 'sky' } }
  ],
  controls: [
    { key: 'context', label: 'Visible context', type: 'select', options: [['both', 'Both sides'], ['left', 'Left side only']], value: 'both' },
    { key: 'ending', label: 'Sentence ending', type: 'select', options: [['desk', 'lit my desk'], ['sky', 'lit the sky'], ['cave', 'lit the cave']], value: 'desk' }
  ],
  metrics(state) {
    const p = wordProbabilities(state);
    return [['Prediction', state.context === 'both' ? candidates[contexts[state.ending].winner] : 'Three-way tie'], ['Top share', Math.round(100 * Math.max(...p)) + '%']];
  },
  insight(state) {
    const ending = contexts[state.ending];
    return state.context === 'both'
      ? '“A bright ' + candidates[ending.winner] + ' lit ' + ending.words + '.” The green tower gets 8 of 10 votes from the toy scorer.'
      : '“A bright ___” could fit a lamp, a moon, or a torch. Each tower gets one of three votes while the ending is hidden.';
  },
  draw(scene, state, time) {
    const both = state.context === 'both';
    const small = scene.width < 500;
    const ending = contexts[state.ending];
    const t = time * 0.47;
    const backZ = -1.46;
    const wordTiles = [
      { x: -3.22, w: 2.38, text: 'A bright', color: lilac },
      { x: -0.15, w: 1.52, text: '[ ? ]', color: coral },
      { x: 3.10, w: 2.64, text: both ? 'lit ' + ending.words : small ? 'hidden' : 'ending hidden', color: both ? lilac : inactive }
    ];
    wordTiles.forEach(({ x, w, text, color }, i) => {
      scene.box([x, 1.37, backZ], [w, 0.65, 0.5], i === 1 ? '#944C45' : i === 2 && !both ? '#333849' : '#544E78', { stroke: color });
      scene.box([x, 1.07, backZ + 0.25], [w, 0.062, 0.04], color);
      scene.label([x, 1.42, backZ + 0.29], text, { ...labelStyle, size: small ? 11 : 14, color: i === 2 && !both ? '#B4B5C3' : softWhite });
    });
    beam(scene, [-2.02, 1.5, backZ], [-0.93, 1.5, backZ], 0.30, lilac, t, true);
    beam(scene, [1.76, 1.5, backZ], [0.62, 1.5, backZ], 0.30, both ? lilac : inactive, t, both);
    const base = -1.72, totalHeight = 1.49;
    wordProbabilities(state).forEach((share, i) => {
      const x = (i - 1) * 2.83;
      const z = 1.12;
      const selected = both && i === ending.winner;
      const objectColor = selected ? '#B1FAEB' : '#B4BEDA';
      const rowColor = selected ? mint : '#929CBC';
      const fillHeight = totalHeight * share;
      const unit = totalHeight / 10;
      const votePath = [[-0.15, 1.02, backZ], [-0.15, 0.40, backZ], [x, base+fillHeight, z-0.52]];
      scene.line(votePath, selected ? '#77CCC0' : '#647086', 0.9+share*2.5);
      pathPulse(scene,votePath,t+i*0.18,selected?mint:'#B6BBD5');
      scene.box([x, base - 0.05, z], [1.57, 0.12, 1.14], '#3E475F', { stroke: rowColor });
      for (let floor = 0; floor * unit < fillHeight - 1e-8; ++floor) {
        const size = Math.min(unit, fillHeight - floor * unit);
        scene.box([x, base + 0.015 + floor * unit + size / 2, z], [1.27, Math.max(0.014, size - 0.014), 0.83], rowColor, { edge: false });
      }
      wordObject(scene, candidates[i], x, base + fillHeight + 0.03, z, objectColor);
      const tie = base+totalHeight/3;
      scene.line([[x-0.75,tie,z+0.50],[x+0.75,tie,z+0.50]],'#B8B6D1',1.2,{dashed:[3,3],alpha:0.85});
      scene.label([x, base - 0.23, z + 0.68], candidates[i] + (small?' ':' · ') + Math.round(share * 100) + '%', { ...labelStyle, color: selected ? '#ACF2E5' : ink, size: small?11:13 });
    });
  }
};

// Eq. 1.5 with the simultaneous-fit coefficients in Table 2 of Kaplan et al.
function fittedLoss(n, d) {
  return ((6.4e13 / n) ** (0.076 / 0.103) + 1.8e13 / d) ** 0.103;
}

function magnitude(exponent) {
  const value = 10 ** Number(exponent);
  const unit = value >= 1e9 ? 1e9 : 1e6;
  return Number((value / unit).toFixed(1)) + (unit === 1e9 ? 'B' : 'M');
}

const minLoss = fittedLoss(1e9, 1e10);
const maxLoss = fittedLoss(1e7, 1e8);

const plotFloor = -1.80;
function surfacePoint(nLog, dLog, lift = 0) {
  const loss = fittedLoss(10 ** nLog, 10 ** dLog);
  return [(nLog - 8) * 3.15, -1.44 + 3.24 * (loss - minLoss) / (maxLoss - minLoss) + lift, (dLog - 9) * 2.12];
}

function surfaceLine(axis, fixed) {
  return Array.from({ length: 33 }, (_, i) => axis === 'n'
    ? surfacePoint(7 + i / 16, fixed, 0.035)
    : surfacePoint(fixed, 8 + i / 16, 0.035));
}

// Cache the fixed fitted surface. Only the movable slice and probe change on a frame.
const mesh = [];
const contourLines = [];
const meshResolution = 18;
for (let i = 0; i < meshResolution; ++i) {
  for (let j = 0; j < meshResolution; ++j) {
    const stride = 2 / meshResolution;
    const a = 7 + i * stride;
    const b = 8 + j * stride;
    const corners = [surfacePoint(a, b), surfacePoint(a + stride, b), surfacePoint(a + stride, b + stride), surfacePoint(a, b + stride)];
    const height = (corners[0][1] + 1.44) / 3.24;
    const brightness = 0.1 + 0.90 * height;
    const color = [Math.round(49 + 91 * brightness), Math.round(52 + 52 * brightness), Math.round(94 + 82 * brightness)]
      .map(n => n.toString(16).padStart(2, '0')).join('');
    mesh.push([corners, '#' + color]);
    for (const level of [2.6, 2.8, 3.0, 3.2, 3.4, 3.6]) {
      const y = -1.44 + 3.24 * (level - minLoss) / (maxLoss - minLoss);
      const ends = [];
      for (let k = 0; k < 4; k++) {
        const first = corners[k], second = corners[(k + 1) % 4];
        if ((first[1] < y) === (second[1] < y)) continue;
        const u = (y - first[1]) / (second[1] - first[1]);
        ends.push([first[0] + u * (second[0]-first[0]), y + 0.055, first[2] + u * (second[2]-first[2])]);
      }
      if (ends.length === 2) contourLines.push(ends);
    }
  }
}
const baseGrid = Array.from({ length: 8 }, (_, i) => [
  surfaceLine('d', 7 + 2 * i / 7), surfaceLine('n', 8 + 2 * i / 7)
]).flat();

function scaleValues(state) {
  const n = 10 ** Number(state.params);
  const d = 10 ** Number(state.tokens);
  return { n, d, current: fittedLoss(n, d) };
}

export const scaling = {
  id: 'scaling', short: 'Scaling', title: 'Scaling laws', year: 2020,
  paper: 'Scaling Laws for Neural Language Models', authors: 'Jared Kaplan et al.', arxiv: '2001.08361',
  description: 'A bigger language model can make better guesses about the next word. So can more training text. This surface shows how much each change helped in the paper’s experiments.',
  experiment: 'Start with 100M tokens and slide model size to 1B. Keep that model and add more text. Which change takes the orange point farther downhill?',
  formula: 'L = [(Nᴄ / N)^(a / b) + Dᴄ / D]^b',
  formulaNote: 'N is model size and D is the amount of text. The other letters are constants fitted to training runs in Table 2. Loss measures how surprised the model was by the words that came next. A nat is the unit used here. Lower means better predictions.',
  question: 'If the model is already large, where might the next improvement come from?',
  answer: 'Follow the steepest downhill direction. With a large model and little text, the surface is almost flat as model size grows. More text still makes the loss drop.',
  sceneTitle: 'Find the downhill direction',
  legend: [['Same model size', '#DBBBF8'], ['Your model', coral], ['Same dataset', mint]],
  guide: [
    { title: 'Start small', body: 'The orange point starts near the high end of the surface. Its height is the prediction loss fitted in the paper.', state: { params: 7, tokens: 8 } },
    { title: 'Grow only the model', body: 'Make the model 100 times larger and keep the same small dataset. The green slice levels off near 3.48 nats.', state: { params: 9, tokens: 8 } },
    { title: 'Give it more text', body: 'Follow the lilac line. The model stays the same size as its text supply grows 100 times larger. The orange point drops to about 2.42 nats.', state: { params: 9, tokens: 10 } }
  ],
  controls: [
    { key: 'params', label: 'Model parameters', type: 'range', min: 7, max: 9, step: 0.1, value: 8, format: magnitude },
    { key: 'tokens', label: 'Dataset tokens', type: 'range', min: 8, max: 10, step: 0.1, value: 9, format: magnitude }
  ],
  metrics(state) {
    const { current, n, d } = scaleValues(state);
    return [['Fitted loss', current.toFixed(2) + ' nats'], ['Loss if size doubles', fittedLoss(2 * n, d).toFixed(2) + ' nats']];
  },
  insight(state) {
    const { n, d, current } = scaleValues(state);
    const moreModel = current - fittedLoss(2 * n, d);
    const moreData = current - fittedLoss(n, 2 * d);
    return 'The orange point sits at ' + current.toFixed(2) + ' nats per token. Here, doubling ' + (moreData > moreModel ? 'the training text' : 'the model size') + ' gives the larger drop in predicted loss.';
  },
  draw(scene, state, time) {
    const n = Number(state.params), d = Number(state.tokens);
    const small = scene.width < 500;
    scene.poly([[-3.15, plotFloor, -2.12], [3.15, plotFloor, -2.12], [3.15, plotFloor, 2.12], [-3.15, plotFloor, 2.12]], '#25283B', { edge: '#616278' });
    mesh.forEach(([corners, color]) => scene.poly(corners, color, { edge: false }));
    baseGrid.forEach(path => scene.line(path, '#B2A6DE', 0.68, { opacity: 0.49 }));
    contourLines.forEach(path => scene.line(path, '#CFBDEB', 1.3, { opacity: 0.72 }));
    const slice = surfaceLine('n', d);
    for (let i = 0; i < slice.length - 1; i += 2) {
      const a = slice[i], b = slice[i + 2];
      scene.poly([a, b, [b[0], plotFloor,b[2]], [a[0], plotFloor,a[2]]], '#62D0C6', { opacity: 0.13, edge: false });
    }
    scene.line(slice, '#89E8DB', 3.0);
    // The perpendicular slice varies data at the chosen model size.
    scene.line(surfaceLine('d', n),'#DBBBF8',2.2);
    const phase = (time*0.30)%1;
    if (n>7) scene.sphere(surfacePoint(7+(n-7)*phase,d,0.088),0.065,mint,{glow:2});
    if (d>8) scene.sphere(surfacePoint(n,8+(d-8)*phase,0.088),0.065,'#EBCFFF',{glow:2});
    const point = surfacePoint(n, d, 0.115);
    const foot = [point[0], plotFloor + 0.035, point[2]];
    scene.line([foot, point], coral, 1.45, { dashed: [3, 3] });
    scene.sphere(point, 0.175, coral, { glow: 8 });
    const radius = 0.245 + Math.sin(time * 2) * 0.023;
    const ring = Array.from({ length: 29 }, (_, i) => {
      const angle = Math.PI * i / 14;
      return [point[0] + radius * Math.cos(angle), point[1] + 0.055, point[2] + radius * Math.sin(angle)];
    });
    scene.line(ring, coral, 1.45);
    scene.label(point, fittedLoss(10 ** n, 10 ** d).toFixed(2) + ' nats', { ...labelStyle, leader: true, offsetY: -20, size: small?12:14, color: '#FFD8C7', background: '#3B2C37' });
    scene.line([[-3.24, plotFloor, 2.20], [3.42, plotFloor, 2.20]], '#C0B6DE', 1.5, { arrowEnd: true, arrowSize: 7 });
    scene.line([[3.42, plotFloor, -2.35], [3.42, plotFloor, 2.20]], '#DBBBF8', 1.5, { arrowEnd: true, arrowSize: 7 });
    for (const x of [-3.15, 0, 3.15]) scene.line([[x, plotFloor, 2.20], [x, plotFloor-0.07, 2.34]], '#DBD4FA', 1.25);
    if (!small) scene.label([-2.76, plotFloor - 0.26, 2.34], '10M', { ...labelStyle, size: 12 });
    scene.label([0.05, plotFloor - 0.52, 2.31], 'Model size', { ...labelStyle, size: 12 });
    if (!small) scene.label([3.3, plotFloor - 0.25, 2.31], '1B', { ...labelStyle, size: 12 });
    scene.label([3.85, plotFloor - 0.07, -0.34], 'More text', { ...labelStyle, color: '#DBBBF8', size: 12 });
    scene.label([-3.20, 2.18, -1.76], 'Higher loss', { ...labelStyle, size: 12 });
  }
};

const rules = [
  { id: 'double', label: 'Double', f: x => 2 * x },
  { id: 'add', label: 'Add 1', f: x => x + 1 },
  { id: 'square', label: 'Square', f: x => x * x }
];

function demonstration(state) {
  const rule = rules.find(r => r.id === state.task) || rules[0];
  const examples = [1, 3].slice(0, Number(state.shots)).map(x => [x, rule.f(x)]);
  const remaining = rules.filter(r => examples.every(([x, y]) => r.f(x) === y));
  return { examples, remaining };
}

function ruleGate(scene, center, open) {
  const [x, y, z] = center;
  const outer = 0.52, inner = 0.36, depth = 0.20;
  const side = 20;
  const rim = open ? '#93E5D7' : '#73798C';
  const rear = open ? '#397B7A' : '#414657';
  const point = (i, r, offset) => {
    const angle = (i + 0.5) * Math.PI * 2 / side;
    // A slightly oblique gate lets the aperture read clearly from the default view.
    const u = r * Math.sin(angle);
    return [x + offset * 0.78 - u * 0.62, y + r * Math.cos(angle), z + offset * 0.62 + u * 0.78];
  };
  for (let i = 0; i < side; ++i) {
    const j = i + 1;
    scene.poly([point(i, outer, -depth), point(j, outer, -depth), point(j, outer, depth), point(i, outer, depth)], rear, { edge: false });
    scene.poly([point(i, inner, -depth), point(j, inner, -depth), point(j, inner, depth), point(i, inner, depth)], rear, { edge: false });
    for (const offset of [-depth, depth]) {
      scene.poly([point(i, outer, offset), point(j, outer, offset), point(j, inner, offset), point(i, inner, offset)], rim, { edge: false });
    }
  }
  if (!open) {
    scene.line([point(2, inner, depth + 0.015), point(12, inner, depth + 0.015)], '#B3AFB4', 2.15);
    scene.line([point(7, inner, depth + 0.015), point(17, inner, depth + 0.015)], '#B3AFB4', 2.15);
  }
}

export const gpt3 = {
  id: 'gpt3', short: 'GPT-3', title: 'In-context learning', year: 2020,
  paper: 'Language Models are Few-Shot Learners', authors: 'Tom B. Brown et al.', arxiv: '2005.14165',
  description: 'Show someone “1 becomes 2” and they could infer “double it” or “add one.” More examples can reveal the intended rule. GPT-3 showed that examples in a prompt can guide a model with its trained weights held fixed.',
  experiment: 'Start with zero examples in set A. Add “1 → 2,” guess which gates will stay open, then add the second example.',
  formula: 'P(answer | examples, question)',
  formulaNote: 'Read this as “the chance of an answer, given what is in the prompt.” Here each rule starts equally likely. A gate closes when its rule disagrees with an example.',
  question: 'Why is “1 → 2” insufficient to decide what happens to 4?',
  answer: 'Doubling and adding one both turn 1 into 2. For 4 they give different answers, 8 and 5. A second example such as “3 → 6” distinguishes them.',
  sceneTitle: 'Which rule fits the prompt?',
  legend: [['Prompt', lilac], ['Rule fits', mint], ['Rule fails', '#73798C']],
  guide: [
    { title: 'Ask with no examples', body: 'The question is what to do with 4. All three gates are open, so 8, 5, and 16 are still possible.', state: { task: 'double', shots: 0 } },
    { title: 'Leave two possibilities', body: 'Show “1 → 2.” The failed path stops at Square because 1 squared is 1. Follow the two green paths to see why the answer for 4 is still ambiguous.', state: { task: 'double', shots: 1 } },
    { title: 'Resolve the rule', body: 'Add “3 → 6.” Adding one would give 4, so only doubling survives and the answer for 4 is 8.', state: { task: 'double', shots: 2 } }
  ],
  controls: [
    { key: 'shots', label: 'Examples in prompt', type: 'range', min: 0, max: 2, step: 1, value: 1 },
    { key: 'task', label: 'Example set', type: 'select', options: [['double', 'Set A'], ['add', 'Set B'], ['square', 'Set C']], value: 'double' }
  ],
  metrics(state) {
    const { remaining } = demonstration(state);
    return [['Rules left', remaining.length + ' of 3'], ['Answers for 4', remaining.map(r => r.f(4)).join(' / ')]];
  },
  insight(state) {
    const { remaining, examples } = demonstration(state);
    if (!examples.length) return 'The empty prompt leaves all three gates open. Each bright answer is a possible result for 4.';
    const evidence = examples.map(([x, y]) => x + ' → ' + y).join(' and ');
    if (remaining.length > 1) return '“1 → 2” closes the square gate. Double and add one still fit, giving 8 or 5 for the same input.';
    return 'With ' + evidence + ', only the ' + remaining[0].label.toLowerCase() + ' gate stays open. Follow its lit path to ' + remaining[0].f(4) + ', the answer for 4.';
  },
  draw(scene, state, time) {
    const { remaining, examples } = demonstration(state);
    const small = scene.width < 500;
    const source = [-2.23, -0.03, 0.02];
    scene.box([-3.45, 0, -0.07], [2.32, 2.31, 0.43], '#4C4769', { stroke: '#A399CB' });
    scene.box([-3.45, 1.02, 0.16], [2.32, 0.22, 0.05], '#8578BF', { edge: false });
    scene.label([-3.45, 1.53, 0], 'Prompt', { ...labelStyle, size: 14 });
    for (let i = 0; i < 2; ++i) {
      const y = 0.53 - i * 0.73;
      const pair = examples[i];
      scene.box([-3.45, y, 0.18], [1.89, 0.54, 0.08], pair ? '#7569A2' : '#3D3A53', { stroke: pair ? lilac : '#656176' });
      if (pair) scene.label([-3.45, y + 0.06, 0.25], pair.join(' → '), { ...labelStyle, size: 14, color: softWhite });
      else scene.line([[-4.15, y, 0.245], [-2.76, y, 0.245]], '#888199', 1.0, { dashed: [3, 4] });
    }
    scene.label([-3.45, -0.82, 0.22], '4 → ?', { ...labelStyle, color: '#F2D5C8', size: 14 });
    scene.sphere(source, 0.13, lilac);
    rules.forEach((rule, i) => {
      const y = (1 - i) * 1.49;
      const z = (i - 1) * 0.50;
      const active = remaining.includes(rule);
      const gate = [0.25, y, z];
      const answer = [3.58, y, z];
      const before = [source, [-1.77, -0.03, 0.02], [-0.71, y, z], gate];
      const after = [gate, [1.58, y, z], [2.53, y, z], [3.10, y, z]];
      scene.line(before, active ? '#83CCC4' : '#697486', active ? 1.95 : 1.1, { dashed: !active });
      scene.line(after, active ? mint : inactive, active ? 2.75 : 1.2, { dashed: !active, arrowEnd: active, arrowSize: 6 });
      const progress = (time * 0.4) % 1;
      if (progress < 0.48) pathPulse(scene,before,progress/0.48,active?softWhite:'#C7B7C1');
      else if (active) pathPulse(scene,after,(progress-0.48)/0.52,softWhite);
      ruleGate(scene, gate, active);
      const failed = examples.find(([x,result])=>rule.f(x)!==result);
      const gateLabel = failed && !small ? rule.label+' · '+failed[0]+' → '+rule.f(failed[0]) : rule.label;
      scene.label([0.33, y + 0.78, z], gateLabel, { ...labelStyle, color: active ? '#B4F8EA' : '#C4BAC4', size: small?11:13 });
      scene.box(answer, [0.82, 0.65, 0.47], active ? '#945C50' : '#3B3D4D', { stroke: active ? coral : '#626475' });
      scene.label([3.58, y + 0.05, z + 0.26], String(rule.f(4)), { ...labelStyle, color: active ? '#FFF2DE' : '#A0A2B1', size: 15, weight: 700 });
    });
    scene.label([3.55, 2.27, -0.51], 'For 4', { ...labelStyle, size: 13 });
  }
};
