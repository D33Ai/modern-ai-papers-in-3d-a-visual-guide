import assert from 'node:assert/strict';
import { labs, slides, archiveLabs, story } from '../docs/course.js';
import { families } from '../docs/families.js';
import { resnet, attention } from '../docs/labs/early.js';
import { diffusion, lora } from '../docs/labs/later.js';

const order = ['data', 'neuron', 'network', 'backprop', 'tokens', 'attention', 'transformer',
               'training', 'gpt3', 'vision', 'multimodal', 'rlhf'];
const archivedIds = ['resnet', 'bert', 'scaling', 'lora', 'diffusion', 'fewshot'];
assert.deepEqual(labs.map(lab => lab.id), order);
assert.deepEqual(archiveLabs.map(lab => lab.id).sort(), archivedIds.sort());
assert.deepEqual(slides.map(lab => lab.id), [...order, 'families']);
for (const lab of slides) {
  const {name, title, intro, source} = story[lab.id];
  assert.ok([name, title, intro, source].every(text => text?.trim()), lab.id + ' missing narration');
}
const lessons = [...slides, ...archiveLabs];
assert.equal(new Set(lessons.map(lab => lab.id)).size, lessons.length);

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
  assert.ok(lab.paper && (lab.sourceUrl || lab.arxiv), lab.id + ' needs its source');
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
assert.equal(byId.gpt3.metrics({position: 2})[0][1], 'sand');
// Mean RGB of the second square in the surf print's second row.
assert.equal(byId.vision.metrics({stage: 'photo', patch: 6})[1][1], '84 · 99 · 83');
assert.ok(numberAt(byId.multimodal, {view: 'space', caption: 'surf'}, 1)
        > numberAt(byId.multimodal, {view: 'space', caption: 'paddle'}, 1));
assert.equal(numberAt(byId.network, { feet: 4, weight: 0.5 }, 1), 6);
assert.equal(numberAt(byId.network, { feet: 4, weight: 1 }, 1), 8);
assert.deepEqual(byId.tokens.metrics({ word: 'surfboard', index: '2' }),
                 byId.tokens.metrics({ word: 'skateboard', index: '2' }));
assert.ok(numberAt(byId.training, { context: 'offshore', steps: 3 }, 0)
        < numberAt(byId.training, { context: 'offshore', steps: 0 }, 0));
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
assert.equal(numberAt(byId.fewshot, { task: 'double', shots: 2 }, 0), 1);
assert.equal(numberAt(byId.fewshot, { task: 'double', shots: 2 }, 1), 8);
assert.ok(numberAt(byId.rlhf, { preference: 'words', beta: 3 }, 0)
        < numberAt(byId.rlhf, { preference: 'words', beta: 0.4 }, 0));
assert.equal(numberAt(lora, { rank: 4, view: 'update' }, 1), 0);
for (const seed of ['19', '42', '73']) {
  assert.equal(numberAt(diffusion, { step: 32, seed }, 1), 0);
}
console.log(`Checked ${labs.length} main scenes, ${archiveLabs.length} original study links and ${examples} guided settings at three scene widths.`);
