import { Stage } from './engine.js';
import { icon } from './icons.js';
import { labs } from './course.js';
import { editorial } from './editorial.js';
import { mountFamilies } from './families.js';

const byId = id => document.getElementById(id);
const number = n => String(n).padStart(2,'0');
const make = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = String(text);
  return el;
};
function populateIcons(parent = document) {
  parent.querySelectorAll('i[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
}
populateIcons();

const slides = [...labs.map(lab => ({ id: lab.id, name: lab.short })), { id: 'families', name: 'Model families' }];
const comparisonIndex = labs.length;
const dialog = byId('resource-dialog');
const canvas = byId('stage');
const stage = new Stage(canvas);
const states = labs.map(lab => Object.fromEntries(lab.controls.map(c => [c.key, c.value])));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const courseKey = 'neural-atlas-course-v3';
function loadProgress() {
  try { return JSON.parse(localStorage.getItem(courseKey)) || {}; }
  catch { return {}; }
}
const saved = loadProgress();
const completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter(id => labs.some(l => l.id === id)) : []);
let selected = 0;
function saveProgress() {
  try { localStorage.setItem(courseKey,JSON.stringify({completed:[...completed],last:slides[selected].id})); }
  catch { /* The course also works without persistent browser storage. */ }
}
function updateProgress() {
  const items = [...byId('deck-track').children];
  items.forEach((el,i) => {
    el.classList.toggle('current', i === selected);
    el.classList.toggle('done', completed.has(slides[i].id));
  });
  byId('deck-progress').textContent = 'Slide ' + (selected + 1) + ' of ' + slides.length + '. ' + completed.size + ' of 12 lessons complete.';
}

let playing = !reduced.matches;
let elapsed = 0;
let last = 0;
let frame = null;
let visible = true;
let expanded = false;
let guideStep = -1;
let sequenceRunning = false;
let stepClock = 0;
let familiesMounted = false;

function renderFrame(stamp) {
  frame = null;
  if (selected === comparisonIndex || document.hidden || !visible || dialog.open) { last = 0; return; }
  if (playing && !stage.dirty && last && stamp - last < 1000 / 32) { schedule(); return; }
  if (last && playing) {
    const dt = (stamp - last) / 1000;
    elapsed += Math.min(dt, 0.1);
    if (sequenceRunning) advanceSequence(dt);
  }
  last = stamp;
  stage.render(labs[selected].draw, states[selected], elapsed);
  if (playing) schedule();
}
function schedule() {
  if (frame === null && selected !== comparisonIndex && visible && !document.hidden && !dialog.open) frame = requestAnimationFrame(renderFrame);
}
stage.requestRender = schedule;
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; last = 0; schedule(); }).observe(canvas);
}
document.addEventListener('visibilitychange', () => { last = 0; schedule(); });
function showPlayback() {
  const button = byId('play');
  button.innerHTML = icon(playing ? 'pause' : 'play');
  button.append(make('span', '', playing ? 'Pause' : 'Play'));
  button.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
  byId('live-text').textContent = playing ? 'Live' : 'Paused';
  byId('live-chip').classList.toggle('paused', !playing);
}
function togglePlayback() { playing = !playing; last = 0; showPlayback(); schedule(); }
byId('play').addEventListener('click', togglePlayback);
reduced.addEventListener?.('change', e => { if (e.matches && playing) togglePlayback(); });
byId('zoom-in').onclick = () => stage.setZoom(1.18);
byId('zoom-out').onclick = () => stage.setZoom(1 / 1.18);
byId('reset-view').onclick = () => stage.reset();

function setExpanded(value) {
  expanded = value;
  byId('stage-card').classList.toggle('expanded', value);
  document.body.classList.toggle('expanded-body',value);
  const button = byId('expand');
  button.innerHTML = icon(value ? 'collapse' : 'expand');
  button.title = value ? 'Close expanded view' : 'Expand simulation';
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-expanded',String(value));
  document.querySelectorAll('.mast,.hero,.course-map,.lesson-heading,.mobile-details-nav,.side-panel,.notes-grid,.evidence-panel,.next-row,footer,.skip').forEach(el => { el.inert = value; });
  if (value) canvas.focus({preventScroll:true}); else button.focus({preventScroll:true});
  stage.invalidate();
}
byId('expand').onclick = () => setExpanded(!expanded);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && expanded) setExpanded(false);
  if (event.code === 'Space' && event.target === canvas) { event.preventDefault(); togglePlayback(); }
});

function updateCaption() {
  const lab = labs[selected];
  const stop = lab.guide[guideStep];
  const touring = Boolean(stop);
  byId('start-guide').hidden = touring;
  byId('guide-nav').hidden = !touring;
  byId('guide-title').hidden = !touring;
  byId('caption-label').textContent = touring ? 'Step ' + (guideStep+1) + ' of ' + lab.guide.length : 'What you’re seeing';
  byId('guide-title').textContent = stop?.title || '';
  byId('insight').textContent = stop?.body || lab.insight(states[selected]);
  byId('guide-back').disabled = guideStep <= 0;
  byId('guide-next').textContent = guideStep === lab.guide.length-1 ? 'Finish' : 'Next step';
}
function updateReadout() {
  const lab = labs[selected];
  const state = states[selected];
  const items = lab.metrics(state).map(([label,value]) => {
    const item = make('div','metric');
    item.append(make('div','metric-label',label),make('strong','metric-value',value));
    return item;
  });
  byId('metrics').replaceChildren(...items);
  updateCaption();
  stage.invalidate();
}
function manualChange() {
  endSequence();
  guideStep = -1;
  updateReadout();
}
function displaySlider(input, c) {
  const value = Number(input.value);
  const text = (c.format || String)(value);
  byId(input.id + '-value').textContent = text;
  input.setAttribute('aria-valuetext', text);
  input.style.setProperty('--fill', (100 * (value-c.min)/(c.max-c.min))+'%');
}
function buildControl(c) {
  const state = states[selected];
  const wrapper = make('div','control');
  const id = 'param-' + c.key;
  const top = make('div','ctl-top');
  const label = make('label','field-label',c.label);
  label.htmlFor = id;
  top.append(label); wrapper.append(top);
  if (c.type === 'range') {
    const input = make('input','slider');
    Object.assign(input,{id,type:'range',min:c.min,max:c.max,step:c.step,value:state[c.key]});
    const val = make('output','ctl-val');
    val.setAttribute('for',id);
    val.id = id + '-value';
    top.append(val);
    const format = c.format || String;
    input.oninput = () => {
      state[c.key] = Number(input.value);
      displaySlider(input,c);
      manualChange();
    };
    const ends = make('div','endpoints');
    ends.setAttribute('aria-hidden','true');
    ends.append(make('span','',format(c.min)),make('span','',format(c.max)));
    wrapper.append(input,ends);
  } else if (c.options.length <= 4 && c.options.every(option => option[1].length <= 13)) {
    const group = make('div','segments');
    group.setAttribute('role','group'); label.removeAttribute('for'); label.id=id;
    group.setAttribute('aria-labelledby',id);
    for (const [value,caption] of c.options) {
      const b = make('button','',caption); b.dataset.value = value;
      b.setAttribute('aria-pressed',String(String(value) === String(state[c.key])));
      b.onclick = () => {
        state[c.key] = value;
        group.querySelectorAll('button').forEach(btn => btn.setAttribute('aria-pressed',String(btn === b)));
        manualChange();
      };
      group.append(b);
    }
    wrapper.append(group);
  } else {
    const holder = make('div','select-wrap');
    const select = make('select'); select.id = id;
    for(const [value,caption] of c.options) select.add(new Option(caption,value));
    select.value = state[c.key];
    select.onchange = () => { state[c.key] = select.value; manualChange(); };
    holder.innerHTML = icon('chevronDown'); holder.prepend(select); wrapper.append(holder);
  }
  return wrapper;
}
function buildControls() {
  const controls = labs[selected].controls;
  byId('controls').replaceChildren(...controls.map(buildControl));
  for (const c of controls) if (c.type === 'range') displaySlider(byId('param-' + c.key),c);
}
byId('reset-params').onclick = () => {
  for (const c of labs[selected].controls) states[selected][c.key] = c.value;
  buildControls(); manualChange();
};

function showGuideStep(index) {
  endSequence();
  const guide = labs[selected].guide;
  if (index < 0 || index >= guide.length) {
    guideStep = -1;
    updateCaption();
    byId('start-guide').focus({preventScroll:true});
    return;
  }
  if (guideStep < 0) stage.reset();
  guideStep = index;
  Object.assign(states[selected], guide[index].state);
  elapsed = 0;
  last = 0;
  buildControls();
  updateReadout();
  if (index === 0) byId('guide-next').focus({preventScroll:true});
}
byId('start-guide').onclick = () => showGuideStep(0);
byId('guide-next').onclick = () => showGuideStep(guideStep+1);
byId('guide-back').onclick = () => showGuideStep(guideStep-1);
byId('guide-close').onclick = () => showGuideStep(-1);

function updateRunButton() {
  if (selected === comparisonIndex) return;
  const button = byId('run-demo');
  const label = sequenceRunning ? 'Stop demo' : editorial[labs[selected].id].runLabel;
  button.innerHTML = icon(sequenceRunning ? 'pause' : 'play');
  button.append(make('span','',label));
  button.setAttribute('aria-pressed',String(sequenceRunning));
  document.querySelector('.caption-content').setAttribute('aria-live',sequenceRunning ? 'off' : 'polite');
}
function endSequence() {
  if (!sequenceRunning) return;
  sequenceRunning = false;
  stepClock = 0;
  updateRunButton();
}
function applyDemoStop(index) {
  const stop = labs[selected].guide[index];
  guideStep = index;
  Object.assign(states[selected],stop.state);
  buildControls();
  updateReadout();
}
function advanceSequence(dt) {
  const lab = labs[selected];
  stepClock += Math.min(dt,0.2);
  if (!lab.sequence) {
    // Keep each worked example on screen long enough to see the change and read the caption.
    const dwell = Math.max(4.2,lab.guide[guideStep].body.split(/\s+/).length / 4.5);
    if (stepClock < dwell) return;
    stepClock = 0;
    if (guideStep+1 < lab.guide.length) applyDemoStop(guideStep+1);
    else { endSequence(); updateCaption(); }
    return;
  }
  const { secondsPerStep, key } = lab.sequence;
  if (stepClock < secondsPerStep) return;
  const ticks = Math.floor(stepClock / secondsPerStep);
  stepClock -= ticks * secondsPerStep;
  const c = lab.controls.find(control => control.key === key);
  const value = Math.min(c.max, states[selected][key] + ticks * c.step);
  states[selected][key] = value;
  const input = byId('param-' + key);
  input.value = value;
  displaySlider(input,c);
  if (value === c.max) endSequence();
  updateReadout();
}
byId('run-demo').onclick = () => {
  if (sequenceRunning) {
    endSequence(); updateCaption(); return;
  }
  const lab = labs[selected];
  stepClock = 0; last = 0; elapsed = 0;
  sequenceRunning = true;
  if (lab.sequence) {
    guideStep = -1;
    const c = lab.controls.find(control => control.key === lab.sequence.key);
    states[selected][c.key] = c.min;
    buildControls(); updateReadout();
  } else {
    applyDemoStop(0);
  }
  updateRunButton();
  if (!playing) togglePlayback();
  schedule();
};

function selectPanel(panel) {
  byId('lesson').dataset.mobilePanel = panel;
  document.querySelectorAll('.mobile-details-nav button').forEach(button => {
    button.setAttribute('aria-pressed',String(button.dataset.panel === panel));
  });
}
document.querySelectorAll('.mobile-details-nav button').forEach(button => {
  button.onclick = () => selectPanel(button.dataset.panel);
});

function pick(index) {
  if (index < 0 || index >= slides.length) return;
  endSequence();
  if (expanded) setExpanded(false);
  selected = index;
  guideStep = -1; elapsed = 0; last = 0;
  const comparing = index === comparisonIndex;
  document.body.dataset.slide = slides[index].id;
  document.body.dataset.mode = comparing ? 'comparison' : 'lesson';
  byId('lesson').hidden = comparing;
  byId('comparison').hidden = !comparing;
  byId('slide-select').value = slides[index].id;
  byId('prev-slide').disabled = index === 0;
  byId('next-slide').disabled = comparing;
  document.title = slides[index].name + ' · Neural Atlas';
  updateProgress(); saveProgress();
  if (comparing) {
    if (!familiesMounted) { mountFamilies(byId('comparison')); familiesMounted = true; }
    return;
  }
  const lab = labs[index], copy = editorial[lab.id];
  byId('paper-number').textContent = 'Slide ' + number(index+1) + ' / ' + slides.length + ' · ' + lab.short;
  byId('lesson-year').textContent = lab.year;
  byId('lesson-title').textContent = copy.headline;
  byId('scene-name').textContent = copy.cue;
  canvas.setAttribute('aria-label', lab.sceneTitle + '. Drag or use arrow keys to orbit. Use plus and minus to zoom. A description and numerical results follow.');
  const url = lab.sourceUrl || 'https://arxiv.org/abs/' + lab.arxiv;
  for (const id of ['source-title','paper-link']) {
    const link = byId(id);
    link.href = url;
    link.title = lab.paper + ' · ' + lab.authors;
    link.setAttribute('aria-label','Read ' + lab.paper + ' (opens in a new tab)');
  }
  byId('source-title').textContent = lab.paper;
  byId('evidence-title').textContent = lab.paper;
  byId('evidence-authors').textContent = lab.authors + ' · ' + lab.year;
  byId('source-note').textContent = copy.sourceNote;
  byId('publication-label').textContent = lab.id === 'network' ? 'The textbook' : 'The paper';
  byId('source-label').textContent = lab.id === 'network' ? 'Read the chapter' : 'Read the paper';
  for(const [id,field] of [['description','description'],['experiment','experiment'],['formula','formula'],['formula-note','formulaNote'],['question','question'],['answer','answer']]) byId(id).textContent = lab[field];
  byId('legend').replaceChildren(...lab.legend.map(([text,color]) => {
    const item=make('span'), swatch=make('b'); swatch.style.background=color; item.append(swatch,document.createTextNode(text)); return item;
  }));
  document.querySelector('.check').open = false;
  byId('prev').hidden = index === 0;
  byId('next-title').textContent = slides[index+1].name;
  byId('next').textContent = index+1 === comparisonIndex ? 'Compare model families' : 'Next slide';
  updateRunButton(); buildControls(); updateReadout(); stage.reset(); schedule();
}
function navigate(index,{scroll=false}={}) {
  if (index < 0 || index >= slides.length) return;
  const hash = '#' + slides[index].id;
  if (location.hash !== hash) history.pushState(null,'',hash);
  pick(index);
  if (scroll) {
    byId('slide-select').focus({preventScroll:true});
    document.querySelector('.course-map').scrollIntoView({block:'start',behavior:'instant'});
  }
}
function nextSlide(scroll=false) {
  if (selected >= comparisonIndex) return;
  completed.add(slides[selected].id);
  navigate(selected+1,{scroll});
}
slides.forEach((slide,i) => {
  byId('slide-select').add(new Option(number(i+1) + ' / ' + slides.length + ' · ' + slide.name,slide.id));
  byId('deck-track').append(make('span'));
});
byId('slide-select').onchange = event => navigate(slides.findIndex(s => s.id === event.target.value));
byId('prev-slide').onclick = () => navigate(selected-1);
byId('next-slide').onclick = () => nextSlide();
byId('prev').onclick = () => navigate(selected-1,{scroll:true});
byId('next').onclick = () => nextSlide(true);

function fromHash() {
  const id = location.hash.slice(1) || saved.last;
  const index = slides.findIndex(s => s.id === id);
  pick(index < 0 ? 0 : index);
}
window.addEventListener('hashchange',fromHash);
document.querySelector('.skip').onclick = event => {
  event.preventDefault();
  const content = byId(selected === comparisonIndex ? 'comparison' : 'lesson');
  content.focus({preventScroll:true});
  content.scrollIntoView({block:'start',behavior:'instant'});
};
function showIndex() {
  byId('dialog-title').textContent = 'Slide index';
  const list = make('div','index-list');
  slides.forEach((slide,i) => {
    const entry = make('button','index-entry');
    if (i === selected) entry.setAttribute('aria-current','step');
    const num = make('span','entry-ico',number(i+1));
    const details = make('span');
    details.append(make('strong','',slide.name),make('span','entry-paper',labs[i]?.paper || 'Language, vision and world models'));
    entry.append(num,details,make('span','dialog-year',labs[i]?.year || 'Recap'));
    entry.onclick = () => { dialog.close(); navigate(i,{scroll:true}); };
    list.append(entry);
  });
  byId('dialog-content').replaceChildren(list); dialog.showModal();
}

function showHelp() {
  byId('dialog-title').textContent = 'Using the field guide';
  const list = make('dl','help-list');
  for (const [title,detail] of [
    ['Move through the slides','Use Next and Back to follow all twelve experiments. Slide 13 compares five AI model families. Use the numbered menu to jump anywhere. Your place is saved in this browser.'],
    ['Run an experiment','Press the colored play button for a worked example. Run training updates the model one step at a time. Stop the demo or change a setting to explore at your own pace.'],
    ['Read at your own pace','Choose Walkthrough to step through each change yourself. The caption explains what the moving shapes represent. On a phone, select Controls, The idea or Paper for more detail.'],
    ['Look around','Drag the scene to rotate it. Pinch or use the zoom controls to look closer. On the 3D canvas the arrow keys rotate, + and − zoom, Space pauses and Home resets the view.']
  ]) list.append(make('dt','',title),make('dd','',detail));
  byId('dialog-content').replaceChildren(list); dialog.showModal();
}
dialog.setAttribute('aria-labelledby','dialog-title');
byId('index-button').onclick = byId('footer-index').onclick = showIndex;
byId('help').onclick = showHelp;
byId('close-dialog').onclick = () => dialog.close();
dialog.addEventListener('click',e=>{if(e.target === dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{last=0;schedule();});
showPlayback(); fromHash();
