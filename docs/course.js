import { network } from './labs/network.js';
import { tokens } from './labs/tokens.js';
import { transformer } from './labs/transformer.js';
import { training } from './labs/training.js';
import { resnet, attention } from './labs/early.js';
import { bert, scaling, gpt3 } from './labs/middle.js';
import { diffusion, lora, rlhf } from './labs/later.js';

import { data, neuron, backprop } from './labs/origins.js';
import { generation } from './labs/generation.js';
import { vision, multimodal } from './labs/vision.js';
import { familiesLab } from './families.js';

export const chapters = [
  {title:'Build a network', lessons:[network,resnet,tokens]},
  {title:'Give words context', lessons:[attention,transformer,bert]},
  {title:'Teach a language model', lessons:[training,scaling,gpt3]},
  {title:'Adapt and generate', lessons:[lora,rlhf,diffusion]},
  {title:'Model comparison & more', lessons:[familiesLab,data,neuron,backprop,generation,vision,multimodal]}
];

export const bridges = {
  network:'Two readings, wave height and water smoothness, feed a tiny network. Watch its surf rating change when it learns from a missed guess.',
  resnet:'Trace the two paths. One carries the original signal. The other adds a correction. They meet at the output.',
  tokens:'How does a model read “surfboard”? Split the word into pieces, then follow each piece to its place on the map.',
  attention:'In “The surfer rides waves,” what is being ridden? The strongest line shows which word gives “rides” the most context in this example.',
  transformer:'Follow “The waves break” through a transformer. Each word gathers clues from earlier words before the model guesses what comes next.',
  bert:'What fits in “A bright ___ lit my desk”? Cover the right-hand clue and watch how the guesses change.',
  training:'Cover the last word in a drink diary. The bars show what the model guesses before and after it checks the real endings.',
  scaling:'The height of this surface measures prediction error. Move across it to see what more training text or a bigger model can buy.',
  gpt3:'If 1 becomes 2, is the rule “double it” or “add one”? A second example can settle the question.',
  lora:'A large model has many adjustable numbers. Watch a few small patterns combine to change a whole grid of them.',
  rlhf:'Two answers explain the same orbit. Choose the one you prefer and watch how that feedback shifts the odds.',
  diffusion:'Both clouds start as scattered points. Watch small corrections gather the right-hand cloud into a knot.',
  families:'Five models look at the same surf session. Compare what each one receives with what it produces.',
  data:'Read a surf log and cover its last word. The model gets a question to practice with, and the log already holds the answer.',
  neuron:'Wave height and wind each get a vote. Watch one neuron add the votes and decide whether the conditions are worth a paddle.',
  backprop:'The surfer gave the session an eight. The model guessed four. Follow the error back to the number the model can adjust.',
  generation:'A language model writes one piece of text at a time. Follow the next three choices in a miniature collection of surf reports.',
  vision:'A surfer sees a wave in one glance. A vision transformer starts with small rectangles of pixels and learns how they fit together.',
  multimodal:'A surf photograph and its written caption describe the same moment. See how a model can give them matching directions in a shared space.'
};

export const coreLabs = chapters.slice(0,4).flatMap(chapter => chapter.lessons);
export const labs = chapters.flatMap(chapter => chapter.lessons);
export const chapterFor = lab => chapters.findIndex(chapter => chapter.lessons.includes(lab));
