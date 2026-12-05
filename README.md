# Attention Is All You Need · Modern AI in 3D

**D33 AI client education · Foundations of deep learning**

A visual learner’s view of the math and structures that make up modern AI. Neural Atlas is a self-guided, browser-based course for people who want to understand a language model from the inside. You can begin with everyday questions, rotate a working 3D diagram, change one setting and watch the numbers respond.

## Take the journey

The twelve lessons form four chapters. Start with a surf-session rating you can calculate by hand and build toward a language model that assigns odds to possible next words.

| Chapter | Lessons | What you can see |
| --- | --- | --- |
| Build a network | Neural networks, ResNet, tokens and embeddings | Two surf conditions become a rating. A shortcut preserves an original signal. A piece of a word turns into a list of numbers. |
| Give words context | Self-attention, inside a transformer, BERT | Words exchange information. A transformer ranks continuations. A missing word changes when the rest of its sentence appears. |
| Teach a language model | Next-token training, scaling laws, few-shot learning | Each wrong guess changes a model’s scores. More text can improve prediction. Examples in the prompt narrow the possible answers. |
| Adapt and generate | LoRA, human feedback, diffusion | A few reusable patterns can specialize a model. Human preferences shift its answers. Random dots can form a knot. |

### Eight landmark papers

| Paper | A question you can test |
| --- | --- |
| [Deep Residual Learning for Image Recognition](https://arxiv.org/abs/1512.03385) | If a layer adds nothing, where does the original signal go? |
| [Attention Is All You Need](https://arxiv.org/abs/1706.03762) | In “The surfer rides waves,” which words carry the most information into “rides”? |
| [BERT](https://arxiv.org/abs/1810.04805) | How does a missing word change when you reveal the rest of its sentence? |
| [Scaling Laws for Neural Language Models](https://arxiv.org/abs/2001.08361) | When is more training text worth more than a larger model? |
| [Language Models Are Few-Shot Learners](https://arxiv.org/abs/2005.14165) | If 1 becomes 2, how many rules fit? Which second example settles it? |
| [Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239) | How can different starting clouds of random points form the same knot? |
| [LoRA](https://arxiv.org/abs/2106.09685) | How much of a change can you describe with a few reusable patterns? |
| [Training Language Models to Follow Instructions with Human Feedback](https://arxiv.org/abs/2203.02155) | How far does a model shift when a person prefers one answer over another? |

Select **Walkthrough** or **Walk me through it** to see three worked examples. Choose a setting yourself to explore. Drag to orbit, pinch or use the zoom buttons to look closer. Read the equation and open the intuition question when you want to connect a visual change with its cause.

## Run locally

From the project directory, start a local server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [the local guide](http://127.0.0.1:8000/). The HTML, JavaScript modules, artwork, font and simulations ship together. Serving the directory over HTTP lets the browser load its modules.

## Check the examples

With Node.js 22.7 or newer, run the walkthrough and numerical checks from the project directory.

```sh
node tests/check-lessons.mjs
```

## What the numbers mean

In the residual lesson, the output is the input plus a learned change, $y=x+F(x)$. The example makes the edit proportional to the input, so you can work out the output yourself.

In the attention lesson, the simulator compares short query and key vectors, converts their scores to shares with softmax and blends values using those shares. The vectors are chosen to make the example easy to inspect. They describe this demonstration.

The scaling surface evaluates a fit to the authors’ measurements. The diffusion scene calculates reverse probabilities for a known set of clean points. The LoRA scene multiplies small matrices. The human-feedback scene solves a choice between two replies. These simplifications make it possible to inspect each mechanism on a phone. The original papers describe the training procedures and benchmark results at full scale.

## Project layout

- `docs/index.html` is the entry point.
- `docs/course.js` defines the chapter sequence and the question that introduces each lesson.
- `docs/app.js` handles lessons, controls, guided examples and navigation.
- `docs/engine.js` projects and renders labeled 3D geometry on a browser canvas.
- `docs/labs/` contains the numerical models and their scene definitions.
- `docs/style.css` defines the desktop and mobile layouts.

The `docs/` directory can be served by a static web host. To use GitHub Pages, choose **Settings → Pages → Deploy from a branch**, then select the default branch and **/docs**.

## Credits

D33 AI created this educational guide. The neural-network introduction draws on [Deep Feedforward Networks](https://www.deeplearningbook.org/contents/mlp.html) by Ian Goodfellow, Yoshua Bengio and Aaron Courville. The embedding lesson credits [A Neural Probabilistic Language Model](https://jmlr.org/papers/v3/bengio03a.html) by Yoshua Bengio and colleagues. Each lesson links to its source. Inter is distributed under the SIL Open Font License. Its notice and license text are included in [inter-license.txt](docs/inter-license.txt).
