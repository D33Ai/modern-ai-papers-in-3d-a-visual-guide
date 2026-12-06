# Attention Is All You Need · Modern AI in 3D

**Neural Atlas · D33 AI**

A visual learner’s view of the math and structures that make up modern AI. Start with a tiny neural network that predicts a surf rating. By the end of the twelve core lessons you can trace how a model represents words, shares information between them, learns to predict text and adapts to a task.

## Explore the guide

Choose a chapter, then a lesson tab. **Run** plays the scene and **Next** moves to the next lesson. The caption explains what the shapes represent and which change to watch. On a phone, use the chapter menu above the tabs. Drag the 3D scene to look at it from another angle.

| Chapter | Three experiments | What to watch |
| --- | --- | --- |
| Build a network | Neural networks, ResNet, tokens | A link’s weight changes a surf rating. A shortcut keeps a signal intact. A piece of a word becomes a point in space. |
| Give words context | Attention, transformers, BERT | Follow the information into one word. Trace the word through a transformer. See a prediction change when the clue after a blank appears. |
| Teach a language model | Next-token training, scaling laws, GPT-3 | Predictions begin to match a drink diary. More data changes a model’s expected loss. A second example in a prompt can settle an ambiguous rule. |
| Adapt and generate | LoRA, human feedback, diffusion | Combine simple patterns into a larger weight update. See preferences shift the odds of an answer. Watch noise give way to a knot. |

After the twelfth lesson, compare five model families against one surf scene. What goes in, and what comes out? A language model can caption a written note. A vision model can mark the board’s pixels. A world model can predict where a rider might go after a turn.

The fifth chapter, **Model comparison & more**, also holds six optional studies. They cover how to organize training data, combine inputs in a single neuron, use a prediction error to update a weight, generate text one piece at a time, divide a photo into patches and compare an image with possible captions. The surf photograph was generated for the guide. Direct links open a lesson, including `#gpt3` for learning from a prompt and `#generation` for the surf-report generator.

## Run locally

Start a local server from the project directory with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [the local guide](http://127.0.0.1:8000/). The site ships with its font, artwork and JavaScript modules. A static web host can serve the same `docs/` folder. For GitHub Pages, open **Settings → Pages → Deploy from a branch** and select **main /docs**.

## Check the guide

With Node.js 22.7 or newer, check the lesson data, geometry and numerical examples.

```sh
node tests/check-lessons.mjs
```

To exercise the navigation and scene controls in Chromium at 320, 390 and 1280 pixels, run the browser checks with Python and Playwright.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/check-browser.py
```

## What the scenes measure

The attention scene converts match scores into shares that add up to one. Its vectors are small enough to compare by eye. The training scene adjusts scores after seeing which drinks occur in a sample diary. The scaling scene evaluates a fit from the original research. In the vision study, each patch carries the average red, green and blue of its own pixels. These small examples let you inspect a calculation and see its effect. Each lesson links to its source for the full training method and results.

## Research and credits

| Paper | Idea used in the guide |
| --- | --- |
| [Deep Residual Learning for Image Recognition](https://arxiv.org/abs/1512.03385) | Add a learned correction to a signal carried forward. |
| [Attention Is All You Need](https://arxiv.org/abs/1706.03762) | Mix information across tokens using attention. |
| [BERT](https://arxiv.org/abs/1810.04805) | Use the context on both sides to recover missing text. |
| [Scaling Laws for Neural Language Models](https://arxiv.org/abs/2001.08361) | Relate model size and training data to prediction loss. |
| [Language Models Are Few-Shot Learners](https://arxiv.org/abs/2005.14165) | Use examples in the prompt to specify a task. |
| [Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239) | Generate samples by repeatedly removing noise. |
| [LoRA](https://arxiv.org/abs/2106.09685) | Describe a weight update with a few reusable patterns. |
| [Training Language Models to Follow Instructions with Human Feedback](https://arxiv.org/abs/2203.02155) | Steer responses with preferences between alternatives. |

D33 AI created the guide. Inter is distributed under the [SIL Open Font License](docs/inter-license.txt).
