import assert from 'node:assert/strict';
import { labs, coreLabs, chapters, chapterFor, bridges } from '../docs/course.js';
import { families } from '../docs/families.js';
import { resnet, attention } from '../docs/labs/early.js';
import { diffusion, lora } from '../docs/labs/later.js';

const groups = [
  ['network', 'resnet', 'tokens'],
  ['attention', 'transformer', 'bert'],
  ['training', 'scaling', 'gpt3'],
  ['lora', 'rlhf', 'diffusion'],
  ['families', 'data', 'neuron', 'backprop', 'generation', 'vision', 'multimodal']
];
assert.deepEqual(chapters.map(group => group.lessons.map(lab => lab.id)), groups);
assert.deepEqual(coreLabs.map(lab => lab.id), groups.slice(0, 4).flat());
assert.deepEqual(labs.map(lab => lab.id), groups.flat());
chapters.forEach((group, index) => {
  for (const lab of group.lessons) {
    assert.equal(chapterFor(lab), index);
    assert.ok(bridges[lab.id]?.trim(), 'Missing introduction for ' + lab.id);
  }
});
const lessons = labs;

// Exercise the coordinates passed to the 3D renderer in compact and wide layouts.
function checkGeometry(lab, state, width) {
  let points = 0;
  let textures = 0;
  function point(p) {
    assert.ok(p.length === 3 && p.every(Number.isFinite), lab.id + ' scene coordinate');
    points++;
  }
  const scene = {
    width,
    imageQuad(corners, _image, options = {}) {
      textures++;
      assert.equal(corners.length, 4);
      corners.forEach(point);
      if (options.srcRect) {
        const [u,v,w,h] = options.srcRect;
        assert.ok(u >= 0 && v >= 0 && w > 0 && h > 0 && u+w <= 1.000001 && v+h <= 1.000001);
      }
    },
    label(position, text) {
      point(position);
      assert.ok(String(text).trim(), lab.id + ' empty label');
    },
    sphere(center, radius) {
      point(center);
      assert.ok(Number.isFinite(radius) && radius >= 0, lab.id + ' sphere radius');
    },
    box(center, dimensions) { point(center); point(dimensions); },
    line(path) { path.forEach(point); },
    poly(path) { path.forEach(point); }
  };
  lab.draw(scene, state, 1);
  assert.ok(points > 0, lab.id + ' should draw geometry');
  if (lab.id === 'vision') assert.ok(textures, 'Vision scenes should place the surf print in 3D');
}

let examples = 0;
for (const lab of lessons) {
  assert.ok(lab.guide.length >= 2, lab.id + ' needs multiple film frames');
  const textFields = ['short', 'title', 'paper', 'authors', 'sceneTitle', 'description',
                      'experiment', 'formula', 'formulaNote', 'question', 'answer'];
  for (const field of textFields) {
    assert.ok(typeof lab[field] === 'string' && lab[field].trim(), lab.id + ' missing ' + field);
  }
  assert.ok(Number.isInteger(lab.year));
  assert.ok(lab.legend.length && Array.isArray(lab.controls));
  assert.ok(lab.sourceUrl || lab.arxiv, lab.id + ' needs its source');
  assert.equal(new URL(lab.sourceUrl || 'https://arxiv.org/abs/' + lab.arxiv).protocol, 'https:');
  const controls = lab.controls || [];
  for (const stop of lab.guide) {
    const title = lab.id + ' / ' + stop.title;
    assert.ok(stop.title && stop.body && stop.state, title);
    for (const c of controls) {
      const v = stop.state[c.key];
      if (c.type === 'range') {
        assert.ok(Number.isFinite(v) && v >= c.min && v <= c.max, title);
        const index = (v - c.min) / c.step;
        assert.ok(Math.abs(index - Math.round(index)) < 1e-7, title + ' slider step');
      } else {
        assert.ok(c.options.some(([choice]) => String(choice) === String(v)), title);
      }
    }
    const readings = lab.metrics?.(stop.state) ?? [];
    for (const [label, value] of readings) {
      assert.ok(label && String(value).trim().length, title);
      assert.doesNotMatch(String(value), /NaN|Infinity|undefined/, title);
    }
    if (lab.insight) assert.ok(lab.insight(stop.state).trim(), title);
    for (const width of [320, 390, 1000]) checkGeometry(lab, stop.state, width);
    examples += 1;
  }
}

// Read the same results that appear beside each scene.
const numberAt = (lab, state, i) => Number.parseFloat(lab.metrics(state)[i][1]);
const byId = Object.fromEntries(lessons.map(lab => [lab.id, lab]));
assert.deepEqual(families.map(f => f.code), ['LLM', 'SLM', 'LVM', 'VLM', 'World']);
assert.deepEqual(byId.families.guide.map(stop => stop.state.familyIndex), [0, 1, 2, 3, 4]);
assert.equal(byId.data.metrics({view: 'check'})[1][1], 'choppy');
assert.equal(numberAt(byId.neuron, {wave: 2, wind: 4}, 1), 0);
assert.equal(numberAt(byId.neuron, {wave: 3, wind: 4}, 1), 1);
assert.equal(numberAt(byId.backprop, {phase: 'update', pace: 'medium'}, 1), 6);
assert.equal(byId.generation.metrics({position: 2})[0][1], 'sand');
// Mean RGB of the second square in the surf print's second row.
assert.equal(byId.vision.metrics({stage: 'photo', patch: 6})[1][1], '84 · 99 · 83');
assert.ok(numberAt(byId.multimodal, {view: 'space', caption: 'surf'}, 1)
        > numberAt(byId.multimodal, {view: 'space', caption: 'paddle'}, 1));
assert.equal(numberAt(byId.network, { feet: 4, weight: 0.5 }, 1), 6);
assert.equal(numberAt(byId.network, { feet: 4, weight: 1 }, 1), 8);
assert.deepEqual(byId.tokens.metrics({ word: 'surfboard', index: '2' }),
                 byId.tokens.metrics({ word: 'skateboard', index: '2' }));
assert.ok(numberAt(byId.training, { context: 'breakfast', steps: 3 }, 0)
        < numberAt(byId.training, { context: 'breakfast', steps: 0 }, 0));
assert.equal(numberAt(byId.transformer, { position: '1', view: 'attend' }, 0), 2);
assert.equal(numberAt(resnet, { skip: 'on', gain: 0 }, 1), 1);
assert.equal(numberAt(resnet, { skip: 'off', gain: 0 }, 1), 0);
assert.equal(numberAt(resnet, { skip: 'on', gain: 0.65 }, 1), 1.65);
assert.ok(numberAt(attention, { query: 'rides', temperature: 0.45 }, 0)
        > numberAt(attention, { query: 'rides', temperature: 3 }, 0));
assert.equal(numberAt(byId.bert, { context: 'left', ending: 'desk' }, 1), 33);
assert.equal(numberAt(byId.bert, { context: 'both', ending: 'desk' }, 1), 80);
assert.ok(numberAt(byId.scaling, { params: 9, tokens: 10 }, 0)
        < numberAt(byId.scaling, { params: 9, tokens: 8 }, 0));
assert.equal(numberAt(byId.gpt3, { task: 'double', shots: 2 }, 0), 1);
assert.equal(numberAt(byId.gpt3, { task: 'double', shots: 2 }, 1), 8);
assert.ok(numberAt(byId.rlhf, { preference: 'words', beta: 3 }, 0)
        < numberAt(byId.rlhf, { preference: 'words', beta: 0.4 }, 0));
assert.equal(numberAt(lora, { rank: 4, view: 'update' }, 1), 0);
for (const seed of ['19', '42', '73']) {
  assert.equal(numberAt(diffusion, { step: 32, seed }, 1), 0);
}
console.log(`Checked ${coreLabs.length} core lessons, ${labs.length-coreLabs.length} comparison and additional studies, and ${examples} guided settings at three scene widths.`);
