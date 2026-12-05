import { network } from './labs/network.js';
import { tokens } from './labs/tokens.js';
import { transformer } from './labs/transformer.js';
import { training } from './labs/training.js';
import { resnet, attention } from './labs/early.js';
import { bert, scaling, gpt3 } from './labs/middle.js';
import { diffusion, lora, rlhf } from './labs/later.js';

export const chapters = [
  {title:'Build a network', lessons:[network,resnet,tokens]},
  {title:'Give words context', lessons:[attention,transformer,bert]},
  {title:'Teach a language model', lessons:[training,scaling,gpt3]},
  {title:'Adapt and generate', lessons:[lora,rlhf,diffusion]}
];

export const bridges = {
  network:'A large language model (LLM) learns to predict the next piece of text. Start with two surf readings and follow them through a tiny network to see how it makes one prediction.',
  resnet:'What happens when a network has dozens of layers? Give each layer a shortcut so it can carry an old signal forward while adding a correction.',
  tokens:'A network can work with numbers. How do you give it a word? Break text into pieces, then look up the numbers for each piece.',
  attention:'The same word can play different roles in different sentences. Watch how one word gathers clues from the words around it.',
  transformer:'Put the pieces together. A transformer combines attention, shortcuts and small neural networks to update what each word means in context.',
  bert:'Which clues may a model use? A model writing the next word can only see the text so far. BERT practices filling a blank with clues on both sides.',
  training:'Where do useful weights come from? Let a small model guess the next word, compare its guess with examples, and adjust its numbers.',
  scaling:'A foundation model learns patterns from broad training data that it can reuse across tasks. What happens to its predictions when you give it more capacity or more text?',
  gpt3:'How can a trained model take on a new task? Put examples in the prompt and see how they narrow down what you could mean.',
  lora:'Sometimes examples in a prompt are only a start. To specialize a model, how much of its training do you need to change?',
  rlhf:'Several answers can be plausible. How could a model learn which answer people find more helpful? Cast a vote and watch the odds shift.',
  diffusion:'Language models can generate text one token at a time. A diffusion model generates by gradually shaping random noise into a recognizable pattern.'
};

export const labs = chapters.flatMap(chapter => chapter.lessons);
export const chapterFor = lab => chapters.findIndex(chapter => chapter.lessons.includes(lab));
