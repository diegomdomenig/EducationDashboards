# Outline: Scaling laws: sizing a run before paying for it (`scaling-laws`)

**Central question:** Given a fixed compute budget, how large should the model be and how much text should it see?
**Two hard ideas:** loss as a predictable function of parameters and tokens; the best split changes when usage is paid for. Sources opened 2026-12-28.

## After this lesson the reader can explain
1. Why training compute is about 6 x parameters x tokens, and why this makes size and data compete.
2. What a scaling law claims, how it is fitted, and what the three terms mean.
3. Why the best split sits where both errors are balanced, and why that minimum is flat.
4. Why Kaplan and Chinchilla gave opposite advice, and what the disagreement teaches about small experiments.
5. Why labs train small models on hundreds or thousands of tokens per parameter.

## Opening
Lesson 3.2 ended with a budget: about 1.06e24 FLOPs for Olmo 3 32B. There is one attempt. You cannot train the 100B alternative to compare. In 2020-2021 the field answered this wrongly at great expense: GPT-3, Gopher and others used about 300B tokens for 175-530B parameters. In 2022 a 70B model given the same compute as the 280B Gopher, and over four times the text, beat it. The lesson asks how that could have been known beforehand.

## Sequence (about 1,950 words)

### 1. The budget is a product (260 words)
- **Point:** $C \approx 6ND$, so more of one means less of the other.
- **Reasoning:** each parameter takes part in about one multiply and one add per token forward (2), and backward costs about twice that (4). Olmo 3 32B: 6 x 32e9 x 5.5e12 = 1.06e24. Applies to dense models; models that use a subset of weights per token come in 4.3.
- **Sources:** Kaplan https://arxiv.org/abs/2001.08361 ; Chinchilla appendix https://arxiv.org/abs/2203.15556 ; Olmo 3 https://arxiv.org/abs/2512.13961

### 2. Loss falls predictably (400 words, first hard idea)
- **Point:** across many orders of magnitude, loss follows a simple curve in N and D.
- **Reasoning:** equation, read aloud in words: $L(N,D) = E + A/N^{\alpha} + B/D^{\beta}$. E is what no model of this family removes on this data (it includes the entropy floor of 1.1, though it is only a fitted constant). The second term is error from being too small, the third from seeing too little. Compare with approximation and estimation error, an exact enough analogy for this reader. Power laws mean equal ratios buy equal ratios: along the best path of the fit used here, going from 1e21 to 1e22 FLOPs lowers loss by 0.164 nats per token (losses in this literature use natural logs; 1 nat = 1.44 bits), from 1e24 to 1e25 by 0.048 (computed).
- **Constants to use everywhere:** Epoch AI's refit: E = 1.8172, A = 482.01, B = 2085.43, alpha = 0.3478, beta = 0.3658 (nats). Not the rounded Chinchilla values, which give biased predictions. The authors of the refit found the original optimizer had stopped early. https://arxiv.org/abs/2404.10102
- **Figure 2** here.

### 3. Where the two errors balance (430 words)
- **Point:** for a fixed budget there is a best size, and it is a shallow valley.
- **Reasoning:** substitute D = C/6N. Small N: first error dominates. Large N: second. At the Gopher budget (5.76e23) the fit puts the best model near 72B with 1.3T tokens, about 18 per parameter; Chinchilla used 70B and 1.4T. Predicted loss: 280B, 1.993; 70B, 1.974; 20B, 1.991 (computed). A fourfold error in size costs about 0.02 nats, similar to what a 2-fold change in compute buys at this scale. As budgets grow, alpha close to beta means both should grow by nearly equal factors: 10 times the compute, about 3.2 times each.
- **Figure 1** (signature) here, first half. **Check prompt 1** before it.

### 4. Why two careful studies disagreed (330 words)
- **Point:** a law fitted on small models inherits every detail that matters only at small scale.
- **Reasoning:** Kaplan (2020): N grows as C^0.73, so 10 times the compute gives 5.4 times the parameters and 1.9 times the data. Chinchilla: about 0.5 each. DeepMind blamed fixed learning-rate schedules. Later work reproduced Kaplan's result and removed the difference step by step: exponent 0.835 in the reproduction, 0.706 after counting the output layer's compute, 0.602 after correcting warmup length, 0.497 after tuning the optimizer per size (**Figure 4**, a small table). The decay schedule was *not* essential. A second analysis independently points to counting non-embedding parameters at small scale. Lesson: the smallest runs had the largest distortions, and the fit extrapolated them.
- **Sources:** Porian et al. https://arxiv.org/abs/2406.19146 ; Pearce and Song https://arxiv.org/abs/2406.12907

### 5. A model is trained once and used for years (350 words, second hard idea)
- **Point:** counting usage shifts the optimum to smaller models trained longer.
- **Reasoning:** each token read or written costs about 2N FLOPs (treat as one number; link to 4.1). Work one case. To match the predicted loss of 70B on 1.4T tokens, a 30B model needs 5.0T tokens and 1.5 times the training compute. Every token served then costs less than half as much, and the extra is repaid after about 3.9T tokens of use. The trade has a limit: a 13B model needs 42 times the compute, because the error due to its size is nearly all the loss allowed (all computed from the fit).
- **Real cases:** Olmo 3 32B saw 172 tokens per parameter. Meta's model card gives "15T+" tokens for the Llama 3 family, which for the 8B model means roughly 1,900 or more.
- **Source:** Sardana et al. https://arxiv.org/abs/2401.00448 extended the law this way and trained a 150M model with up to 10,000 tokens per parameter without seeing a plateau. Its other numbers use the original constants, so do not mix them with those above.
- One line: a real budget is also divided between pretraining and later training; link to `teach-or-elicit`.
- **Figure 1 (second half) and Figure 3** here. **Check prompt 2** before them.

### 6. A bet with a track record (180 words)
- **Point:** nothing guarantees the line continues.
- **Reasoning:** Llama 3 fitted on runs up to 1e22 FLOPs, extrapolated to 3.8e25 and got 402B; it trained 405B on 15.6T tokens. That is a large leap, helped by a flat valley. The law holds for one recipe: change data, architecture or optimizer and the constants must be refitted. It also predicts loss, and nobody wants loss for itself.

## Figures
1. **SIGNATURE. "Spend one budget"** (loss landscape with a cross-section, computed).
   - Main view: a map with parameters (log, 1B to 1T) across and tokens (log, 100B to 100T) up, shaded by predicted loss, with a few contour lines. All splits of one training budget lie on a straight diagonal. A draggable handle moves along it.
   - Under it, sharing the parameter axis: loss along that diagonal, stacked as three fills, E (floor, truncated axis marked), size error, data error. The handle moves in both views.
   - Lifetime usage bends the budget line downward at the large end, because a big model's budget goes to serving it, and the lowest point on the line moves left.
   - *Primary control:* the handle. *Then:* budget (1e21 to 1e26, log); lifetime tokens served (0 to 1e15).
   - *Released models* (toggle): dots on the same map with a line at 20 tokens per parameter. GPT-3 175B/300B; Gopher 280B/300B; MT-NLG 530B/270B; Chinchilla 70B/1.4T; LLaMA 65B/1.4T; Llama 2 7B and 70B/2T; Llama 3 405B/15.6T and 8B/"over 15T" (drawn with an upward tick, since the model card gives one figure for the family); Olmo 3 7B/5.93T and 32B/5.5T. Three groups by year (before 2022, 2022-23, 2024 on). Selecting a dot sets the budget line through it.
   - *Computation:* N on a grid; D = (C - 2 N T)/(6N), invalid when not positive; loss from the constants above; minimum marked. Check values: C = 5.76e23, T = 0: 72B, 1.33T, 1.974. T = 1e13: 15.8B, 2.75T, 2.013. C = 3.8e25, T = 0: 619B, 10.2T. T = 1e14: 112B, 23.1T, 1.913. Olmo 3 32B, C = 1.06e24, T = 0: optimum 99B, 1.8T, 1.958; the actual split gives 1.970.
   - The third check differs from Meta's 402B because Meta fitted its own data. Say so in the caption, with the reminder that the constants come from other data, so the map illustrates shape.
   - *Reader task:* first find the lowest point with usage at zero, then raise usage and find it again. *Notice:* the valley is wide, usage moves the best size left quickly, and released models cross the 20-token line and then leave it at the small end.
   - *Status:* map computed from a published fit, dots sourced; "extrapolated" label above 1e23 FLOPs.
   - Mobile: map above, cross-section below, dots numbered with a list.
2. **"Fit the small runs, then look"** (prediction game). Points on log axes generated from the law plus noise, runs up to 1e21; the reader drags a line, or chooses pure power law versus power law plus floor, then reveals 1e22 to 1e25. *Status:* simulated, labelled illustrative. *Notice:* both fits match the small runs and part company later: leaving out the floor predicts too much progress.
3. **"When the smaller model pays for itself"** (line chart, computed). Total compute, training plus use, against tokens served, for models of equal predicted loss: 70B on 1.4T, 30B on 5.0T, and as a preset 20B on 16T. *Changes:* model pair; tokens served. Check values: 30B overtakes 70B at 3.9T tokens served, 20B at about 14T. *Notice:* the smaller model starts more expensive and has the flatter line.
4. **"Three corrections, one exponent"** (small table, published values). How fast the best size grows with compute: reproduction of Kaplan 0.835; counting the output layer's compute 0.706; correcting warmup 0.602; tuning the optimizer per size 0.497. Reference rows: Kaplan 0.73, Chinchilla 0.50. *Notice:* none of the corrections is about language.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `scaling-law` | Scaling law | A fitted formula that predicts loss from model size, amount of data or compute. |
| `compute-optimal` | Compute-optimal | The split of a fixed training budget between parameters and tokens that gives the lowest predicted loss. |
| `tokens-per-parameter` | Tokens per parameter | Training tokens divided by parameters, a quick measure of how a budget was split. |
| `reducible-loss` | Reducible loss | The part of the loss above the fitted floor, which more parameters or data can remove. |

## Terms and ideas assumed
FLOP, cluster budget (`distributed-training`); batch, learning rate, warmup (`training-run`); parameter counts (`features-superposition`); entropy floor (`next-token-prediction`).

## Misconceptions
- "20 tokens per parameter is the right ratio." It minimizes training compute only, for one kind of data and recipe.
- "Overtrained means overfitted." The text is mostly new; the model is small for its compute.
- "A scaling law is a law." It is a regression extrapolated beyond its data.

## Check prompts
1. Before Figure 1: *Your model is four times larger than optimal for its budget. How much compute have you effectively wasted?* Roughly half: the loss penalty is about what a twofold change in compute buys.
2. In section 5: *You expect almost no usage. Which way does the best size move?* Back up to the training-only optimum.

## Self-test questions
1. Why does doubling a model at fixed budget halve its data? Compute is proportional to the product.
2. Why is the optimum where neither error is negligible? Moving budget from the smaller error to the larger lowers the sum.
3. What made Kaplan's exponent too high? Compute accounting, warmup length and optimizer tuning that distort small runs.
4. Why can a 13B model not cheaply match a 70B one by training longer? The error due to size does not fall with data.
5. Why is a flat valley good news for extrapolation? A large error in predicted size costs little loss.
6. What must be redone when the training data changes? The fit; its constants describe one recipe.
7. Why is Llama 3 8B so far from 20 tokens per parameter? It is cheap to run and widely used, so training compute is repaid.

## Contested or unknown
- Exact constants depend on data, tokenizer and fitting method; Epoch's intervals are far wider than those first reported.
- Whether the same exponents hold at current frontier scale is not public.
- E is a fitted constant, not a measurement of the entropy of text.

## Optional depth
1. *Deeper:* deriving the optimal exponents a = beta/(alpha + beta) (0.513 with this fit).

## Hand-off
The law compares sizes within one recipe, in units of loss. Which recipe is better, and does lower loss mean a more able model?

## Sources
- Scaling Laws for Neural Language Models, Kaplan et al., 2020, https://arxiv.org/abs/2001.08361
- Training Compute-Optimal Large Language Models, Hoffmann et al., 2022, https://arxiv.org/abs/2203.15556 . Table 1 for early models; 400+ runs.
- Chinchilla Scaling: A replication attempt, Besiroglu et al., 2024, https://arxiv.org/abs/2404.10102 . Constants.
- Resolving Discrepancies in Compute-Optimal Scaling, Porian et al., 2024, https://arxiv.org/abs/2406.19146
- Reconciling Kaplan and Chinchilla, Pearce and Song, 2024, https://arxiv.org/abs/2406.12907
- Beyond Chinchilla-Optimal, Sardana et al., 2024, https://arxiv.org/abs/2401.00448
- Llama 3, 2024, https://arxiv.org/abs/2407.21783 . LLaMA, 2023, https://arxiv.org/abs/2302.13971 . Llama 2, 2023, https://arxiv.org/abs/2307.09288
- Olmo 3, 2025, https://arxiv.org/abs/2512.13961

**Note:** Llama 3 8B has no separate token count. The model card (https://github.com/meta-llama/llama3/blob/main/MODEL_CARD.md) prints "15T+" once for the 8B and 70B models together. All "computed" losses are ours.
