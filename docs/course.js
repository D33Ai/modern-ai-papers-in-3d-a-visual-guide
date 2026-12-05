import { network } from './labs/network.js';
import { tokens } from './labs/tokens.js';
import { transformer } from './labs/transformer.js';
import { training } from './labs/training.js';
import { resnet, attention } from './labs/early.js';
import { bert, scaling, gpt3 } from './labs/middle.js';
import { diffusion, lora, rlhf } from './labs/later.js';

// Ordered from the inputs of a neural network to a trained model and its applications.
export const labs = [
  network, resnet, tokens, attention, transformer, bert,
  training, scaling, gpt3, lora, rlhf, diffusion
];
