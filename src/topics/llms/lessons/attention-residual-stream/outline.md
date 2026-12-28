# Outline: Attention and the residual stream

- **id:** `attention-residual-stream` (2.1)
- **Central question:** How does information get from one token to the place where it is needed?
- **Hard ideas (two only):** the residual stream as a running sum; attention as routing (where to read, separately from what to write).
- **Carried example:** "When Mary and John went to the store, John gave a drink to" → " Mary". It is a published case study (Wang et al. 2022), and the needed information demonstrably sits 12 tokens back. GPT-2 small splits it into 14 tokens, one per word plus the comma.
- **Layer numbering:** layers and heads are counted from 0, as in the papers. "Head 9.6" is head 6 of layer 9, and stops in the stream are labelled "after layer 9". Say this once, at Figure 1.
- **Sources checked:** 2026-12-28.

## After this lesson the reader can explain

1. Why the prediction after "to" cannot be made from the token "to" alone, and what has to be moved there.
2. What the residual stream is: one vector per position, which every layer reads from and adds to, and which the output step finally decodes.
3. How an attention head chooses where to read (query against key) separately from what it copies (value, then output matrix), and what several heads add.
4. Why a causal mask lets one training pass score every position at once, while generation still takes one pass per token.
5. Why attention weights show where a head read, and are not by themselves an explanation of the prediction.

## Opening

`tokens-and-sampling` ended with a table of probabilities and no account of the function that produces it. Open on the sentence. A competent reader continues it with "Mary". The last token is "to", which follows thousands of verbs and says nothing about Mary. The name is 12 tokens earlier and appears once, while the wrong candidate, John, appears twice and more recently. A bigram table fails here, and so does "repeat the most recent name". Something must carry the right name from position 2 to position 14. State what the reader will be able to explain.

GPT-2 small gives " Mary" 0.446, " them" 0.212, " the" 0.071, " John" 0.060. Swap the subject ("Mary gave a drink to") and " John" leads at 0.302 with " Mary" at 0.051. (Both measured for this lesson, see Data.) Across 100,000 generated sentences of this type, the paper reports the correct name scored above the other 99.3% of the time, with mean probability 49%.

## Sequence

### 1. Every position keeps a running vector (300-350 words)
- **Point:** the state of the computation is one vector per token position, and layers communicate only by adding to it.
- **Reasoning:** (a) A token id is looked up in a table and becomes a vector of fixed width: 768 numbers in GPT-2 small, 5,120 in Olmo 3 32B. (b) Each layer reads the vector through its own linear map, computes something and *adds* the result back. (c) So the final vector is a sum: embedding + everything written by every layer. This is the equation worth showing: $x_{\text{final}} = x_{\text{embed}} + \sum_\ell (\text{attention}_\ell + \text{MLP}_\ell)$. (d) Consequences: later layers can read anything an earlier one wrote; a contribution persists unless something writes its negative; the width is a shared, limited channel. Name it: residual stream.
- **MLPs:** a box labelled "transforms each position", opened in the next lesson.
- **One sentence each:** normalization rescales what a layer reads so that magnitudes stay workable; the plain sum is the baseline design and is now being modified (link `sparse-model-costs`).
- **Example/number:** widths and layer counts of GPT-2 small (12 layers) and Olmo 3 32B (64 layers).
- **Sources:** https://transformer-circuits.pub/2021/framework/index.html ; https://huggingface.co/allenai/Olmo-3-1125-32B/raw/main/config.json
- **Figure:** none yet. The next section shows the stream at work.

### 2. The prediction forms inside the stream (300-330 words)
- **Point:** the output step is a comparison of the final vector with a vector for every vocabulary token, and applying it early shows the guess being built.
- **Reasoning:** (a) Output step: dot product of the final vector with one learned vector per vocabulary token gives the logits; softmax gives probabilities. (b) Since every layer writes to the same space, the same step can be applied at any depth. (c) In GPT-2 small the guess after "to" goes from noise, to " drink" (after layers 4 and 5), to " them" (0.836 after layer 8). " Mary" is below 0.001 until then, jumps to 0.231 after layer 9 and reaches 0.607 after layer 10. (d) So something in layer 9 or close to it brought Mary's name to this position. The MLP box works on one position at a time, so it cannot have done it alone. (e) The last layer then lowers " Mary" to 0.446. Wang et al. find heads in the last two layers (10.7 and 11.10) that write *against* the name, and speculate that they hedge against costly mistakes. This is a possible cause, not one we measured for this sentence. It does show that a contribution to the sum can be negative.
- **Caveat:** the early-decoding method (logit lens) assumes that intermediate states use the final layer's coordinates. Belrose et al. show that it fails on some models (BLOOM, GPT-Neo) and is biased. It is a view, not a readout of "thoughts".
- **Sources:** https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens ; https://arxiv.org/abs/2303.08112
- **Figure 1.**

### 3. Attention: one position reads from others (500-600 words, the core)
- **Point:** a head answers two separate questions, where to read and what to copy.
- **Reasoning:** (a) Requirement: the source must be chosen by content, since names appear anywhere. A fixed offset cannot work. (b) Each position emits a *query* (what I am looking for) and a *key* (what I can be found by), both linear functions of its stream vector. Their dot product scores every pair. (c) Softmax turns one position's scores into weights that sum to 1. Division by $\sqrt{d_k}$ keeps the scores from growing with dimension and saturating the softmax. (d) The weights average the *values*, a third linear function: what is sent if I am read. An output matrix then writes the average into the reader's stream. (e) Show $\text{out}_i=W_O\sum_j A_{ij}v_j$ with $A_i=\text{softmax}_j(q_i\cdot k_j/\sqrt{d_k})$ and read it aloud: "match queries to keys to decide the mix, then send the mixed values". (f) The separation matters. Changing keys changes who is read and leaves the message alone; changing values does the reverse.
- **Relative distance, one sentence:** the match can also depend on how far apart two tokens are; the mechanism is in `long-context-attention`.
- **Worked numbers (hand-set, illustrative):** Figure 2. A query for "a name" weights all three name tokens equally at 0.298, so John, who appears twice, wins by 0.60 to 0.30. Leave the reader with that wrong answer. The next section repairs it.
- **Source:** https://arxiv.org/abs/1706.03762
- **Figure 2 (signature).**
- **Check prompt 1 here.**

### 4. Several heads, several layers: how the name arrives (350-400 words)
- **Point:** useful routing is built by heads that write information which later heads use to aim.
- **Reasoning:** (a) One softmax gives one mixture, so a layer runs many heads in parallel, each with small query/key/value vectors (GPT-2 small: 12 heads of 64 dimensions; Olmo 3 32B: 40 heads of 128) and all adding to the same stream. (b) Return to stage 1 of Figure 2, where the wrong name wins. The query is a linear function of the stream at "to", so anything an earlier head adds to that stream shifts the query. A note saying "John is repeated" is enough: the weight on " Mary" goes from 0.30 to 0.83. (c) GPT-2 small does this. One group of heads detects that John is repeated, a second writes a suppressing signal at "to", and a third, the *name movers* (9.6 and 9.9 among them), attends to the remaining name and copies it. Layer 9 is where " Mary" jumped in Figure 1. (d) This is why depth matters: layer 9 can aim only with what layers 0-8 have written. One sentence: depth is fixed, so the number of such serial steps per token is limited (link `chain-of-thought`). (e) Causal check: stop only the last position from reading " Mary", in every layer, and p(" Mary") falls from 0.446 to 0.046. Stop it reading " and" and it stays at 0.412.
- **Honesty:** the paper finds 26 heads in 7 classes for this one task, in a small model, and says that gaps remain. Heads have no names at training time; the roles are interpretations tested by intervention.
- **Misconception 1 goes here** (attention weights as explanations), using the first token's large weight in Figure 3.
- **Source:** https://arxiv.org/abs/2211.00593
- **Figure 3.**

### 5. The mask: training reads everything at once, generation cannot (200-230 words)
- **Point:** forbidding attention to later positions makes every position a valid prediction problem, which is the source of training parallelism.
- **Reasoning:** (a) Training knows the whole text. If position 5 could read position 6, predicting token 6 would be copying. Later positions therefore get a score of minus infinity, so their weight is exactly 0. (b) One pass then yields a legitimate prediction at every position: about 8,192 for each of Olmo 3's training sequences. (c) In generation, token t+1 does not exist until it is sampled, so the passes are sequential. The parallelism came from already knowing the answers. (d) Earlier positions never change when a token is appended, because they cannot see it. State the fact; its use in reducing cost is `inference-cost`.
- **One clause:** a position *may* read all of its past, but many models restrict this. In Olmo 3, three of every four layers see only the last 4,096 tokens (link `long-context-attention`).
- **Source:** https://arxiv.org/abs/2512.13961 (Table 35, sequence length)
- **Figure 4. Check prompt 2.**

### 6. What a head cannot do (120-150 words, hand-off)
- **Point:** where a head reads depends on content, but what it sends from a source is a fixed linear function of what is already there. It cannot test a combination of conditions within one position. That is the MLP's job.
- **Reasoning:** "Mary" was in the prompt, so routing and copying could solve the sentence. In "The Space Needle is in downtown", the answer " Seattle" is nowhere in the text, so copying is not enough. Some of the missing knowledge can sit in a head's own value and output matrices, which are learned weights too. Do not say that attention holds no facts.

**Total: about 1,900-2,200 words.**

## Figures

### Figure 1. The guess after "to", layer by layer (annotated real output)
- **Shows:** a vertical stream for the last position, read from bottom to top. Each of the 13 stops (embedding, after layer 0, … after layer 11) prints its top guess as large text, tinted by probability. Beside it and sharing the vertical axis, lines for p(" Mary"), p(" them"), p(" drink") and p(" the"). A mark at layer 9 reads "heads 9.6 and 9.9 act here".
- **Reader changes:** selects a stop to see its values. No slider is needed, since the whole column is visible at once.
- **Computed/sourced:** measured from GPT-2 small, stored as a JSON constant. Label "Measured with GPT-2 small for this lesson".
- **Notice:** plausible but generic guesses come first. The name is absent until after layer 9, and the last layer takes some of it back.

### Figure 2 (SIGNATURE). Why the head picks the right name
- **Form:** live calculator with a small 2D vector plane, in two stages.
- **Question:** the head at "to" looks for a name. How does it come to skip John?
- **Tokens (6):** `Mary` `and` `John` `John` `gave` `to`, a shortened form of the carried sentence. The reading position is `to`. All vectors are hand-set: `illustrative="Hand-set vectors, real attention arithmetic"`.
- **Vectors:** key axis 1 = "is a name", key axis 2 = "John (+) / Mary (−)". Keys: Mary (1,−1), each John (1,1), others (0,0). Values are 2D, axes "Mary" and "John": Mary (1,0), each John (0,1), others (0,0). $d_k=2$. Query from "to" alone: (3,0), "a name". The note "John is repeated" adds (0,−2); "Mary is repeated" adds (0,+2).
- **Expected results (unit tests):**

| Stage | Query | Weights, in token order | Output (Mary, John) |
|---|---|---|---|
| 1. No note | (3,0) | 0.298, 0.036, 0.298, 0.298, 0.036, 0.036 | (0.30, 0.60) |
| 2. "John is repeated" | (3,−2) | 0.829, 0.024, 0.049, 0.049, 0.024, 0.024 | (0.83, 0.10) |

- **Primary control:** "Note from an earlier head": none / John is repeated / Mary is repeated. The third option also changes the fourth token to `Mary`, and John wins by 0.83 to 0.10. Start at stage 1, with the wrong name ahead.
- **Second control:** drag the query, or use its x and y sliders. Under "More settings": edit keys or values, and reset.
- **Layout, left to right (stacked at 390px):** (a) token row with weight as `--seq` fill and the number under each token, plus arcs from `to` whose thickness is the weight; under `to`, its stream drawn as a sum, "to" + "John is repeated"; (b) key plane, −3 to 3 on both axes, with the key dots (coincident ones offset and labelled together) and the query as an arrow built from its two parts; (c) output bar pair (Mary, John), stacked by source token.
- **Notice:** the note changes no key and no message. It only turns the query, and the output flips. Editing a value does the reverse: the output changes and the weights do not.
- **Implementation:** SVG, pure function `attend(q,K,V)` tested on the numbers above. Pointer events plus arrow keys on focused handles.

### Figure 3. Cut one connection (intervention on a real model)
- **Form:** annotated real text, with a paired bar for p(" Mary") and p(" John").
- **Shows:** the 14 tokens with a real head's attention from "to" (head 9.6, meaning layer 9, head 6: When 0.33, Mary 0.49, John 0.12, second John 0.06). Clicking a token blocks the final position from reading it in all layers.
- **Data:** precomputed (table below). Published roles are sourced to Wang et al.; the interventions are ours. Say so in the caption.
- **Before the first cut:** ask the reader to pick the token whose loss will hurt " Mary" most. "When" and " drink" both beat " Mary".
- **Limit, in the caption:** blocking a source rescales the remaining weights and disturbs every head at that position at once. The drop mixes "lost this information" with "upset the other heads". "When" is the clear case.
- **Notice:** " Mary" matters and " and" does not. "When" gets a third of the head's weight and has no name to give: the first token often acts as a resting place (an "attention sink", Xiao et al. 2023), and blocking it breaks the model in general (both names near 0). Blocking " drink" also hurts, for a different reason, which is why one intervention is not a full explanation.

### Figure 4. Training pass against generation (side-by-side, animated once)
- **Shows:** left, a lower-triangular grid of allowed reads with all predictions graded in pass 1. Right, the same grid growing a row per pass.
- **Reader changes:** the main control is "mask off" for training: the cells above the diagonal open, and those that hold a position's own answer are marked as leaks. Step/play runs the generation side. Text length is fixed at 8 tokens.
- **Computed:** passes and graded predictions. Schematic, no timing claims.
- **Notice:** same triangle and same weights; the difference is whether the next token is already known.

## Data for figures (measured 2026-12-28 for this lesson; not published results)

Setup: Hugging Face `gpt2` (124M), `transformers`, eager attention, no start token added. Early decoding applies the final layer norm and output matrix to the last position. Blocking adds −∞ to the attention scores from the last position to one source token in all 12 layers.

| Stop | Top guess | " Mary" | " them" | " drink" | " the" |
|---|---|---|---|---|---|
| embedding | " destro" 0.744 | 0.000 | 0.000 | 0.000 | 0.000 |
| after layer 0 | " get" 0.164 | 0.000 | 0.000 | 0.001 | 0.012 |
| after layer 1 | " get" 0.161 | 0.000 | 0.000 | 0.002 | 0.013 |
| after layer 2 | " be" 0.079 | 0.000 | 0.000 | 0.009 | 0.034 |
| after layer 3 | " fill" 0.221 | 0.000 | 0.000 | 0.083 | 0.040 |
| after layer 4 | " drink" 0.200 | 0.000 | 0.000 | 0.200 | 0.035 |
| after layer 5 | " drink" 0.306 | 0.000 | 0.001 | 0.306 | 0.022 |
| after layer 6 | " accompany" 0.274 | 0.000 | 0.003 | 0.116 | 0.048 |
| after layer 7 | " the" 0.485 | 0.000 | 0.040 | 0.003 | 0.485 |
| after layer 8 | " them" 0.836 | 0.000 | 0.836 | 0.000 | 0.054 |
| after layer 9 | " them" 0.758 | 0.231 | 0.758 | 0.000 | 0.003 |
| after layer 10 | " Mary" 0.607 | 0.607 | 0.367 | 0.000 | 0.005 |
| after layer 11 | " Mary" 0.446 | 0.446 | 0.212 | 0.000 | 0.071 |

p(" John") is 0.009 after layer 10 and 0.060 after layer 11.

| Blocked source | p(" Mary") | p(" John") |
|---|---|---|
| none | 0.446 | 0.060 |
| When | 0.001 | 0.000 |
| Mary | 0.046 | 0.126 |
| and | 0.412 | 0.067 |
| John (1st) | 0.426 | 0.019 |
| went | 0.475 | 0.060 |
| to | 0.458 | 0.060 |
| the | 0.452 | 0.059 |
| store | 0.470 | 0.058 |
| , | 0.473 | 0.068 |
| John (2nd) | 0.160 | 0.086 |
| gave | 0.241 | 0.068 |
| a | 0.411 | 0.055 |
| drink | 0.025 | 0.004 |

Attention from "to": head 9.9 puts 0.36 on When, 0.36 on Mary, 0.13 on each John. Head 9.6 as above. Head 8.6 (listed in the paper as a suppressor of the repeated name) puts 0.60 on the second John, 0.27 on When and 0.06 on Mary.

## Terms introduced here

| key | term | definition |
|---|---|---|
| `embedding` | Embedding | The learned vector that stands for a token when it enters the network. |
| `residual-stream` | Residual stream | The running vector at each token position. Every layer reads from it and adds its output to it. |
| `attention` | Attention | The operation by which one position reads from others: it scores them, turns the scores into weights, and takes a weighted average of what they send. |
| `query-key-value` | Query, key, value | Three linear functions of a position's vector: what it is looking for, what it can be found by, and what it sends if read. |
| `attention-head` | Attention head | One independent copy of attention with its own query, key, value and output matrices. A layer runs many in parallel. |
| `causal-mask` | Causal mask | The rule that a position may read only itself and earlier positions, enforced by giving later positions zero weight. |
| `unembedding` | Output step (unembedding) | The final comparison of a position's vector with a learned vector for every vocabulary token, which gives the logits. |

`name mover` and `logit lens` are explained in passing and are not glossary terms.

## Terms and ideas assumed

- `next-token-prediction`: the model as a conditional distribution; cross-entropy at every token.
- `tokens-and-sampling`: token, vocabulary, logits and softmax output, the autoregressive loop.

## Misconceptions to correct

1. **"Attention weights tell you why the model answered."** They tell you where one head read. What was sent depends on the values, other heads act too, and a high weight on the first token often means that the head has little to fetch. Intervention is stronger evidence.
2. **"Each layer replaces the representation with a better one."** Layers add to it. That is why early writes stay readable.
3. **"Transformers process text in parallel, so generation is parallel."** Only when the text is already known.

## Check prompts

1. (Section 3) *You double every value vector in a head and leave queries and keys alone. Which tokens does it read from now?* The same ones with the same weights. Its contribution to the stream doubles.
2. (Section 5) *Without a mask, training loss would fall almost to zero. Why would the model be useless for generation?* It would learn to copy the next token from the input, and in generation that token is not there.

## Self-test questions

1. *Why can an MLP that acts on each position separately never produce "Mary" at the final position by itself?* Its input is that position's vector. Until some attention head has written information from the "Mary" position into it, nothing there distinguishes Mary from any other name.
2. *Two heads in the same layer both need information that the other produces. Can this work?* No. Both read the stream as it was before the layer and add their outputs together. One must sit in a later layer.
3. *Why use separate query and key vectors rather than comparing the stream vectors directly?* What a position is looking for differs from what it is. "to" looks for a name and is not one. A direct dot product is also symmetric, whereas reading has a direction.
4. *A head's attention pattern is identical on two inputs, yet it writes different things. How?* The pattern fixes only the mixture. The values come from the source positions' vectors, which may differ.
5. *Why does one training pass on 8,192 tokens give about 8,192 training signals rather than one?* The mask makes each position's vector depend only on its own past, so each prediction is legitimate and all are computed together.
6. *Decoding an intermediate layer gives nonsense in some models. Does this show that nothing useful is computed there?* No. The decoder assumes the final layer's coordinates, and information stored in other directions is invisible to it.
7. *Blocking the last position from reading " drink" lowers p("Mary") from 0.45 to 0.03. Does "drink" carry Mary's name?* Not necessarily. It may supply other information needed to predict a recipient. A single cut shows dependence, not the content of what was carried.

## Contested or unknown

- How far attention patterns explain behaviour is long disputed; the lesson takes the position that they are hypotheses to be tested by intervention.
- Fully traced circuits exist for narrow tasks in small models. Whether large models use such clean division of labour is unknown.
- Early decoding is a useful diagnostic with known failures, not an established account of how models compute.

## Optional depth (at most two)

1. **Why divide by √d_k:** for independent unit-variance components the dot product has variance d_k, so unscaled scores grow with dimension, the softmax saturates and its gradients vanish (Vaswani et al., section 3.2.1).
2. **A head as two matrices:** $W_Q^\top W_K$ decides where, $W_O W_V$ decides what. With the pattern fixed, the head is linear and of low rank (Elhage et al.).

## Hand-off

Attention can route and copy what the context contains. "The Space Needle is in downtown" needs a fact that is not in the prompt. Where is it kept, and what writes it into the stream? Next: `features-superposition`.

## Sources

| Title | Authors | Year | URL | Supports |
|---|---|---|---|---|
| Attention Is All You Need | Vaswani et al. | 2017 | https://arxiv.org/abs/1706.03762 | Attention formula, scaling, heads, mask |
| A Mathematical Framework for Transformer Circuits | Elhage et al. | 2021 | https://transformer-circuits.pub/2021/framework/index.html | Residual stream as a channel, where/what separation, additive heads |
| Interpretability in the Wild | Wang et al. | 2022 | https://arxiv.org/abs/2211.00593 | The Mary/John circuit; 26 heads, 7 classes, 99.3%, 49%; heads that write against the name |
| Efficient Streaming Language Models with Attention Sinks | Xiao et al. | 2023 | https://arxiv.org/abs/2309.17453 | Strong attention to the first tokens regardless of their meaning |
| interpreting GPT: the logit lens | nostalgebraist | 2020 | https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens | Decoding at each depth |
| Eliciting Latent Predictions with the Tuned Lens | Belrose et al. | 2023 | https://arxiv.org/abs/2303.08112 | Failures and bias of early decoding |
| Olmo 3 | Olmo Team | 2025 | https://arxiv.org/abs/2512.13961 | Width, layers, heads, sequence length, 4,096-token window |

**Not verified:** no published figure was found for this exact sentence, so its probabilities rest on our own run.
