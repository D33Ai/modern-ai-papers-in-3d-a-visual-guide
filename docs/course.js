import { data, neuron, backprop } from './labs/origins.js';
import { network } from './labs/network.js';
import { tokens } from './labs/tokens.js';
import { attention, resnet } from './labs/early.js';
import { transformer } from './labs/transformer.js';
import { training } from './labs/training.js';
import { generation } from './labs/generation.js';
import { vision, multimodal } from './labs/vision.js';
import { rlhf, diffusion, lora } from './labs/later.js';
import { gpt3, scaling, bert } from './labs/middle.js';
import { familiesLab } from './families.js';

export const labs = [data,neuron,network,backprop,tokens,attention,transformer,training,generation,vision,multimodal,rlhf];
export const slides = [...labs, familiesLab];
export const archiveLabs = [resnet,bert,scaling,{...gpt3,id:'fewshot'},lora,diffusion];

export const story = {
  data: {
    name:'Training data', title:'It starts with examples.',
    intro:'A surf report records what someone wrote. A photograph records what the camera saw. Both can become training data.',
    source:'ImageNet showed the value of organizing images into labeled examples. These invented field notes and the illustrative photograph make a training set small enough to inspect.'
  },
  neuron: {
    name:'One neuron', title:'Give two clues a vote.',
    intro:'Wave height and wind can point in different directions. A neuron gives each clue a weight and combines them into one signal.',
    source:'Rosenblatt’s perceptron combined weighted inputs with a threshold to make a decision. The surf test uses that simple rule.'
  },
  network: {
    name:'Neural networks', title:'Connect the decisions.',
    intro:'One reading can feed several neurons. Link those neurons together and their signals can become a single surf rating.',
    source:'Chapter 6 of Deep Learning explains how layers of calculations build a prediction. The two hidden neurons here are small enough to follow by eye.'
  },
  backprop: {
    name:'Learning from error', title:'A miss tells the network what to change.',
    intro:'The surfer rated the session. The model guessed. The difference gives training a direction.',
    source:'Rumelhart, Hinton and Williams showed how errors could be carried backward through a layered network to calculate how its weights should change.'
  },
  tokens: {
    name:'Tokens & embeddings', title:'Give words a place in space.',
    intro:'A model needs numbers to work with text. First it splits “surfboard” into pieces, then it looks up a set of numbers for each piece.',
    source:'Bengio and colleagues learned numerical representations for whole words. This illustration extends the idea to word pieces and uses three hand-set coordinates so the positions are visible.'
  },
  attention: {
    name:'Attention', title:'Which words belong together?',
    intro:'In “The surfer rides waves,” the word “waves” helps explain “rides.” Attention lets each word borrow clues from the others.',
    source:'Vaswani and colleagues used attention to build a translation model. The line widths here show the shares assigned by one simplified attention head.'
  },
  transformer: {
    name:'Transformers', title:'Let the sentence change the word.',
    intro:'A transformer passes what a word knows through attention and a small network. A model writing text can use only the words it has seen so far.',
    source:'Attention Is All You Need introduced the encoder–decoder Transformer for translation. This miniature text generator shows a decoder-style block with hand-set weights.'
  },
  training: {
    name:'Next-token training', title:'Hide the next word. Learn from the answer.',
    intro:'Every finished surf report contains a practice question. Hide its ending and the model can check its own guess.',
    source:'A Neural Probabilistic Language Model learned to predict words from earlier text. Our small exercise updates actual scores using ten invented reports for each wind condition.'
  },
  gpt3: {
    name:'Language generation', title:'Write a surf report, one word at a time.',
    intro:'A large language model can generate a whole passage by repeating one action. Predict the next piece of text, add it, and read again.',
    source:'GPT-3 scaled autoregressive language modeling and demonstrated few-shot prompting. This scene uses counts from ten example reports to make the generation loop transparent. GPT-3 learned its probabilities with a neural network.'
  },
  vision: {
    name:'Vision transformers', title:'Read a photograph in pieces.',
    intro:'A vision transformer cuts an image into patches. Each patch supplies visual clues that can be combined into a description in numbers.',
    source:'Dosovitskiy and colleagues showed that a transformer trained on image patches could recognize images at scale. Here sixteen large patches keep the sequence visible.'
  },
  multimodal: {
    name:'Images & language', title:'Put pictures and words on the same map.',
    intro:'A photo of a surfer and a caption about riding a wave describe the same moment. Training can teach their numerical descriptions to line up.',
    source:'CLIP learned from paired images and text. The angles in this exhibit use hand-set vectors to demonstrate the matching calculation. Choosing a caption and generating one are different tasks.'
  },
  rlhf: {
    name:'Human feedback', title:'Teach the model which answer helps.',
    intro:'Two replies can describe the same swell. People can prefer an explanation in everyday words, and their choices can shape future replies.',
    source:'InstructGPT used human demonstrations and ranked answers to shape model behavior. The two stacks illustrate how a preference and a penalty for changing too much can shift the odds.'
  },
  families: {
    name:'Model families', title:'One wave, five different jobs.',
    intro:'Start with the same surf session. What matters is what you give the model and what you ask it to produce.',
    source:'The research examples and model sizes are described in the model-family notes. Categories can overlap, particularly when a single system works with both text and images.'
  }
};
