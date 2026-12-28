# Outline: Learning from the prompt

- **id:** `in-context-learning` (2.3)
- **Central question:** How can a network with frozen weights pick up a new task from examples in its context?
- **Hard ideas (two only):** the induction head as a two-layer algorithm; in-context learning as posterior inference over tasks.
- **Carried example:** a number-to-number prompt, `8 → 4, 10 → 4, 12 → 6, 16 → 5, 360 → ?` (number of divisors; 360 → 24).
- **Role in the course:** first statement of "teach or elicit?".
- **Sources checked:** 2026-12-28.

## After this lesson the reader can explain

1. What in-context learning is, and why "the weights did not change" does not mean that nothing was computed from the examples.
2. How two attention heads in different layers implement "find the last time this happened and copy what came next", and why one layer cannot.
3. What evidence ties these heads to in-context learning, and where it weakens for large models.
4. How examples act as evidence about which task is being asked for, and when that account is exact.
5. The difference between recognizing a known task and learning a new mapping, and an experiment that separates them.

## Opening

Show the prompt. Nothing states the rule. A model that continues it with 24 has inferred "count the divisors" from four lines, and not one weight has changed. `tokens-and-sampling` showed a real case and its limits: after three solved divisor questions, Qwen2.5 1.5B always answered with a plain number, gave 24 a probability of 30%, and ranked 18 above it at 35%. The effect can be large. Asked to remove random symbols inserted into a word, GPT-3 175B got 8.3% right with no examples, 45.4% with one and 67.2% with 100. Training was already over in all cases. What the examples contributed, the rule or only the form of the answer, is left open here and taken up in section 5. `features-superposition` ended by asking whether the parts combine into algorithms. This is the best-understood case.

## Sequence

### 1. Learning without changing weights (200-250 words)
- **Point:** the examples act through the activations. The same frozen function receives a different input.
- **Reasoning:** (a) Two meanings of learning: a lasting change to weights, or behaviour that improves with data seen. In-context learning is the second only. It disappears when the context does. (b) It can be measured without any task: predictions late in a document should be better than early ones. Following Olsson et al., take the loss at token 50 minus the loss at token 500, so that a larger gap means more in-context learning. Losses in this lesson are in nats (1 nat = 1.44 bits). (c) So the question becomes concrete: what computation turns earlier tokens into better predictions? Start with the simplest prompt that cannot be solved from memory.
- **Numbers:** the GPT-3 result above. https://arxiv.org/abs/2005.14165 (Table 3.10; example counts in Table H.1). Its three-digit addition scores belong to `tokens-and-sampling`.
- **Figure:** none. The numbers sit in the opening, in a sentence.

### 2. The simplest case: a random sequence, repeated (450-500 words)
- **Point:** two heads in sequence suffice to continue any repeated pattern, including one never seen in training.
- **Reasoning:** (a) Test: 50 random tokens, then the same 50 again. No memorized statistics help. (b) Measured result: GPT-2 small averages 13.0 nats per token on the first copy, worse than the 10.8 nats of a uniform guess, because random text violates its expectations. On the second copy, from its second token on, it averages 0.23 nats and its top guess is right 98.8% of the time. (c) Rule needed: at the current token A, find an earlier A, look at what followed it (B), predict B. (d) Why one head cannot do it: the head must attend to B *because A came before B*, but B's own vector says nothing about its predecessor. (e) Two steps. A head in an earlier layer, at every position, copies in the identity of the previous token, so B's vector now says "after A". A later head asks "who is after A?", finds B by its key, and copies B into the prediction. This is composition through the residual stream: the first head's write becomes the second head's key. (f) Name it: induction head. Rule: [A][B] … [A] → [B]. (g) It is a procedure, not a stored table, so it works for any A and B. (h) After Figure 2, name the real pair in GPT-2 small: head 4.11 writes "before me", and 5.1, 5.5 and 6.9 do the matching (layers counted from 0, as in `attention-residual-stream`).
- **Sources:** https://transformer-circuits.pub/2021/framework/index.html ; measurements ours.
- **Figure 1 (signature) and Figure 2. Check prompt 1 before step (d).**

### 3. The ability appears abruptly in training (330-380 words with the note)
- **Point:** models acquire these heads and most measured in-context learning in the same short window.
- **Reasoning:** (a) In Olsson et al., for models with more than one layer, the gap between token 50 and token 500 rises from under 0.15 to about 0.4 nats between about 2.5 and 5 billion training tokens, then stays there. Induction heads form in the same window, and the loss curve shows a visible bump. One-layer models do not show it. (b) Figure 3 shows the same event in a model small enough to train for this lesson. Most of the improvement waits until the two heads work together, since either is of little use alone. Mark this last reason as our reading. (c) Causation: removing these heads from small attention-only models removes nearly all of the measured ability. For small models with MLPs the authors call the claim that these heads do most of the work only suggestive. (d) There are no removal experiments at large scale, so there the case rests on correlation and on analogy with the small models.
- **`<Note kind="contested">`, 60-80 words, directly after (d):** in 12 models up to 7B, removing *function-vector* heads, which carry a compact code for the task, harms few-shot accuracy much more than removing induction heads, especially in larger models. Some of these heads start as induction heads during training. The earlier claim used a different measure (the loss gap), and the measure explains much of the disagreement.
- **Boundary:** the training run itself is next. Use only the shape of the curve.
- **Sources:** https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html (arXiv 2209.11895) ; https://arxiv.org/abs/2502.14010
- **Figure 3.**

### 4. From copying to inferring the task (500-550 words)
- **Point:** when examples share a rule instead of a token, prediction amounts to weighing the rules that could have produced them.
- **Reasoning:** (a) Literal induction fails on the divisor prompt: 360 has not appeared before. A looser match ("same kind of thing, similar context") extends the idea, and some induction heads in a 13B model do translate or match abstract patterns. (b) A different level of description is more useful here: ask what an ideal predictor would do. Pretraining documents come from many sources, each with its own regularity, and predicting well means inferring the source from the text so far. (c) Then a prompt is evidence: $p(\text{answer}\mid\text{prompt})=\sum_{\text{task}} p(\text{answer}\mid\text{task},\text{input})\;p(\text{task}\mid\text{examples})$. Read it as "average the answers of every task, weighted by how well each explains the examples". (d) Run it: `8 → 4` fits "half", "count of numbers coprime to n" and "number of divisors". `10 → 4` removes "half". `12 → 6` removes the coprime count. Each example discriminates between tasks; it need not teach the rule. (e) Xie et al. prove a version of this for a synthetic world in which documents are generated by a mixture of hidden Markov models, even though prompts look unlike documents. For real models it is a hypothesis, and Falck et al. (2024) report violations of properties that exact Bayesian prediction must have. (f) Mechanism and ideal are different levels: induction heads describe a circuit, the posterior describes what a good circuit would approximate.
- **Prior matters:** a task that was common in training wins with few examples.
- **Numbers against the ideal:** four examples suffice for the ideal reasoner in Figure 4. The real 1.5B model of the opening gave 24 only 30%. Inferring the task and carrying it out in one pass are separate demands.
- **Sources:** https://arxiv.org/abs/2111.02080 ; https://arxiv.org/abs/2406.00793
- **Figure 4. Check prompt 2 before revealing the third example.**

### 5. Recognizing a task or learning one? (380-430 words)
- **Point:** the difference is where the information comes from, the prior or the prompt, and corrupting the labels separates the two.
- **Reasoning:** (a) Join it to section 4. *Recognition* means that the posterior settles on a task that already had substantial prior mass. *Learning* means that the candidates form a flexible family (any assignment of labels, any linear function) and the examples fix its parameters. Both can be described as weighing hypotheses, so this is a matter of degree. A flexible family spreads its prior thinly and needs more evidence. (b) Return to the divisors. The function was in the training data, so the examples mostly select it. Change the rule to "divisors plus 3" and the offset has to come from the prompt (Figure 4, second setting). (c) First contrast, random labels. If examples only point to a known task, wrong labels should matter little. Across many classification and multiple-choice datasets they cost only 0-5 points in the models of Min et al. (2022). The examples still supply the format, the possible answers and the kind of input, which may also be part of GPT-3's jump in the opening. (d) Second contrast, labels that carry information only in the prompt. With arbitrary symbols as labels, performance grows with model size and number of examples (Pan et al., one clause). With all labels flipped, text-davinci-002, an instruction-tuned model, falls from 90.3% to 22.5% against the true labels: it followed the prompt over its prior. Base GPT-3 models, the 175B included, fell only to guessing. (e) Size is not the whole account. In the same study a base PaLM model fell to 31%, while its instruction-tuned versions stayed near guessing. Later training changes the ability as well.
- **Name the recurring question:** did this *teach* the model something or *elicit* what was there? In these terms: did the information come from the signal or from the prior? The same question is asked of fine-tuning (`supervised-fine-tuning`) and of RL (`teach-or-elicit`).
- **Sources:** https://arxiv.org/abs/2202.12837 ; https://arxiv.org/abs/2305.09731 ; https://arxiv.org/abs/2303.03846
- **Figure 5.**

**Total: about 2,000-2,300 words with opening and hand-off.**

## Figures

### Figure 1 (SIGNATURE). Two heads continue a pattern they have never seen
- **Form:** stepped mechanism that computes the real algorithm on a sequence the reader can edit.
- **Question:** why does it take two layers?
- **Sequence:** 5 nonsense tokens, then the first 3 again: `vek` `tor` `lim` `osk` `pru` | `vek` `tor` `lim` → expected ` osk`. The reader can shuffle, or edit a token through a picker of 8 nonsense tokens.
- **State per position (drawn as a two-slot card, the residual stream):** slot 1 "I am: X" (from the embedding), slot 2 "Before me: Y" (empty until layer 1 writes it). Colour marks token identity throughout.
- **Steps:**
  1. *Input.* Only slot 1 is filled. The current position (last `lim`) must predict.
  2. *Layer 1, previous-token head.* Each position reads the one before it and fills slot 2. Arcs of length 1 appear.
  3. *Layer 2, match.* The current position's query is "who has `lim` before them?". Show scores against slot 2 of every earlier position; `osk` is the only match.
  4. *Layer 2, copy.* The value sent is slot 1 of the matched position; the prediction bar for `osk` rises.
  5. *Remove layer 1* (toggle, available at any step). Slot 2 is empty, every key matches equally, attention is spread evenly and the prediction is no better than token frequency.
- **Computation:** one-hot vectors over 8 tokens for each slot; score = β·(query·slot 2) with β = 8; softmax over earlier positions; output = weighted sum of slot-1 vectors, shown as probabilities. The first position has an empty slot 2. Unit tests: with layer 1 on, the weight on `osk` exceeds 0.99 (one match among 7 earlier positions: e⁸/(e⁸+6) ≈ 0.998). With it off, each earlier position gets 1/7.
- **Second mode, "ambiguous":** a token that occurred twice with different successors (`tor` `lim` … `tor` `osk` … `tor`) splits the weight equally. This prepares section 4: evidence is weighed.
- **Label:** `illustrative="Idealized heads, computed exactly"`. Caption: trained heads are noisier, and they may also attend to their own position, which this idealized head excludes.
- **Layout:** cards in a row, arcs above, prediction bars at the right; at 390px cards wrap in two rows of four and arcs are replaced by a highlighted source card. Use `Stepper` with keyboard control.
- **Notice:** in step 3 the match is on "before me", which only layer 1 could have written.

### Figure 2. A real model meets the repeat (measured data chart)
- **Shows:** GPT-2 small's average loss at each position over the 50-token random sequence and its repeat, with a line at the uniform guess (10.8 nats). A companion strip shows the 144 heads by induction score.
- **Reader changes:** hovers positions; switches the strip between "attends to previous token" and "attends to token after the last match".
- **Data:** measured for this lesson (below). Label it so.
- **Notice:** the drop happens within two or three tokens of the repeat. Head 4.11 is a near-perfect previous-token head and the strong induction heads all sit in later layers. Label 4.11 and 5.5, 5.1, 6.9 as the pair of steps from Figure 1.

### Figure 3. The moment the two heads connect (real training run of a tiny model)
- **Shows:** three aligned panels sharing an axis of training steps: loss, early-minus-late gap, and the attention scores of the two heads. Beside them, the attention matrix of the second-layer head on one repeated sequence at the selected checkpoint.
- **Reader changes:** scrubs through about 40 stored checkpoints; switches between the two-layer and the one-layer model.
- **Computed offline:** a from-scratch model of about 12,000 parameters on synthetic tokens, trained in numpy in about 80 seconds. No pretrained language model is involved. Setup and trial results are under "Data for Figure 3". Rerun with denser checkpoints and store the curves and matrices as JSON.
- **Label:** `illustrative="Tiny model trained on synthetic sequences for this lesson"`. The caption gives the published large-scale result in words (2.5 to 5 billion tokens, under 0.15 to about 0.4 nats, Olsson et al.) and says that our steps and levels do not correspond to theirs.
- **Notice:** the diagonal stripe appears in the matrix as the loss drops. The one-layer model improves smoothly and never gets the stripe. Three quantities moving together is a co-occurrence; the cut in the data below is the stronger evidence.

### Figure 4. Which rule is it? (live Bayesian calculation)
- **Shows:** posterior bars over candidate tasks, and the resulting prediction for 360.
- **Reader changes:** adds examples one at a time; switches the true rule between "divisors" and "divisors + 3"; switches the hypotheses between "listed tasks only" and "listed tasks plus an offset". Under "More settings": edits outputs and the prior on each task.
- **Computed:** tasks and default prior: half of n (0.5), count of numbers up to n coprime to n (0.1), number of divisors (0.1), "something else" (0.3). Likelihood of an example: 0.95 if the task's answer matches, otherwise 0.05/100; "something else" assigns 1/100 to any answer. Tests (half / coprime / divisors / else): after `8→4`: 0.7111, 0.1422, 0.1422, 0.0045. After `10→4`: 0.001, 0.499, 0.499, 0.000. After `12→6`: 0.003, 0.001, 0.997, 0.000. Predictions for 360: half 180, coprime 96, divisors 24. With "divisors + 3" (`8→7`, `10→7`), "something else" reaches 0.896 and then 0.994.
- **Second setting, listed tasks plus an offset:** each listed task f gives 10% of its prior to the family f(n) + c, spread evenly over c = −5 to 5 without 0. Tests with "divisors + 3": after `8→7`, half + 3 has 0.475, coprime + 3 and divisors + 3 have 0.095 each, "else" 0.300. After `10→7`: coprime + 3 and divisors + 3 have 0.491 each, "else" 0.016. After `12→9`: divisors + 3 has 0.997, and the prediction for 360 is 27. With the plain divisor examples the results above are unchanged to within 0.001.
- **Label:** illustrative prior, exact arithmetic. This is an ideal reasoner, not a measured model.
- **Notice:** the first example leaves the favourite in front; the second overturns it. With listed tasks only, an unlisted rule ends in "none of these". Add the family and the same examples find the offset. Nothing in the arithmetic changed except what the reasoner was prepared to consider.

### Figure 5. Three ways to corrupt the labels (annotated examples plus results)
- **Shows:** one sentiment prompt in four versions (correct, random, arbitrary symbols, flipped) and, for each, what a pure recognizer and a pure learner would do, next to the reported finding.
- **Reader changes:** picks the version and predicts before revealing.
- **Sourced:** 0-5 points (Min et al.); for flipped labels, average over binary tasks with 16 examples per class (Wei et al.): 90.3% → 22.5% for text-davinci-002, labelled "instruction-tuned", and "falls to guessing, not below" for base GPT-3 up to 175B; size trend for symbols (Pan et al., in words; no plot values were read). The prompt text is constructed: label it.
- **Figure note:** with hundreds of examples or more, Agarwal et al. find that a strong prior can be overridden even where few examples fail.
- **Notice:** only the last two versions can show learning. High accuracy with correct labels cannot distinguish the two.

## Data for Figure 2 (measured 2026-12-28 for this lesson; not published results)

Setup: `gpt2` (124M). 100 sequences, each a start token (`<|endoftext|>`), 50 tokens drawn uniformly from ids 1,000-39,999, then the same 50 again. Seed 0. Mean loss in nats by predicted position:

First copy (1-50): 14.4, 14.9, 14.7, 14.4, 14.5, 14.4, 14.1, 13.7, 13.6, 13.7, 13.5, 13.3, 13.6, 13.0, 13.1, 13.2, 12.7, 13.0, 13.1, 13.2, 12.8, 13.0, 12.7, 13.2, 12.6, 12.7, 12.7, 12.6, 12.8, 12.7, 12.5, 12.7, 12.8, 12.7, 12.4, 12.6, 12.5, 12.6, 12.5, 12.9, 12.2, 12.5, 12.3, 12.4, 12.2, 12.4, 12.8, 12.7, 12.1, 12.2

Second copy (51-100): 11.7, 3.2, 1.4, 0.8, 0.5, 0.5, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.1, 0.1, 0.2, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.0, 0.0, 0.1, 0.1, 0.1, 0.0, 0.0, 0.1, 0.1, 0.2, 0.1, 0.0, 0.1, 0.1, 0.1, 0.1, 0.1, 0.0, 0.3, 0.0, 0.2, 0.0, 0.1, 0.1, 0.1, 0.3, 0.1, 0.1, 0.2

Means: first copy 13.04; second copy without its first token 0.232; top-1 accuracy there 98.8%; uniform guess ln 50,257 = 10.82. Position 51 stays high because nothing signals that a repeat is starting.

Strongest heads (layer.head, average attention). Induction (to the token after the previous occurrence): 5.5 0.93, 6.9 0.92, 7.10 0.91, 5.1 0.91, 7.2 0.84, 10.1 0.53, 9.6 0.52, 9.9 0.51. Previous token: 4.11 0.99, 3.7 0.54, 6.8 0.50, 2.2 0.48, 5.6 0.41. The full 12×12 grids were not saved: rerun to fill the strip, or show only these heads.

## Data for Figure 3 (trained 2026-12-28 for this lesson; not published results)

Setup: 32 token types. Each sequence starts with a block of random length (12 to 32) drawn from a fixed random table of next-token probabilities (Dirichlet 0.3 rows), then repeats the block until 64 predictions are made. Attention-only model, 2 heads of 16 dimensions per layer, stream width 32, learned positions added to queries and keys only, no normalization. Adam, learning rate 3e-3, second-moment decay 0.99, batch 64, 4,000 steps, weights initialised normal × 0.1. Evaluated on 256 fixed sequences. Gap = mean loss over predictions 5-11 minus mean loss over the last 8. "Previous" is the first-layer head's mean weight on the preceding token. "Induction" is the best head's mean weight on the token one block earlier plus one. Seed 0, losses in nats:

| Step | Two layers: loss | Gap | Previous | Induction | One layer: loss | Gap | Induction |
|---|---|---|---|---|---|---|---|
| 0 | 3.47 | 0.00 | 0.06 | 0.03 | 3.47 | 0.00 | 0.03 |
| 332 | 2.52 | 0.18 | 0.04 | 0.04 | 2.55 | 0.05 | 0.04 |
| 996 | 2.26 | 0.49 | 0.04 | 0.04 | 2.32 | 0.39 | 0.05 |
| 1,328 | 2.15 | 0.70 | 0.07 | 0.06 | 2.25 | 0.50 | 0.05 |
| 1,494 | 1.92 | 1.22 | 0.21 | 0.14 | 2.23 | 0.54 | 0.05 |
| 1,660 | 1.58 | 1.78 | 0.36 | 0.26 | 2.22 | 0.57 | 0.05 |
| 1,992 | 1.41 | 1.96 | 0.45 | 0.30 | 2.20 | 0.61 | 0.05 |
| 2,988 | 1.27 | 2.22 | 0.74 | 0.35 | 2.16 | 0.67 | 0.05 |
| 3,984 | 1.14 | 2.48 | 0.95 | 0.46 | 2.15 | 0.72 | 0.06 |

Seeds 1 and 2 of the two-layer model dropped at the same stage (steps 1,000-1,700). The final induction weight looks low because short blocks repeat several times: summed over all earlier copies it is 0.74. The one-layer model's gap probably comes from favouring tokens already seen.

Cutting one head at the end (seed 0, gap 2.46 before): the previous-token head leaves 0.09. The other first-layer head leaves 0.94, although it is not a previous-token head, so the two-step story is not the whole of this model. Each second-layer head alone leaves 1.22 or 1.37, since both do induction.

## Terms introduced here

| key | term | definition |
|---|---|---|
| `in-context-learning` | In-context learning | Improvement in a model's predictions that comes from earlier tokens in its input, with no change to the weights. |
| `induction-head` | Induction head | An attention head that finds an earlier occurrence of the current token and copies what followed it. It relies on an earlier head that marks each position with its predecessor. |
| `task-recognition` | Task recognition | Using examples to identify a task the model can already do. The information about the task comes mostly from training. |
| `task-learning` | Task learning (in context) | Using examples to pick up an input-output mapping that the model did not already have. The information comes mostly from the prompt. |

`posterior` is assumed known. "Function vector" is explained in passing, with no glossary entry.

## Terms and ideas assumed

- `tokens-and-sampling`: few-shot prompting, base model as a continuer of documents, prompt as conditioning.
- `attention-residual-stream`: head, query/key/value, residual stream, layers aiming with earlier layers' writes.
- `features-superposition`: the term *activations* and the closing question. Do not rely on superposition (it is not listed as a dependency).
- `next-token-prediction`: loss in nats/bits, model as a conditional distribution.

## Misconceptions to correct

1. **"The model trains on the examples."** No weight changes, and nothing persists after the context ends.
2. **"Good few-shot accuracy shows that the model learned the task from the examples."** It may have recognized a task it knew. Test with labels that contradict or are unrelated to prior knowledge.
3. **"Induction heads are how large models do in-context learning."** They are a clear mechanism for one form of it. Evidence for few-shot tasks in larger models points to other heads.

## Check prompts

1. (Section 2) *A head at the second `lim` should attend to `osk`, the token after the first `lim`. What must be in `osk`'s vector for the head to find it?* That its predecessor was `lim`. The embedding does not contain this, so an earlier layer must have written it.
2. (Section 4) *After `8 → 4` and `10 → 4`, you want to separate "number of divisors" from "count of coprime numbers". Which of 5, 14 and 30 would tell you nothing?* 30, since both rules give 8. 5 gives 2 against 4, and 14 gives 4 against 6. An example is informative only where the candidates disagree.

## Self-test questions

1. *Why can a one-layer attention-only model not implement the induction rule?* The right source is defined by its predecessor. In one layer, a key is computed from the token's own embedding, which does not contain that. An earlier layer must write it first.
2. *GPT-2 is worse than uniform guessing on random tokens. Is this a flaw?* No. It bets on real text, and random tokens violate those bets. Low loss on real text requires giving low probability to unlikely sequences.
3. *Induction heads and the jump in in-context learning appear together in training. What else could explain it, and what evidence helps?* Both could follow from a third change, such as learning to combine layers. Removing the heads and seeing the ability fall is stronger, and it was done in small models only.
4. *In the Bayesian account, why might five examples of a rare task fail where two of a common task succeed?* The common task starts with a higher prior. The rare one needs more evidence to overtake it, and may be answered as the common task until then.
5. *Random labels barely hurt accuracy. What were the examples contributing?* Probably the format, the set of possible answers and the kind of input, which are enough to identify a task the model already knows.
6. *An instruction-tuned model, text-davinci-002, scores 22.5% on a two-class test after seeing flipped labels. Why is this evidence of learning rather than failure?* Chance is about 50%. Scoring far below it requires following the flipped mapping systematically. The result belongs to that model: base GPT-3 fell only to chance.
7. *A prompt with 200 examples makes a model good at an unusual format. What do you lose compared with fine-tuning on them?* Nothing persists: the examples must be supplied and processed on every use. In exchange, the weights and all other behaviour stay as they were.

## Contested or unknown

- **Established:** induction heads exist, their two-step mechanism is understood in small models, and they drive repeated-sequence copying.
- **Contested:** their share of in-context learning in large models. Olsson et al. (2022) propose a majority, with weaker evidence at scale; Yin and Steinhardt (2025) find that function-vector heads matter more for few-shot accuracy.
- **Contested:** what makes a model follow the prompt against its prior. Size and later training both matter, and the sizes of OpenAI's instruction-tuned models in Wei et al. are not published.
- **Contested:** whether in-context learning is Bayesian. It is exact in constructed settings. Falck et al. (2024) report violations in LLMs. In linear regression, Raventós et al. (2023) find that a transformer behaves like a Bayesian over its training tasks when these are few, and generalizes to unseen tasks beyond a threshold (between 2^14 and 2^15 tasks in one of their settings).
- **Unknown:** which properties of real pretraining data produce the ability. In small experiments, clustered occurrences and many rare items favour it (Chan et al. 2022), and it can fade with longer training (Singh et al. 2023).

## Optional depth (at most two)

1. **Can a forward pass run a learning algorithm?** Transformers trained on regression prompts match least squares on unseen linear functions (Garg et al. 2022), and one linear attention layer can be constructed to perform a gradient step (von Oswald et al. 2022). This shows what is possible in models trained for it, not what LLMs do.

## Hand-off

The loss never mentions examples, rules or tasks. It scores the next token. Yet this ability appears early in training, abruptly, and at a similar point across model sizes. What happens during a training run, and what keeps trillions of tokens of it on course? Next: `training-run`.

## Sources

| Title | Authors | Year | URL | Supports |
|---|---|---|---|---|
| Language Models are Few-Shot Learners | Brown et al. | 2020 | https://arxiv.org/abs/2005.14165 | Zero-, one-, few-shot numbers (Table 3.10) |
| A Mathematical Framework for Transformer Circuits | Elhage et al. | 2021 | https://transformer-circuits.pub/2021/framework/index.html | Two-layer mechanism |
| In-context Learning and Induction Heads | Olsson et al. | 2022 | https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html | Abrupt formation, 0.4 nats, ablations, evidence ratings |
| An Explanation of In-context Learning as Implicit Bayesian Inference | Xie et al. | 2021 | https://arxiv.org/abs/2111.02080 | Posterior inference in a synthetic setting |
| Is In-Context Learning in LLMs Bayesian? | Falck, Wang, Holmes | 2024 | https://arxiv.org/abs/2406.00793 | Evidence against exact Bayesian behaviour |
| Rethinking the Role of Demonstrations | Min et al. | 2022 | https://arxiv.org/abs/2202.12837 | Random labels cost 0-5 points |
| What In-Context Learning "Learns" In-Context | Pan et al. | 2023 | https://arxiv.org/abs/2305.09731 | Recognition against learning |
| Larger language models do in-context learning differently | Wei et al. | 2023 | https://arxiv.org/abs/2303.03846 | Flipped labels: 90.3% → 22.5% for text-davinci-002; base GPT-3, PaLM and instruction-tuned PaLM |
| Many-Shot In-Context Learning | Agarwal et al. | 2024 | https://arxiv.org/abs/2404.11018 | Overriding priors with many examples |
| Function Vectors in Large Language Models | Todd et al. | 2023 | https://arxiv.org/abs/2310.15213 | Task code carried by a few heads |
| Which Attention Heads Matter for In-Context Learning? | Yin, Steinhardt | 2025 | https://arxiv.org/abs/2502.14010 | 12 models, 70M-7B; function-vector heads against induction heads |
| Pretraining task diversity and non-Bayesian in-context learning | Raventós et al. | 2023 | https://arxiv.org/abs/2306.15063 | Diversity threshold |
| Data Distributional Properties Drive Emergent In-Context Learning | Chan et al. | 2022 | https://arxiv.org/abs/2205.05055 | Role of data |
| The Transient Nature of Emergent In-Context Learning | Singh et al. | 2023 | https://arxiv.org/abs/2311.08360 | Fading with training |
| What Can Transformers Learn In-Context? | Garg et al. | 2022 | https://arxiv.org/abs/2208.01066 | Optional depth |
| Transformers learn in-context by gradient descent | von Oswald et al. | 2022 | https://arxiv.org/abs/2212.07677 | Optional depth |

**Not verified:** no model was sampled on the arrow prompt itself. The 30% and 35% are for the question-and-answer prompt of `tokens-and-sampling`, so keep the two apart. Wei et al. do not state in the text which size of base PaLM gave 31%. Falck et al. and von Oswald et al. were read in abstract only.
