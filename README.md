# Attention Is All You Need · Modern AI in 3D

**D33 AI client education · Foundations of deep learning**

A visual learner’s view of the math and structures that make up modern AI. Follow a piece of text as it becomes numbers, picks up meaning from nearby words and changes a model’s prediction. Each step pairs a research source with a 3D experiment you can rotate and change in your browser.

## Inside the deck

The first 12 slides each explore one idea from the research. Try the three worked examples on a slide, then change one control yourself and see whether the result matches your prediction. Slide 13 compares language, vision and world models. Look at what each takes in, what it predicts and where you would use it.

| Experiment | Try asking |
| --- | --- |
| Neural network | If the waves get higher, which signals reach a surfer’s predicted rating? |
| Residual connections | If one layer adds nothing, where does the original signal go? |
| Tokens and embeddings | What do “skateboard” and “surfboard” share when they become numbers? |
| Self-attention | In “The surfer rides waves,” which words carry information into “rides”? |
| Inside a transformer | At the word “waves,” which earlier words can affect the next guess? |
| Fill in a missing word | What changes when you reveal the words on both sides of a blank? |
| Next-token training | As the model learns from a drink diary, what happens to its odds for coffee at breakfast? |
| Scaling laws | When does adding more text help more than enlarging the model? |
| Few-shot learning | If 1 becomes 2, how many rules fit? Which second example settles it? |
| Low-rank adaptation | How much of a change can a few reusable patterns describe? |
| Human feedback | How far do the odds shift when someone prefers one reply over another? |
| Diffusion | How do different clouds of random points end up on the same knot? |

### One surf scene, five model families

The last slide lets you change one detail and compare the input and output. A large language model and a small language model caption a written surf report. A large vision model marks the board or the rider when you move the point prompt. A vision-language model answers a question about the board’s color using the image. A world model shows how the rider’s next position might change with their action. A model can belong to several of these groups because the labels describe different things, including size, type of input and task.

## Original research

| Research source | What it contributes |
| --- | --- |
| [Deep Residual Learning for Image Recognition](https://arxiv.org/abs/1512.03385) | A route for carrying an input through a layer while the layer learns a correction. |
| [Attention Is All You Need](https://arxiv.org/abs/1706.03762) | The transformer and its attention mechanism for mixing information across tokens. |
| [BERT](https://arxiv.org/abs/1810.04805) | Learning to recover a masked word from text on both sides. |
| [Scaling Laws for Neural Language Models](https://arxiv.org/abs/2001.08361) | Measurements relating training data and model size to prediction loss. |
| [Language Models Are Few-Shot Learners](https://arxiv.org/abs/2005.14165) | Using examples in a prompt to specify a task. |
| [Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239) | Generating samples by repeatedly denoising. |
| [LoRA](https://arxiv.org/abs/2106.09685) | Learning a small, structured update to a model’s weights. |
| [Training Language Models to Follow Instructions with Human Feedback](https://arxiv.org/abs/2203.02155) | Using people’s preferences to steer a model’s responses. |

## Run locally

From the project directory, start a local server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [the local guide](http://127.0.0.1:8000/). The HTML, JavaScript modules, artwork, font and simulations ship together. Serving the directory over HTTP lets the browser load its modules.

## Check the examples

With Node.js 22.7 or newer, check the slide sequence, guided examples and numerical results from the project directory.

```sh
node tests/check-lessons.mjs
```

## What the numbers mean

In the residual lesson, the output is the input plus a learned change, $y=x+F(x)$. The example makes the edit proportional to the input, so you can work out the output yourself.

In the attention lesson, the simulator compares short query and key vectors, converts their scores to shares with softmax and blends values using those shares. The vectors are chosen to make the example easy to inspect. They describe this demonstration.

The scaling surface evaluates a fit to the authors’ measurements. The diffusion scene calculates reverse probabilities for a known set of clean points. The LoRA scene multiplies small matrices. The human-feedback scene solves a choice between two replies. These simplifications make it possible to inspect each mechanism on a phone. The original papers describe the training procedures and benchmark results at full scale.

## Project layout

- `docs/index.html` is the entry point.
- `docs/course.js` sets the order of the twelve experiments.
- `docs/app.js` handles lessons, controls, guided examples and navigation.
- `docs/editorial.js` pairs each diagram with its research source and the change to watch.
- `docs/families.js` implements the five-family comparison on the last slide.
- `docs/engine.js` projects and renders labeled 3D geometry on a browser canvas.
- `docs/labs/` contains the numerical models and their scene definitions.
- `docs/style.css` defines the desktop and mobile layouts.

The `docs/` directory can be served by a static web host. To use GitHub Pages, choose **Settings → Pages → Deploy from a branch**, then select the default branch and **/docs**.

## Credits

D33 AI created this educational guide. The neural-network introduction draws on [Deep Feedforward Networks](https://www.deeplearningbook.org/contents/mlp.html) by Ian Goodfellow, Yoshua Bengio and Aaron Courville. The embedding lesson credits [A Neural Probabilistic Language Model](https://jmlr.org/papers/v3/bengio03a.html) by Yoshua Bengio and colleagues. Each lesson links to its source. Inter is distributed under the SIL Open Font License. Its notice and license text are included in [inter-license.txt](docs/inter-license.txt).
