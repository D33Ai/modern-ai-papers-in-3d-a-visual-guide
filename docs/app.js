import { Stage } from './engine.js';
import { archiveLabs, slides, story } from './course.js';
import { mountFamilies, updateFamily } from './families.js';

const el = id => document.getElementById(id);
const stage = new Stage(el('stage'));
const all = [...slides, ...archiveLabs];
const byId = new Map(all.map(lab => [lab.id, lab]));
const two = value => String(value).padStart(2, '0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const names = lab => story[lab.id]?.name || lab.short;
const paperUrl = lab => lab.sourceUrl || 'https://arxiv.org/abs/' + lab.arxiv;
const select = el('slide-select');
const run = el('run');
const compare = el('compare-panel');
let lab = slides[0], stopIndex = 0;
let running = false, finished = false, inView = true, comparisonMounted = false;
let seconds = 0, lastTime = null, frame = null, lastPaint = -Infinity;

function chapterLink(chapter) {
  const link = document.createElement('a');
  link.href = '#' + chapter.id;
  link.textContent = names(chapter) + ' · ' + chapter.paper;
  return link;
}

function populateIndex() {
  for (const [label, group] of [['The exhibition',slides],['Additional paper studies',archiveLabs]]) {
    const options = document.createElement('optgroup');
    options.label = label;
    group.forEach((chapter,i) => {
      options.append(new Option((group === slides ? two(i+1) + ' · ' : '') + names(chapter),chapter.id));
    });
    select.append(options);
    const heading = document.createElement('h3');
    heading.textContent = label;
    const list = document.createElement('ol');
    for (const chapter of group) {
      const row = document.createElement('li');
      row.append(chapterLink(chapter));
      list.append(row);
    }
    el('archive-links').append(heading,list);
  }
  const github = document.createElement('a');
  github.href = 'https://github.com/D33Ai/modern-ai-papers-in-3d-a-visual-guide';
  github.textContent = 'Source code on GitHub';
  el('archive-links').append(github);
}

function activeStop() { return lab.guide[stopIndex]; }
function duration() { return Math.max(4.4, activeStop().body.split(/\s+/).length / 4.5); }

function showTransport() {
  run.textContent = running ? 'Pause' : 'Run';
  run.setAttribute('aria-pressed', String(running));
  run.title = running ? 'Pause this scene' : finished ? 'Run this scene again' : 'Run this scene';
  const final = lab.id === 'families';
  el('next').title = final ? 'Return to training data' : 'Next scene';
}
function showReadout(state) {
  const readings = lab.metrics?.(state) || [];
  let label;
  if (lab.id === 'data' && stopIndex < 2) label = 'Surf photograph and log · Drag to rotate';
  else if (lab.id === 'families') label = ['Language / text','Small language model / text','Vision / pixel mask','Vision + language / answer','World model / possible next state'][state.familyIndex];
  else if (lab.id === 'training') label = 'Update ' + state.steps + ' / 30 · “Clean” ' + lab.metrics(state)[1][1].split(' · ').at(-1);
  else label = readings.slice(0,2).map(([name,value]) => name + ' · ' + value).join('     /     ');
  const text = label || lab.sceneTitle || names(lab);
  if (el('figure-label').textContent !== text) el('figure-label').textContent = text;
}
function setStop(index) {
  stopIndex = index;
  seconds = 0;
  const stop = activeStop();
  el('step-count').textContent = two(index+1) + ' / ' + two(lab.guide.length);
  el('caption-title').textContent = stop.title;
  el('caption-body').textContent = stop.body;
  if (lab.id === 'families') updateFamily(compare,stop.state);
  showReadout(stop.state);
  stage.invalidate();
}
function currentState() {
  const state = {...activeStop().state};
  // These labs expose true numeric updates between the narrative checkpoints.
  const seq = lab.sequence;
  const key = seq?.key;
  const next = lab.guide[stopIndex+1];
  if (key && next && typeof state[key] === 'number' && typeof next.state[key] === 'number') {
    const fraction = Math.min(1, Math.max(0,(seconds / duration() - .30) / .68));
    state[key] = Math.round(state[key] + (next.state[key]-state[key]) * fraction);
  }
  state._reveal = reduced.matches || (stopIndex === 0 && !running) ? 1 : Math.min(1, seconds/.85);
  return state;
}
function queue() {
  if (frame === null && !document.hidden && inView) frame = requestAnimationFrame(paint);
}
function paint(now) {
  frame = null;
  if (document.hidden || !inView) { lastTime = null; return; }
  if (running && lastTime !== null) seconds += Math.max(0,(now-lastTime)/1000);
  lastTime = now;
  if (running && seconds >= duration()) {
    if (stopIndex+1 < lab.guide.length) setStop(stopIndex+1);
    else {
      running = false;
      finished = true;
      seconds = duration();
      showTransport();
      stage.invalidate();
    }
  }
  if (stage.dirty || now-lastPaint >= (reduced.matches ? 120 : 1000/30)) {
    const state = currentState();
    if (lab.sequence) showReadout(state);
    stage.render(lab.draw,state,reduced.matches ? 0 : seconds);
    lastPaint = now;
  }
  if (running) queue();
}
stage.requestRender = queue;
function runScene() {
  if (finished) { finished = false; setStop(0); }
  running = !running;
  lastTime = null;
  showTransport();
  stage.invalidate();
}

function pick(chapter) {
  lab = chapter;
  running = false; finished = false; lastTime = null; lastPaint = -Infinity;
  const i = slides.indexOf(lab), copy = story[lab.id];
  el('slide-count').textContent = i >= 0 ? two(i+1) + ' / ' + two(slides.length) + '     ' + names(lab) : 'Reading list     ' + names(lab);
  el('chapter-title').textContent = copy?.title || lab.title;
  el('chapter-intro').textContent = copy?.intro || lab.description;
  const attribution = lab.authors + ' · ' + lab.year;
  el('paper-title').textContent = lab.paper + ' · ' + lab.year;
  el('paper-link').href = paperUrl(lab);
  el('paper-link').title = attribution;
  el('paper-note').textContent = copy?.source || lab.formulaNote || attribution;
  el('stage').setAttribute('aria-label',names(lab) + ', 3D exhibit. Drag or use arrow keys to rotate. Use plus and minus to zoom, Home to reset.');
  select.value = lab.id;
  document.title = names(lab) + ' · Modern AI · D33';
  compare.hidden = lab.id !== 'families';
  if (!compare.hidden && !comparisonMounted) { mountFamilies(compare); comparisonMounted = true; }
  el('archive').open = false;
  setStop(0);
  showTransport();
  stage.reset();
  queue();
}
function go(id) {
  const chapter = byId.get(id) || slides[0];
  if (location.hash !== '#' + chapter.id) history.pushState(null,'','#' + chapter.id);
  pick(chapter);
  window.scrollTo({top:0,behavior:'instant'});
}
function fromLocation() {
  pick(byId.get(location.hash.slice(1)) || slides[0]);
}
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  const main = el('exhibit');
  main.focus({preventScroll:true});
  main.scrollIntoView({block:'start'});
});
run.onclick = runScene;
el('next').onclick = () => {
  const i = slides.indexOf(lab);
  if (i >= 0) go(slides[(i+1)%slides.length].id);
  else go((archiveLabs[archiveLabs.indexOf(lab)+1] || slides[0]).id);
};
select.onchange = () => go(select.value);
window.addEventListener('hashchange',fromLocation);
el('archive-links').addEventListener('click', event => {
  const a = event.target.closest('a[href^="#"]');
  if (!a || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault(); go(a.hash.slice(1));
  el('chapter-title').setAttribute('tabindex','-1');
  el('chapter-title').focus({preventScroll:true});
});
document.addEventListener('visibilitychange',() => {lastTime = null; queue();});
if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting; lastTime = null; queue();
}).observe(el('stage-wrap'));
reduced.addEventListener?.('change',()=>stage.invalidate());
populateIndex();
fromLocation();
