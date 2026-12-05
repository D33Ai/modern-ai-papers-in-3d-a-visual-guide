# Attention Is All You Need · Modern AI in 3D

**D33 · Foundations of deep learning**

A visual learner’s view of the math and structures that make up modern AI. This browser-based film starts with familiar examples and builds toward a model that can connect an image with a written description. Press **Run** to watch one idea unfold, then **Next** to move on. Each scene has a research credit so you can trace the idea back to its source.

## The twelve scenes

| Scene | Question to watch |
| --- | --- |
| 1 · Training data | What can a model learn from a collection of examples? |
| 2 · A neuron | How can several inputs produce one number? |
| 3 · A neural network | What happens when one neuron’s output feeds another? |
| 4 · Learning from mistakes | How does a network decide which connections to adjust? |
| 5 · Tokens and embeddings | How does a piece of a word become a point in space? |
| 6 · Attention | Which words get the most say in how another word is understood? |
| 7 · A transformer | How do attention and a small neural network work together to refine a prediction? |
| 8 · Next-token training | How does seeing an actual ending change the odds for the next guess? |
| 9 · Generating text | How does each new piece of a surf report become input for the next prediction? |
| 10 · Vision | How does an image become information a model can work with? |
| 11 · Vision and language | Which of three captions best matches a surf photograph, and how do their scores compare? |
| 12 · Human feedback | What happens when people prefer one plausible answer over another? |

The final scene compares a large language model, small language model, large vision model, vision-language model and world model. Each receives a different version of the same surf scene. Compare its input with its output. “Small” describes size, “vision” describes the information it uses, and “world model” describes its job of predicting how things change. The same system can fit more than one description.

### Six optional paper studies

The optional studies each have a direct link. To try one locally, append its link ending to the guide’s address.

| Study | Link ending | Idea behind the scene |
| --- | --- | --- |
| [ResNet](https://arxiv.org/abs/1512.03385) | `#resnet` | A layer can carry an original signal forward and add a learned correction. |
| [BERT](https://arxiv.org/abs/1810.04805) | `#bert` | Both sides of a missing word give clues to its meaning. |
| [Scaling laws](https://arxiv.org/abs/2001.08361) | `#scaling` | Model size and training data jointly affect prediction loss. |
| [LoRA](https://arxiv.org/abs/2106.09685) | `#lora` | A few reusable patterns can describe an update to many weights. |
| [Few-shot learning](https://arxiv.org/abs/2005.14165) | `#fewshot` | Two examples can narrow down a rule even while a model’s weights stay fixed. |
| [Diffusion](https://arxiv.org/abs/2006.11239) | `#diffusion` | Repeated denoising can turn a cloud of points into structure. |

## Run locally

From the project directory, start a local server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [the local guide](http://127.0.0.1:8000/). The JavaScript modules, artwork and font ship with the site. A static web host can serve the same `docs/` folder. For GitHub Pages, open **Settings → Pages → Deploy from a branch** and select **main /docs**.

## Check the scenes

With Node.js 22.7 or later, run the checks from the project directory.

```sh
node tests/check-lessons.mjs
```

The checks exercise the scene order, guided states, 3D geometry, model-family comparisons and numerical examples. To check the actual browser playback and legacy links at 320, 390 and 1280 pixels, install Playwright for Python and Chromium. Run these commands from the same directory.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/check-browser.py
```

## What the pictures measure

The browser uses small teaching models so you can follow the arithmetic. The attention scene, for instance, turns match scores into shares that sum to one. The next-token scene adjusts a small set of scores to better predict the ends of surf reports. In the vision scene, each of sixteen patches carries the average red, green and blue values of its actual pixels. A trained vision transformer learns richer features. Sources in the guide describe how researchers trained the full systems.

## Research and credits

D33 AI created the film and simulations. The surf image was generated for this guide. Sources include [The Perceptron](https://doi.org/10.1037/h0042519), [Learning Representations by Back-Propagating Errors](https://www.nature.com/articles/323533a0), [Deep Learning](https://www.deeplearningbook.org/), [A Neural Probabilistic Language Model](https://jmlr.org/papers/v3/bengio03a.html), [Attention Is All You Need](https://arxiv.org/abs/1706.03762), [Language Models Are Few-Shot Learners](https://arxiv.org/abs/2005.14165), [An Image Is Worth 16×16 Words](https://arxiv.org/abs/2010.11929) and [Training Language Models to Follow Instructions with Human Feedback](https://arxiv.org/abs/2203.02155). Inter is included under the [SIL Open Font License](docs/inter-license.txt).
