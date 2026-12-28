# Outline: MLPs, features and superposition

- **id:** `features-superposition` (2.2)
- **Central question:** How can a few thousand dimensions represent far more concepts than that?
- **Hard idea (one):** superposition. The MLP and the parameter count complete the transformer and set it up. Sparse autoencoders get one short section.
- **Carried example:** Olmo 3 32B's 5,120-dimensional stream, and "The Space Needle is in downtown" → " Seattle".
- **Sources checked:** 2026-12-28.

## After this lesson the reader can explain

1. What an MLP does to a position's vector (detect patterns, write vectors), and why most parameters of a dense model are there.
2. What it means for a concept to be a direction, and why the number of usable directions is not the number of dimensions.
3. Why superposition pays only when concepts are rarely active together, and what it costs.
4. Why superposition makes single neurons hard to read, what a sparse autoencoder does instead, and what remains unexplained.

## Opening

`attention-residual-stream` ended with "The Space Needle is in downtown". The continuation " Seattle" is not in the prompt, so copying is not enough. Causal tracing on GPT-2 XL, over 1,000 factual statements, shows where to look first. At the last token of the subject, the MLP layers in the middle of the network have a much larger effect on recall (peak average indirect effect 6.6%) than attention does (1.6%). At the last token of the prompt, attention matters more. So look inside the box labelled "transforms each position", then see how it works with attention. Doing so raises a problem of arithmetic: a model knows far more things than its vectors have coordinates.

## Sequence

### 1. An MLP detects patterns and writes vectors (370-420 words)
- **Point:** each hidden unit is a test on the stream paired with a vector to add when the test passes.
- **Reasoning:** (a) The MLP sees one position at a time: widen, apply a nonlinearity, narrow. (b) Regroup by hidden unit: unit i has a read direction $r_i$ and a write direction $w_i$, and $\text{MLP}(x)=\sum_i \sigma(r_i\cdot x)\,w_i$. In words: measure how strongly the vector points along $r_i$, and if enough, add that much of $w_i$. (c) The nonlinearity makes it a test; without it the sum collapses to one linear map and nothing is conditional. (d) Real units in a 16-layer model: one fires on phrases ending in "substitutes", another on a "part of" relation, another on text about TV shows. (e) Recall takes both kinds of layer. Geva et al. (2023) block attention connections in GPT-2 XL and GPT-J, the same kind of cut the reader made in the last lesson, and find three steps. Early MLPs enrich the subject's last token ("Needle") with many of its attributes. The relation ("is in downtown") reaches the last position. Attention heads there read the enriched subject and extract the attribute that fits. So the MLP makes " Seattle" available at "Needle", and attention carries it to where the prediction is made. The split is not clean: the extracting heads often encode subject-attribute pairs in their own weights. There is no single "Seattle neuron".
- **Detail in one clause:** current models use a gated version, with two read directions per unit multiplied together, hence three matrices instead of two.
- **Caveat:** tracing shows where activity matters. Hase et al. find that this localization does not predict which layer is best to edit, so "the fact is stored in layer L" claims too much. The studies also differ on depth: Meng et al. find the peak in middle layers, Geva et al. credit early ones.
- **Sources:** https://arxiv.org/abs/2012.14913 ; https://arxiv.org/abs/2202.05262 ; https://arxiv.org/abs/2304.14767 ; https://arxiv.org/abs/2301.04213
- **Figure 1.**

### 2. The whole block, and where the parameters are (about 120 words)
- **Point:** the transformer is now complete, and most of a dense model is MLP.
- **Reasoning:** one block = attention adds, then MLP adds. The model = embedding, L blocks, output step. In Olmo 3 32B, MLPs hold 84% of the parameters, because they are gated (three matrices) and wide (27,648 units for a 5,120-dimensional stream). The share depends on the design and is about 66% in GPT-3 175B. The formulas and the other counts stay in Figure 2.
- **Forward links:** `distributed-training`, `scaling-laws` and `mixture-of-experts` reuse this count.
- **Sources:** https://huggingface.co/allenai/Olmo-3-1125-32B/raw/main/config.json ; https://arxiv.org/abs/2005.14165 (Table 2.1)
- **Figure 2.**

### 3. Concepts are directions, and directions are plentiful (350-400 words)
- **Point:** a linear reader needs a direction per concept, and high-dimensional space has far more nearly perpendicular directions than dimensions.
- **Reasoning:** (a) What do $r_i$ and $w_i$ point at? Everything reads the stream by dot products, so a concept is easy to use if its presence means "more of this direction". Call such a concept a feature. (b) If features needed perpendicular directions, the stream of Olmo 3 32B could hold 5,120 of them. People, places, words, syntax, code idioms and topics exceed that. (c) Relax "perpendicular" to "nearly". Two random directions in d dimensions have a cosine of typical size $1/\sqrt d$: 0.71 at d = 2, 0.03 at d = 1,000, 0.014 at d = 5,120. At d = 1,000, about 0.15% of random pairs have a cosine beyond 0.1. (d) The number of directions that fit within a fixed tolerance grows exponentially with d.
- **Example/number:** simulated for this lesson with 2,000 random unit vectors per d: standard deviations 0.707, 0.316, 0.100, 0.032, 0.014 at d = 2, 10, 100, 1,000, 5,120.
- **Source:** https://transformer-circuits.pub/2022/toy_model/index.html (features as directions; almost-orthogonal vectors)
- **Figure 3. Check prompt 1 at the start of the section.**

### 4. Superposition works because concepts are rare (520-570 words, the core)
- **Point:** packing in extra features adds noise, and the noise is tolerable only if few are active at once.
- **Reasoning:** (a) Reading feature i by a dot product also picks up a little of every other active feature: interference. It can add a signal that is not there or cancel one that is. (b) Assume random directions and equal strengths. Then k active features make noise of size about $\sqrt{k/d}$. In 5,120 dimensions, 300 active gives 0.24 against a signal of 1. With 5,120 active it gives 1.0 and the signal is lost. What counts is how many are active, not how many exist. (c) Text is like this. At "Needle", a landmark, a city and perhaps a tower matter. Korean, HTTP headers and tax law do not, so the write towards Seattle can share directions with them at little cost. (d) A nonlinearity with a threshold removes small interference, so nearly-perpendicular packing can be cleaned up. A purely linear model gains nothing from packing and keeps only its top d features, as PCA would. (e) The toy model shows training finding this by itself. Five features, two dimensions, reconstruct through a ReLU. When features are always on, two get an axis each and three are dropped. At 30% activity, four are typically stored as two opposite pairs. At 5%, all five form a pentagon. (f) Name it: superposition. The price is occasional wrong readings. In the trained pentagon, two features two steps apart cancel each other when both are on, and the silent one between them lights up. (g) The vectors can no longer be read coordinate by coordinate.
- **Link to classical statistics:** compressed sensing. A sparse vector can be recovered from fewer measurements than its length; a dense one cannot.
- **Status note:** superposition is demonstrated in toy models. In LLMs it is the working hypothesis, with indirect support. The regular polygons are probably particular to the toy setting. When features are correlated, interference can be constructive, so real geometry differs (Prieto et al. 2026).
- **Sources:** https://transformer-circuits.pub/2022/toy_model/index.html ; https://arxiv.org/abs/2603.09972
- **Figure 4 (signature). Check prompt 2 before the reader lowers the activity, check prompt 3 before the read-out test.**

### 5. Why single neurons are hard to read, and an attempt to undo it (420-460 words)
- **Point:** an MLP layer faces the same shortage as the stream, so its units are mixtures. Looking for sparse directions instead works partly.
- **Reasoning:** (a) From directions to neurons: an MLP layer has a fixed number of units, 27,648 in Olmo 3 32B. If it has to respond to more features than that, each feature is spread over several units and each unit takes part in several features. (b) This is seen. In a small one-layer model, one neuron responds to academic citations, English dialogue, HTTP requests and Korean text. Superposition is the leading explanation of such neurons, not the only possible one. (c) Remedy: train a wide, sparse layer to rebuild a vector of activations as a sum of a few learned directions. That is a sparse autoencoder. The method applies to MLP activations (the 2023 study of that small model) and to the stream (the 2024 study of Claude 3 Sonnet's middle layer). (d) Scale: dictionaries of about 1M, 4M and 34M features for Sonnet, with fewer than 300 active per token on average. (e) Causal evidence: clamping one feature, whose top activations are references to the Golden Gate Bridge, to 10 times its maximum makes the model describe itself as the bridge. The direction is used and is not merely correlated. (f) Limit: reconstructions explained at least 65% of the variance, so up to about a third was missing, and 65% of the 34M features never fired on a sample of 10 million tokens. Replacing GPT-4's activations with a 16M-feature reconstruction gave the loss of a model trained with about 10% of GPT-4's pretraining compute.
- **Boundary:** tracing whole computations is `reasoning-faithfulness`; auditing is `worst-case-behaviour`. One forward link each.
- **Sources:** https://transformer-circuits.pub/2023/monosemantic-features/index.html ; https://transformer-circuits.pub/2024/scaling-monosemanticity/ ; https://arxiv.org/abs/2406.04093
- **Figure 5.**

**Total: about 1,900-2,200 words with opening and hand-off.**

## Figures

### Figure 1. What three real MLP units respond to, and what a unit does (annotated real examples plus a computed panel)
- **Shows, left:** three units from Geva et al. (2020), Table 1, each with its trigger text and the matching span marked. One matches surface form, one a relation, one a topic.
- **Shows, right:** one unit in a 2D plane, with read direction $r$, write direction $w$, the vector $x$ and the result $x+\sigma(r\cdot x)\,w$. Use σ = ReLU with a small threshold. Hand-set, labelled illustrative.
- **Reader changes:** guesses each unit's pattern before revealing it; drags $x$ (or uses two sliders) and sees the write switch on only when $x$ points far enough along $r$.
- **Sourced (short excerpts):** k¹₄₄₉ ends with "substitutes" ("…there could be no substitutes"); k¹⁰₂₉₉₇ a "part of" relation ("He was also a part of the Indian delegation"); k¹⁶₁₉₃₅ TV shows ("The first season set that the episode was included in was as part of the"). Superscript = layer, counted from 1 in this paper.
- **Notice:** the unit's output is conditional in amount and fixed in direction. Caption: humans found a pattern in 65-80% of the retrieved prefixes, and these examples were chosen for clarity. The paper finds layers 1-9 mostly shallow and 10-16 more semantic.

### Figure 2. Where the parameters are (matrices drawn to scale)
- **Shows:** one block with each weight matrix as a rectangle to scale (for example d × d_ff), so parameters are area. Beside it, one stacked bar for the whole model: attention, MLP, embedding and output.
- **Reader changes:** presets (Olmo 3 32B, Olmo 3 7B, GPT-3 175B) first; then sliders for width, layers and MLP width ratio.
- **Formulas, printed in the figure (per block, small terms ignored):** attention $2d^2 + 2d\,d_{kv}$, where $d_{kv}$ is the total width of keys, equal to that of values; MLP $3\,d\,d_{ff}$ when gated, $2\,d\,d_{ff}$ when not. One-clause gloss: in some models several query heads share one key/value head to save memory (40 to 8 in Olmo 3 32B), which shrinks two of the attention matrices; the reason is in `long-context-attention`.
- **Configurations (sourced) and tests, in billions (attention / MLP / embedding+output / total):** Olmo 3 32B (d 5,120, 64 layers, d_ff 27,648, vocabulary 100,278, 40 query and 8 key/value heads) 4.03 / 27.18 / 1.03 / 32.23; Olmo 3 7B (d 4,096, 32 layers, d_ff 11,008, 32 key/value heads) 2.15 / 4.33 / 0.82 / 7.30; GPT-3 (d 12,288, 96 layers, d_ff 4d, ungated, one shared embedding matrix assumed, vocabulary 50,257) 57.98 / 115.96 / 0.62 / 174.56.
- **Notice:** doubling the width quadruples the area of every matrix in the block; doubling the layers doubles the total.

### Figure 3. Angles between random directions (live distribution)
- **Shows:** histogram of cosines between random unit vectors at dimension d, with the band |cos| < ε shaded.
- **Reader changes:** d (2 to 5,120, log scale), ε, and a resample button. Show the share of pairs outside the band and the theoretical $1/\sqrt d$.
- **Computed in the browser.** Cap at about 300 vectors for large d.
- **Notice:** by a thousand dimensions, almost everything is almost perpendicular to everything else.

### Figure 4 (SIGNATURE). Five features in two dimensions, trained live
- **Question:** when does the model prefer to share directions?
- **Model:** $h=Wx$, $x'=\text{ReLU}(W^\top h+b)$. W is 2×n, b has length n. Each $x_i$ is 0 with probability 1−p, otherwise uniform on [0,1]. Loss: mean over batch and features of $I_i(x_i-x'_i)^2$, with $I_i=0.9^i$, i = 0…n−1. This is the paper's setup.
- **Optimizer (tested for this lesson):** Adam, learning rate 3e-3, batch 1,024, 6,000 steps, W initialised normal × 0.3, b at 0. In the browser use batch 256, run several steps per frame and stop when the loss plateaus. Re-tune and re-check the regimes below. Write gradients by hand in typed arrays; W has 10 entries.
- **Expected end states for n = 5 (seed 0):** p = 1.0: two features of length 1 at right angles, the rest ≈ 0. p = 0.3: four of length ≈ 1 in two opposite pairs, the fifth ≈ 0. p = 0.05: five of length 1.10 to 1.14, about 72° apart, with bias ≈ −0.25. With the browser settings, the p = 1 and p = 0.05 results held on 4 of 4 seeds, p = 0.3 gave the two pairs on 3 of 4, and p = 0.1 gave the pentagon on 3 of 4. Use 0.05 for the pentagon.
- **Caution:** outcomes near the boundaries depend on the seed, and the caption should say so. Keep the 0.9 weighting by default: with equal importances the results are less regular. n = 8 at p = 0.05 stored five and dropped or shrank three, so do not promise that everything fits.
- **Layout:** left, the plane with one arrow per feature (colour by feature, one ordered ramp by importance, direct labels), moving as training proceeds. Middle, the n×n matrix $W^\top W$ as a diverging heatmap: diagonal = stored, off-diagonal = interference. Right, a "read-out test": the reader switches features on (chips) and sees true values against reconstructed ones with false readings marked. Stack at 390px.
- **Read-out test (presets, default "two apart" after check prompt 3):** each chosen feature is set to 1. Unit tests for the stored seed-0 pentagon, in order around it:

| Preset | Features on | Read-out of features 1 to 5 |
|---|---|---|
| One | 1 | 1.06, 0.18, 0, 0, 0.14 |
| Neighbours | 1, 2 | 1.50, 1.46, 0, 0, 0 |
| Two apart | 1, 3 | 0.04, 0.57, 0.03, 0, 0 |

  Neighbours are overstated but correctly identified. Two apart, both true features vanish and the silent one between them appears. The reason is visible in the plane: arrows 144° apart point partly against each other, and their sum points at the feature between them. Seeds 1 and 2 gave the same pattern.
- **Controls:** activity p (log slider, 1.0 to 0.02) is the primary control, with play/pause/restart. Under "More settings": number of features n (2 to 8) and new seed. Changing p continues from the current weights so the vectors visibly rearrange; restart retrains from scratch.
- **Initial state:** precomputed p = 0.05 pentagon beside a small still of the p = 1 solution, so the contrast is visible untouched.
- **Label:** `illustrative="Trained in your browser on synthetic data"`; source link to Elhage et al. 2022.
- **Notice:** nothing in the loss asks for sharing. Rarity alone makes it worthwhile. The price appears only when several features are on together, and the worst case is two that are not neighbours.

### Figure 5. Rebuilding a vector from a dictionary (live reconstruction)
- **Shows:** one activation vector as a strip of 100 signed cells. Below it, the sum of the dictionary directions chosen so far, then the remainder. A bar gives the share of variance explained.
- **Reader changes:** adds the best next direction, removes one, or tries another from the list.
- **Computed:** 200 random unit directions in 100 dimensions, fixed as a JSON constant. The target is 1.0, 0.7 and 0.5 times three of them, plus a part perpendicular to all three, sized so that the three together explain 70%. Coefficients by least squares. In our trial the greedy choice found the three, with 45%, 60% and 70% explained; the fourth to sixth directions added about 3 points each.
- **Label:** `illustrative="Constructed vector and dictionary, real arithmetic"`. A real autoencoder also has to *learn* its dictionary, from many vectors. State this in the caption, with the Sonnet result for comparison: at least 65% explained.
- **Notice:** three entries explain most of the vector. Further entries still help a little, although they had no part in building the vector. A good reconstruction therefore does not prove that every entry in it is meaningful, and the remainder is part of the model too.

## Terms introduced here

| key | term | definition |
|---|---|---|
| `activations` | Activations | The numbers a network computes while processing an input, as opposed to its weights, which stay fixed. |
| `mlp` | MLP (feed-forward layer) | The part of a transformer block that works on each position separately: many units each test the vector for a pattern and add a vector when it is present. |
| `neuron` | Neuron (MLP unit) | One hidden unit of an MLP: a direction it reads, a nonlinearity, and a direction it writes. |
| `feature` | Feature | A property of the input that the model represents, usually modelled as a direction in activation space. There is no agreed formal definition. |
| `superposition` | Superposition | Representing more features than there are dimensions by giving them nearly, but not exactly, perpendicular directions. |
| `interference` | Interference | The error that one active feature causes in the read-out of another because their directions overlap. It can add a false signal or cancel a true one. |
| `polysemantic` | Polysemantic | Said of a neuron that responds to several unrelated things. |
| `sparse-autoencoder` | Sparse autoencoder | A wide layer trained to rebuild a model's activations from a few active units, so that each unit's direction may match one feature. |

## Terms and ideas assumed

- `attention-residual-stream`: residual stream, attention, head, embedding, output step.
- `tokens-and-sampling`: vocabulary.
- `next-token-prediction`: loss as the measure of what is worth representing.

## Misconceptions to correct

1. **"d dimensions hold d concepts."** True of perpendicular directions read exactly; false when readers tolerate small errors and concepts are rare.
2. **"There is a neuron for each concept."** Some neurons are clean; many are mixtures. The better candidate unit is a direction.
3. **"Sparse autoencoder features are the model's true concepts."** They are one decomposition, dependent on dictionary size (a "San Francisco" feature splits into two, then eleven, in larger dictionaries), with a remainder left over.

## Check prompts

1. (Start of section 3) *Two random directions in 5,120 dimensions: what angle do you expect?* Close to 90°. The cosine is typically about 0.014, within a degree of perpendicular.
2. (Section 4, before Figure 4) *Five features, two dimensions. If all five are active on every input, what should the model do with the three least important?* Drop them. Interference would be constant, and would cost more than the extra features return.

3. (Section 4, before the read-out test) *In the pentagon, which pair breaks the read-out worse when both are on: two neighbours, or two features with one between them?* The second pair. Their directions partly oppose each other, so each cancels the other, and their sum points at the feature between them, which is off.

## Self-test questions

1. *What does the nonlinearity in an MLP contribute that a wider linear layer could not?* It makes a unit's write conditional on its test. Without it the layer is one linear map: nothing is detected, and no interference can be thresholded away.
2. *A model has a million features and 5,000 dimensions. Why is the number active at once the key quantity?* Read-out noise comes only from active features and grows like the square root of their number over the dimension. Inactive features contribute nothing.
3. *Why does a linear autoencoder not use superposition even when features are sparse?* With no threshold, interference cannot be removed, so its best solution is to keep the top d features, as PCA does.
4. *Which pair of concepts would you expect to be costly to store in overlapping directions: "Korean text" and "HTTP headers", or "Paris" and "France"?* Paris and France, since they are often active together and would disturb each other. If overlap with a related concept gives useful evidence, however, it may help, which is why correlated features complicate the toy picture.
5. *Clamping a feature changes the output as its label predicts. What does this show, and what does it not?* It shows that the direction causally affects behaviour in the expected way. It does not show that the label is complete, that the model uses the direction that way at normal strength, or that the dictionary covers everything.
6. *Olmo 3 32B has 84% of its parameters in MLPs, GPT-3 about 66%. What explains most of the gap?* Olmo's MLPs are gated and wide relative to its stream (three matrices, 5.4 times the width), and its attention shares keys and values among heads, which shrinks the attention part.
7. *Causal tracing finds that middle MLP layers matter for recalling a fact. Can you conclude that editing those layers is the best way to change it?* No. Hase et al. found that tracing results do not predict the best layer to edit. Where a computation matters and where it is best changed are different questions.

## Contested or unknown

- **Established:** superposition arises in toy models under sparsity; many neurons in language models are polysemantic; steering along learned directions changes behaviour.
- **Contested:** whether real models are best described as sparse sums of linear features. Some features are not one-dimensional: days of the week form a circle (Engels et al. 2024). Sparse autoencoders did not consistently beat simple baselines in probing tasks (Kantamneni et al. 2025).
- **Supported, not settled:** open LLMs show signs of strong superposition (Liu et al. 2025) and error-correction behaviour consistent with it (Ferreira da Silva and Heimersheim 2026).
- **Unknown:** how many features a large model has, and what the unexplained remainder contains.

## Optional depth (at most two)

1. **Why opposite pairs come first:** with one feature active, a negative overlap gives a negative read-out, which the ReLU sets to zero, so opposite directions interfere for free. Positive overlaps need a negative bias, which also shrinks true signals.
2. **Superposition and scaling laws:** Liu et al. propose that overlap between feature vectors makes loss fall roughly as one over model width. Mark as a proposal; link `scaling-laws`.

## Hand-off

We have the parts: attention routes information between positions, MLPs transform it within one, and the stream holds more than its width suggests. Do these parts combine into recognizable algorithms? The clearest known case also explains how a frozen network can learn from its prompt. Next: `in-context-learning`.

## Sources

| Title | Authors | Year | URL | Supports |
|---|---|---|---|---|
| Transformer Feed-Forward Layers Are Key-Value Memories | Geva et al. | 2020 | https://arxiv.org/abs/2012.14913 | Detect-then-write; real unit examples |
| Dissecting Recall of Factual Associations in Auto-Regressive Language Models | Geva et al. | 2023 | https://arxiv.org/abs/2304.14767 | Three steps of recall; attribute extraction by attention heads |
| Locating and Editing Factual Associations in GPT | Meng et al. | 2022 | https://arxiv.org/abs/2202.05262 | Mid-layer MLPs in recall: 6.6% against 1.6% at the last subject token; attention at the last prompt token |
| Does Localization Inform Editing? | Hase et al. | 2023 | https://arxiv.org/abs/2301.04213 | Limit of the localization claim |
| Toy Models of Superposition | Elhage et al. | 2022 | https://transformer-circuits.pub/2022/toy_model/index.html (arXiv 2209.10652) | Superposition, sparsity, geometry |
| From Data Statistics to Feature Geometry | Prieto et al. | 2026 | https://arxiv.org/abs/2603.09972 | Correlated features, constructive interference |
| Towards Monosemanticity | Bricken et al. | 2023 | https://transformer-circuits.pub/2023/monosemantic-features/index.html | Polysemantic neuron example |
| Scaling Monosemanticity | Templeton et al. | 2024 | https://transformer-circuits.pub/2024/scaling-monosemanticity/ | Dictionary sizes, dead features, 65%, steering |
| Scaling and evaluating sparse autoencoders | Gao et al. | 2024 | https://arxiv.org/abs/2406.04093 | GPT-4: 16M features, 10% compute-equivalent |
| Not All Language Model Features Are One-Dimensionally Linear | Engels et al. | 2024 | https://arxiv.org/abs/2405.14860 | Circular features |
| Are Sparse Autoencoders Useful? | Kantamneni et al. | 2025 | https://arxiv.org/abs/2502.16681 | Limits on downstream use |
| Superposition Yields Robust Neural Scaling | Liu, Liu, Gore | 2025 | https://arxiv.org/abs/2505.10465 | Optional depth; evidence in open LLMs |
| Evidence consistent with feature-specific error correction in LLMs | Ferreira da Silva, Heimersheim | 2026 | https://arxiv.org/abs/2606.24964 | Indirect evidence in LLMs |
| Olmo 3 32B configuration | Ai2 | 2025 | https://huggingface.co/allenai/Olmo-3-1125-32B/raw/main/config.json | Parameter count inputs |
| Language Models are Few-Shot Learners | Brown et al. | 2020 | https://arxiv.org/abs/2005.14165 | GPT-3 dimensions |

**Read in abstract only:** Hase, Prieto, Engels, Kantamneni, Liu, Ferreira da Silva. Open the paper before quoting any number from them.

**Notes for the writer.** The 300-active and 5,120-dimension figures come from different models (Claude 3 Sonnet's width is not published), so present √(k/d) = 0.24 as an illustration. Geva et al. (2023) studied GPT-2 XL and GPT-J on their own prompts, so present the Space Needle account as their mechanism applied to our example, not as a trace of it. GPT-2 small does give " Seattle" as its top continuation of the example, but only at 0.081, against 0.035 for "The building is in downtown" (our measurement), so do not use it as a demonstration of confident recall.
