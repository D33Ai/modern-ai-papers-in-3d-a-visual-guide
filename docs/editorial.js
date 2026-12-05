// Each chapter pairs one visible change with the source that motivated it.
export const editorial = {
  network: {
    headline: 'How do two measurements become one prediction?',
    cue: 'Follow wave height and smoothness through two neurons, then turn up the orange connection.',
    sourceNote: 'Goodfellow, Bengio and Courville’s textbook explains how signals move through layers of connected calculations. In the surf example, you can trace every number and change one weight by hand to match a surfer’s rating.',
    runLabel: 'Trace a signal'
  },
  resnet: {
    headline: 'A layer can keep the original and add an edit.',
    cue: 'Follow the purple shortcut to the output. Then watch an orange edit stack on top.',
    sourceNote: 'He and colleagues used shortcuts to train image-recognition networks more than a hundred layers deep. Each block could carry its input forward and learn a correction. Here the correction has one adjustable size so you can see exactly what the shortcut contributes.',
    runLabel: 'Follow the shortcut'
  },
  tokens: {
    headline: 'Where does a piece of a word live?',
    cue: 'Split “surfboard,” open a token’s numbered row, and follow its three coordinates to a point.',
    sourceNote: 'Bengio and colleagues learned a list of numbers for each whole word while training a model to predict text. This scene connects that idea to modern tokens by splitting compound words into pieces. Its three coordinates have hand-picked meanings so you can read the map.',
    runLabel: 'Map a word'
  },
  attention: {
    headline: 'How much does “waves” tell us about “rides”?',
    cue: 'Watch the streams feeding “rides.” A thicker stream gives its word more influence.',
    sourceNote: 'Vaswani and colleagues built a translation model around attention, a calculation that lets words gather information from other words. One attention head is visible here. Its word matches are hand-set so you can follow the calculation from each source to its share of the result.',
    runLabel: 'Follow the attention'
  },
  transformer: {
    headline: 'What comes after “The waves”?',
    cue: 'Track “waves” through three views as the model reads earlier words, edits its numbers, and scores continuations.',
    sourceNote: 'The original Transformer read a sentence in one language and generated its translation in another. This smaller example follows a single prediction through attention, a shortcut and a network that refines the numbers. Its three possible endings make the choice visible.',
    runLabel: 'Predict the next word'
  },
  bert: {
    headline: 'One word after the blank can change the answer.',
    cue: 'Reveal “desk,” then switch it to “sky.” Watch which possible answer gains the most support.',
    sourceNote: 'Devlin and colleagues trained BERT to recover missing text using clues on both sides of a gap. That practice helped the model learn representations it could reuse on other tasks. Here three possible words share votes according to a simple rule.',
    runLabel: 'Reveal the clue'
  },
  training: {
    headline: 'The text already contains the answer.',
    cue: 'Count the breakfast drinks. Watch the green prediction bars move toward the diary counts.',
    sourceNote: 'Bengio and colleagues trained a network to predict a word from the words immediately before it. Every observed ending provided a training example. The drink diary uses a tiny table of scores so you can inspect how each update changes a prediction.',
    runLabel: 'Run training'
  },
  scaling: {
    headline: 'When does more text help more than a bigger model?',
    cue: 'Move the orange point across the surface. A lower point means less surprise at the next word.',
    sourceNote: 'Kaplan and colleagues measured how prediction loss varied with model size, training data and compute. The surface uses their published fit for model size and dataset size. Each point is an estimate from that equation.',
    runLabel: 'Explore the loss surface'
  },
  gpt3: {
    headline: 'A second example can settle the rule.',
    cue: 'Show “1 becomes 2,” then “3 becomes 6.” See which gates stay open.',
    sourceNote: 'Brown and colleagues showed that GPT-3 could perform many tasks after seeing just a few examples in its prompt, with its weights held fixed. Three explicit rules make that distinction visible here. Adding examples changes which rules fit the prompt.',
    runLabel: 'Add examples'
  },
  lora: {
    headline: 'How can 16 numbers change 64 weights?',
    cue: 'Light up one pattern card and watch its row and column values change the entire grid.',
    sourceNote: 'Hu and colleagues adapted large models by freezing their original weights and training pairs of smaller tables. Multiplying those tables produces the update. This grid lets you add the resulting patterns one at a time.',
    runLabel: 'Layer the patterns'
  },
  rlhf: {
    headline: 'What happens when people prefer one answer?',
    cue: 'Vote for words or an equation. Watch the two stacks shift around their starting 50–50 split.',
    sourceNote: 'Ouyang and colleagues used human demonstrations and rankings to train models to follow instructions. A learned reward guided the model toward preferred replies while a penalty discouraged large changes. Your vote supplies the reward directly in this two-answer example.',
    runLabel: 'Compare the replies'
  },
  diffusion: {
    headline: 'How can a shape emerge from random dots?',
    cue: 'Keep the starting cloud in view. Follow the orange dots as the other cloud forms a knot.',
    sourceNote: 'Ho, Jain and Abbeel trained a network to estimate noise at different stages of a scrambling process. They used those estimates to generate images from random noise. Here a known set of points on a knot lets the computer calculate the reverse steps exactly.',
    runLabel: 'Run denoising'
  }
}
