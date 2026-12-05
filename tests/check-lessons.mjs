import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { chapters, labs as journey } from '../docs/course.js';
import { resnet, attention } from '../docs/labs/early.js';
import { diffusion, lora } from '../docs/labs/later.js';

const directory = new URL('../docs/labs/', import.meta.url);
const files = (await readdir(directory)).filter(name => name.endsWith('.js'));
const lessons = [];
for (const name of files) {
  const module = await import(new URL(name, directory));
  lessons.push(...Object.values(module).filter(value => value?.controls && value?.guide));
}

assert.equal(new Set(lessons.map(lab => lab.id)).size, lessons.length);
assert.equal(lessons.length, 12, 'Expected twelve distinct course lessons');
assert.equal(chapters.length, 4);
assert.deepEqual(journey.map(lab => lab.id).sort(), lessons.map(lab => lab.id).sort());
let examples = 0;
for (const lab of lessons) {
  assert.equal(lab.guide.length, 3, lab.id + ' needs three walkthrough stops');
  for (const stop of lab.guide) {
    const title = lab.id + ' / ' + stop.title;
    assert.deepEqual(Object.keys(stop.state).sort(), lab.controls.map(c => c.key).sort(), title);
    for (const c of lab.controls) {
      const v = stop.state[c.key];
      if (c.type === 'range') {
        assert.ok(Number.isFinite(v) && v >= c.min && v <= c.max, title);
        const index = (v - c.min) / c.step;
        assert.ok(Math.abs(index - Math.round(index)) < 1e-7, title + ' slider step');
      } else {
        assert.ok(c.options.some(([choice]) => String(choice) === String(v)), title);
      }
    }
    const readings = lab.metrics(stop.state);
    assert.ok(readings.length > 0, title);
    for (const [label, value] of readings) {
      assert.ok(label && String(value).trim().length, title);
      assert.doesNotMatch(String(value), /NaN|Infinity|undefined/, title);
    }
    assert.ok(lab.insight(stop.state).trim(), title);
    examples += 1;
  }
}

// Read the same results that appear beside each scene.
const numberAt = (lab, state, i) => Number.parseFloat(lab.metrics(state)[i][1]);
const byId = Object.fromEntries(lessons.map(lab => [lab.id, lab]));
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
console.log(`Checked ${lessons.length} lessons, ${examples} walkthrough states and numerical examples.`);
