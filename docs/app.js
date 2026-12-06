import { Stage } from './engine.js';
import { icon } from './icons.js';
import { chapters, coreLabs, labs, bridges, chapterFor } from './course.js';

import { mountFamilies, updateFamily } from './families.js';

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

const tabList = byId('tabs');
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
const completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter(id => coreLabs.some(l => l.id === id)) : []);
let selected = 0;
function saveProgress() {
  try { localStorage.setItem(courseKey,JSON.stringify({completed:[...completed],last:labs[selected].id})); }
  catch { /* The course also works without persistent browser storage. */ }
}
function updateProgress() {
  byId('journey-progress').textContent = completed.size + ' of ' + coreLabs.length + ' lessons complete';
}

let playing = false;
let finished = false;
let guideTime = 0;
let animateReveal = false;
let mountedComparison = false;
let elapsed = 0;
let last = 0;
let frame = null;
let visible = true;
let expanded = false;
let guideStep = -1;


function renderFrame(stamp) {
  frame = null;
  if (document.hidden || !visible || dialog.open) { last = 0; return; }
  if (playing && !stage.dirty && last && stamp - last < 1000 / 32) { schedule(); return; }
  if (last && playing) {
    const dt = (stamp - last) / 1000;
    elapsed += Math.min(dt, 0.1);
    advanceGuide(Math.min(dt, .3));
  }
  last = stamp;
  const reveal = reduced.matches || !animateReveal || guideStep < 0 ? 1 : Math.min(1,guideTime / .85);
  stage.render(labs[selected].draw, {...states[selected], _reveal:reveal}, reduced.matches ? 0 : elapsed);
  if (playing) schedule();
}
function schedule() {
  if (frame === null && visible && !document.hidden && !dialog.open) frame = requestAnimationFrame(renderFrame);
}
stage.requestRender = schedule;
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; last = 0; schedule(); }).observe(canvas);
}
document.addEventListener('visibilitychange', () => { last = 0; schedule(); });
function showPlayback() {
  const button = byId('play');
  const label = playing ? 'Pause' : finished ? 'Replay' : labs[selected].sequence?.label || 'Run';
  button.replaceChildren();
  button.innerHTML = icon(playing ? 'pause' : 'play');
  button.append(make('span','',label));
  button.setAttribute('aria-label',label);
  byId('live-text').textContent = playing ? 'Live' : finished ? 'Finished' : guideStep >= 0 ? 'Paused' : 'Ready';
  byId('live-chip').classList.toggle('paused',!playing);
}
function togglePlayback() {
  if (playing) {
    playing = false;
  } else {
    if (guideStep < 0 || finished) showGuideStep(0,true);
    playing = true;
    finished = false;
  }
  last = 0;
  showPlayback(); stage.invalidate();
}
byId('play').addEventListener('click',togglePlayback);
reduced.addEventListener?.('change',() => stage.invalidate());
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
  document.querySelectorAll('.mast,.hero,.course-map,.tab-frame,.lesson-heading,.lesson-bridge,.side-panel,.notes-grid,.check,.next-row,footer,.skip').forEach(el => { el.inert = value; });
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
  let caption = stop?.body || lab.insight(states[selected]);
  const key = lab.sequence?.key;
  if (stop && key && animateReveal && states[selected][key] !== stop.state[key]) {
    caption = lab.id === 'training'
      ? 'Each update checks the guesses against the diary. Watch the green bars shift toward the endings that occur more often.'
      : 'Each step moves the right-hand points a little. Compare their paths with the points still scattered on the left.';
  }
  if (byId('insight').textContent !== caption) byId('insight').textContent = caption;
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
  if (lab.id === 'families') updateFamily(byId('compare-panel'),state);
  stage.invalidate();
}
function manualChange() {
  playing = false; finished = false; guideTime = 0; guideStep = -1;
  showPlayback(); updateReadout();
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

function showGuideStep(index, automatic = false) {
  const lab = labs[selected], stop = lab.guide[index];
  if (!automatic) { playing = false; finished = false; }
  if (!stop) {
    guideStep = -1;
    updateCaption(); showPlayback(); stage.invalidate();
    byId('start-guide').focus({preventScroll:true});
    return;
  }
  if (guideStep < 0) stage.reset();
  guideStep = index;
  guideTime = 0;
  animateReveal = automatic;
  Object.assign(states[selected],stop.state);
  const key = lab.sequence?.key;
  if (automatic && key && index > 0) states[selected][key] = lab.guide[index-1].state[key];
  elapsed = 0; last = 0;
  buildControls(); updateReadout(); showPlayback();
  if (!automatic && index === 0) byId('guide-next').focus({preventScroll:true});
}
function advanceGuide(dt) {
  if (!playing || guideStep < 0) return;
  const lab = labs[selected], stop = lab.guide[guideStep];
  guideTime += dt;
  const duration = Math.max(4,stop.body.split(/\s+/).length / 3.7);
  // For training and denoising, animate the real intermediate settings on the way to this step.
  const key = lab.sequence?.key;
  if (key && animateReveal && guideStep > 0) {
    const start = lab.guide[guideStep-1].state[key], target = stop.state[key];
    const fraction = Math.min(1,guideTime / Math.min(2.3,duration*.38));
    const value = Math.round(start + (target-start)*fraction);
    if (Number.isFinite(value) && states[selected][key] !== value) {
      states[selected][key] = value;
      const control = lab.controls.find(c=>c.key===key), input = byId('param-'+key);
      input.value = value; displaySlider(input,control);
      updateReadout();
    }
  }
  if (guideTime < duration) return;
  if (guideStep+1 < lab.guide.length) { showGuideStep(guideStep+1,true); return; }
  playing = false; finished = true;
  completeCurrent();
  showPlayback(); stage.invalidate();
}
byId('start-guide').onclick = () => showGuideStep(0);
byId('guide-next').onclick = () => showGuideStep(guideStep+1);
byId('guide-back').onclick = () => showGuideStep(guideStep-1);
byId('guide-close').onclick = () => showGuideStep(-1);

function pick(index,{scroll=false}={}) {
  if (index < 0 || index >= labs.length) return;
  playing = false; finished = false; guideTime = 0;
  selected = index;
  guideStep = -1;
  const lab = labs[index];
  elapsed = 0; last = 0;
  const chapter = chapterFor(lab);
  [...byId('chapters').children].forEach((button,i) => button.setAttribute('aria-pressed',String(i===chapter)));
  byId('chapter-select').value = chapter;
  for(const [i, tab] of [...tabList.children].entries()) {
    tab.hidden = chapterFor(labs[i]) !== chapter;
    tab.setAttribute('aria-selected',String(i===index));
    tab.tabIndex = i===index ? 0 : -1;
  }
  byId('lesson-bridge').textContent = bridges[lab.id];
  updateProgress(); saveProgress();
  byId('lesson').setAttribute('aria-labelledby','tab-'+lab.id);
  byId('paper-number').textContent = index < coreLabs.length ? 'Lesson ' + number(index+1) + ' / ' + coreLabs.length : lab.id === 'families' ? 'Final comparison' : 'Additional study';
  const panel = byId('compare-panel');
  panel.hidden = lab.id !== 'families';
  if (!panel.hidden && !mountedComparison) { mountFamilies(panel); mountedComparison = true; }
  byId('lesson-year').textContent = lab.year;
  byId('lesson-title').textContent = lab.title;
  byId('scene-name').textContent = lab.sceneTitle;
  canvas.setAttribute('aria-label', lab.sceneTitle + '. Drag or use arrow keys to orbit. Use plus and minus to zoom. A description and numerical results follow.');
  const link = byId('paper-link');
  link.href = lab.sourceUrl || 'https://arxiv.org/abs/' + lab.arxiv;
  byId('source-label').textContent = lab.id === 'network' ? 'Read the chapter' : 'Read the paper';
  link.title = lab.paper + ' · ' + lab.authors;
  link.setAttribute('aria-label','Read ' + lab.paper + ' (opens in a new tab)');
  for(const [id,field] of [['description','description'],['experiment','experiment'],['formula','formula'],['formula-note','formulaNote'],['question','question'],['answer','answer']]) byId(id).textContent = lab[field];
  byId('legend').replaceChildren(...lab.legend.map(([text,color]) => {
    const item=make('span'), swatch=make('b'); swatch.style.background=color; item.append(swatch,document.createTextNode(text)); return item;
  }));
  document.querySelector('.check').open = false;
  const next = nextIndex();
  byId('prev').hidden = index === 0;
  byId('next-title').textContent = labs[next].title;
  byId('next').textContent = 'Next';
  byId('next-lesson').title = 'Next · ' + labs[next].title;
  document.querySelector('.next-row .kicker').textContent = 'Coming up';
  showPlayback(); buildControls(); updateReadout(); stage.reset();
  document.title = lab.short + ' · Neural Atlas';
  const active = tabList.children[index];
  if (tabList.scrollWidth > tabList.clientWidth) tabList.scrollLeft = active.offsetLeft - tabList.offsetLeft - (tabList.clientWidth - active.clientWidth)/2;
  if (scroll) byId('lesson').scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
}
function navigate(i,options) {
  if (location.hash !== '#'+labs[i].id) history.pushState(null,'','#'+labs[i].id);
  pick(i,options);
}
chapters.forEach((chapter,i) => {
  const btn = make('button','chapter-button');
  btn.append(make('small','','Chapter ' + number(i+1)), make('strong','',chapter.title));
  btn.onclick = () => navigate(labs.indexOf(chapter.lessons[0]));
  byId('chapters').append(btn);
  byId('chapter-select').add(new Option(number(i+1)+' · '+chapter.title,i));
});
byId('chapter-select').onchange = e => navigate(labs.indexOf(chapters[Number(e.target.value)].lessons[0]));
labs.forEach((lab,i) => {
  const btn = make('button','tab');
  btn.id = 'tab-'+lab.id; btn.setAttribute('role','tab'); btn.setAttribute('aria-controls','lesson');
  btn.innerHTML = icon(lab.id); btn.append(make('span','',lab.short)); btn.onclick = () => navigate(i);
  tabList.append(btn);
});
tabList.onkeydown = event => {
  const group = chapters[chapterFor(labs[selected])].lessons;
  const start = labs.indexOf(group[0]), count = group.length, within = selected-start;
  const position = {ArrowRight:(within+1)%count,ArrowLeft:(within+count-1)%count,Home:0,End:count-1}[event.key];
  const dest = position === undefined ? undefined : start + position;
  if (dest===undefined) return;
  event.preventDefault(); navigate(dest); tabList.children[dest].focus({preventScroll:true});
};
function fromHash() {
  const route = location.hash.slice(1);
  const id = route === 'fewshot' ? 'gpt3' : route;
  const index = labs.findIndex(l=>l.id===id);
  pick(index < 0 ? 0 : index);
}
window.addEventListener('hashchange',fromHash);
document.querySelector('.skip').onclick = event => {
  event.preventDefault(); byId('lesson').focus({preventScroll:true});
  byId('lesson').scrollIntoView({block:'start',behavior:'instant'});
};
function goToLesson(index) {
  navigate(index,{scroll:true});
  byId('lesson').focus({preventScroll:true});
}
byId('prev').onclick = () => goToLesson(selected-1);
function completeCurrent() {
  if (selected >= coreLabs.length) return;
  completed.add(labs[selected].id); updateProgress(); saveProgress();
}
function nextIndex() {
  if (labs[selected].id === 'families' || selected+1 === labs.length) return 0;
  return selected+1;
}
function continueLesson() {
  completeCurrent();
  if (expanded) setExpanded(false);
  goToLesson(nextIndex());
}
byId('next').onclick = byId('next-lesson').onclick = continueLesson;

function showIndex() {
  byId('dialog-title').textContent = 'Course index';
  const list = make('div','index-list');
  labs.forEach((lab,i) => {
    const chapter = chapters[chapterFor(lab)];
    if (chapter.lessons[0] === lab) list.append(make('h3','index-chapter',chapter.title));
    const entry = make('button','index-entry');
    const symbol = make('span','entry-ico'); symbol.innerHTML = icon(lab.id);
    const details = make('span');
    details.append(make('strong','',lab.title),make('span','entry-paper',lab.paper));
    entry.append(symbol,details,make('span','dialog-year',lab.year));
    entry.onclick = () => { dialog.close(); navigate(i,{scroll:true}); byId('lesson').focus({preventScroll:true}); };
    list.append(entry);
  });
  const source = make('a','repo-link','Source code on GitHub');
  source.href = 'https://github.com/D33Ai/modern-ai-papers-in-3d-a-visual-guide';
  source.target = '_blank'; source.rel = 'noopener noreferrer';
  byId('dialog-content').replaceChildren(list,source); dialog.showModal();
}
function showHelp() {
  byId('dialog-title').textContent = 'Using the field guide';
  const list = make('dl','help-list');
  for (const [title,detail] of [
    ['Run an experiment','Run plays the example one step at a time. Pause to inspect the graph. Next opens the next lesson. The twelve lessons end with a comparison of five model families.'],
    ['Look around','Drag the scene to orbit. Pinch or use the plus and minus buttons to zoom. The circular reset returns you to the starting view.'],
    ['Set your own pace','Open Walkthrough to advance the steps by hand. Use the chapter selector or course index to explore extra studies on training data, neurons and vision.'],
    ['Try a prediction','Read “Try it yourself,” predict what will change, then test it. The caption describes your result. Open the question below the scene to check your intuition.'],
    ['Use the keyboard','Move between focused tabs with the arrow keys. On the 3D canvas, arrow keys orbit, + and − zoom, Space pauses, and Home resets the camera. Escape closes the expanded view.']
  ]) list.append(make('dt','',title),make('dd','',detail));
  byId('dialog-content').replaceChildren(list); dialog.showModal();
}
dialog.setAttribute('aria-labelledby','dialog-title');
byId('index-button').onclick = byId('footer-index').onclick = showIndex;
byId('help').onclick = showHelp;
byId('close-dialog').onclick = () => dialog.close();
dialog.addEventListener('click',e=>{if(e.target === dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{last=0;schedule();});
fromHash();
