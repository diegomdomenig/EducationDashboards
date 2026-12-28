# Outline: What happens during a training run (`training-run`)

**Central question:** What happens between random weights and a working model, and what keeps the run on course?
**Two hard ideas:** optimizer geometry; schedule and stability. Sources opened 2026-12-28 unless marked.

## After this lesson the reader can explain
1. Why a raw gradient step is badly shaped for a large network, what AdamW repairs coordinate by coordinate, and what Muon repairs that AdamW cannot.
2. Why loss stops improving at a high learning rate and drops sharply when the rate falls, using gradient noise.
3. Why warmup-stable-decay and cosine schedules suit different planning needs, and why comparing them fairly is difficult.
4. Which routine defences keep a run stable, what a divergence looks like, and why teams respond with rollback plus one changed setting.
5. Why "we stopped it" and "we understood it" are different claims, with Nemotron 3 Ultra as evidence.

## Opening
Lesson 2.3 ended on an ability nobody asked for in the loss. Something in the run produced it. Open with the size of the process: Olmo 3 32B saw 5.5T tokens in batches of about 8.4M, so roughly 660,000 updates, each one a small change to all 32B weights. No single update is interesting. The problem is choosing the direction and size of each so that hundreds of thousands in a row go somewhere useful, without breaking on the way. Then promise the case that ends the lesson: a 550B-parameter run that broke twice, once for a reason the team found and once for a reason it never did.

## Sequence (about 1,950 words)

### 1. One update, repeated 660,000 times (250 words)
- **Point:** a run is one short loop; everything else decides the direction and size of the step.
- **Reasoning:** sample a batch of token sequences; predict every next token; average the loss; backpropagate; update. Text comes in once, so the training loss on a new batch is close to the loss on unseen text for most of the run (repetition is `data-mixtures-synthetic`). The curve falls fast, then slowly: early gains are frequent words and grammar, later ones rarer patterns. Refer to the induction bump (2.3) in one sentence. Do not discuss the order of abilities further.
- **Number:** 5.5T tokens / 8,388,608 per batch = 655,651 steps (derived). Olmo 3 Table 35, https://arxiv.org/abs/2512.13961
- **Figure 1** here.

### 2. Why the raw gradient is a poorly shaped step (430 words, first hard idea)
- **Point:** the gradient is large in a few directions and tiny in most, so one step size cannot suit all; AdamW and Muon equalize different things.
- **Reasoning:**
  1. Treat the update to a weight matrix as a map and ask what it does to a circle of unit vectors. A raw gradient usually stretches a few directions far more than the rest, so the circle becomes a thin ellipse. The half-axes are the singular values. A rate safe for the long axis leaves the short one almost still. This is ill-conditioning.
  2. AdamW divides each coordinate by a running estimate of its typical size (plus momentum, plus a shrinkage of weights). On the first step this is close to taking the sign of each entry. It equalizes *entries*.
  3. Entries are not directions. For the gradient [[3, 2], [2, 1]] (singular values 4.24 and 0.24) every sign is +1, and the all-ones matrix has singular values 2 and 0. The circle collapses to a line: one direction receives nothing.
  4. Muon treats the matrix as an object. It keeps the singular vectors of the momentum matrix and sets the singular values to about 1: $U\Sigma V^\top \to UV^\top$. The circle stays a circle. This equalizes *directions*, including rare ones.
  5. An exact SVD per step would be too slow, so a few matrix multiplications approximate it. They bring the directions into the same band, roughly 0.7 to 1.15, and do not settle at exactly 1. A very weak direction may still lag after the usual five steps. That is good enough in practice.
- **Cost, stated plainly:** weak directions may carry rare signal or noise, and Muon amplifies both. It applies to weight matrices only; DeepSeek-V4 keeps AdamW for embeddings, the output layer and normalization weights. It needs the whole matrix in one place, which matters in 3.2.
- **Evidence:** Moonshot reports Muon needing about 52% of AdamW's training compute for equal loss in its scaling fits. https://arxiv.org/abs/2502.16982 . Large 2026 models from DeepSeek and Moonshot use it. State that this is the developer's own measurement, and that spectral evidence (higher SVD entropy of the weights) supports the intuition without proving the cause of the gain.
- **Figure 2** here.

### 3. Noise sets how large a step you can afford (220 words)
- **Point:** a batch gradient is an estimate; its noise creates a loss floor proportional to the learning rate.
- **Reasoning:** near a minimum, steps of size $\eta$ keep the weights jittering, and the excess loss settles near $\eta\sigma^2/(4B)$ for small steps, where $\sigma^2$ is the noise variance of one example and B the batch size. Lowering the rate and enlarging the batch therefore lower the floor in the same way. How large a batch is worth paying for is a question about hardware, and returns in 3.2.

### 4. Warm up, hold, then decay (380 words, second hard idea begins)
- **Point:** the schedule spends a high rate on progress and a low rate on settling.
- **Reasoning:** warmup, since the running statistics are unreliable and early curvature is high. Plateau: weights move a lot and measured loss falls slowly. Decay: the noise floor drops and the loss falls quickly with *smaller* weight changes. MiniCPM measured exactly this, and found that decaying over about 10% of tokens was enough while 2.5% was not. Consequence: the loss read in mid-run understates the model, so teams average checkpoints, or lower the rate on a copy, to see its real quality.
- **Cosine versus warmup-stable-decay (WSD):** cosine must know its end in advance. WSD can be extended, or branched and decayed at any time. Nemotron 3 Ultra used WSD (200B tokens of warmup to 2.5e-4, last 5T tokens of decay to 2.5e-6). K3 chose cosine: its report says the two have quite different best learning rates and batch sizes, so shared settings bias the comparison, and cosine won once each was tuned separately. Mark as unresolved: these are different teams, architectures and data.
- **Sources:** MiniCPM https://arxiv.org/abs/2404.06395 ; Nemotron https://arxiv.org/abs/2606.15007 ; K3 https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf
- **Figure 3** here. **Check prompt 1** before it.

### 5. When the run breaks (530 words)
- **Point:** instability is managed by routine limits, by watching several signals, and by going back and changing something. Explanation is a separate achievement.
- **Reasoning:** two defences act on every step. Gradient clipping shrinks any update whose overall size exceeds a limit (Olmo 3 clips at 1.0), so one bad batch cannot throw the weights far. Normalization layers keep the numbers inside the network in a workable range. They handle spikes, from which the loss recovers. A divergence does not recover. Then the case.
  - **Divergence 1, about 8T tokens.** The team had lowered the precision used to accumulate gradients for the output layer, to save network traffic. Two auxiliary predictors, trained to guess tokens further ahead, shared that layer with weights of only 0.05 each. Their small contributions were lost in rounding. The loss of the second auxiliary predictor spiked first. Restoring high precision from an earlier checkpoint fixed it. Why rounding loses small numbers is 3.2.
  - **Divergence 2, around 16T.** Precision was the natural suspect again, since much of the model was being trained in a 4-bit format. From the 16T checkpoint the team moved every tensor to 16 bits, and the loss diverged in the same way. So low precision was not the cause this time. Rolling back to about 15T and starting the decay at once did mitigate it, with a decay of either 5T or 10T tokens. The team cut the plan to 20T tokens. They write that they found no "smoking gun".
  - What to take from it: an elimination test removes one hypothesis. A lower rate suppresses many instabilities, so the recovery itself identifies no cause. Internal activations gave earlier signs (norms in the early layers began rising around 7.5T, with large spikes around 11T), but this is correlation.
- **Source:** Nemotron sections 2.2 and 2.7, Figure 3; clipping from Olmo 3 Table 33. Say "large model"; leave its architecture to Section 4.
- **Figure 4** here, with its built-in diagnosis step.

### 6. What the loss curve cannot settle (160 words)
- Olmo 3 32B processed about 1,960 tokens per second per H100, a datacentre GPU with 80 GB of memory. One such chip would need about 89 years for 5.5T tokens (derived), and could not hold the training state. Leads to 3.2.

## Figures
1. **"A run, step by step"** (scrubbable chart, sourced). Loss and learning rate on one token axis. *Changes:* token position; linear or log axis. *Status:* schedule from Olmo 3 Table 35 (2,000 warmup steps, peak 6e-4, cosine truncated at 5.5T, final rate 6.0e-5). Loss from the project's public training logs if they can be read; otherwise from its Figure 28, "approximate, read from the plot". A text panel with completions of one prompt at 6-8 checkpoints is worth adding only if outputs sampled from named public checkpoints are available in `data/`. Without them leave the panel out; never write plausible ones. *Notice:* on a linear axis most of the fall is over within the first sliver of the run; the log axis shows it continuing.
2. **SIGNATURE. "What each update does to a circle"** (geometric view, computed live).
   - Four panels on one scale: the raw gradient step, AdamW's first step (sign-like), Muon exact, Muon approximated. Each shows the unit circle, its image under the update matrix (scaled so that the longest axis is 1), and the two half-axes with their lengths. Four sample directions are drawn as dots, so the reader can follow where each lands.
   - *Primary control:* drag the two columns of the 2x2 gradient. Default [[3, 2], [2, 1]].
   - *More settings:* number of approximation steps (0 to 10; coefficients 3.4445, -4.775, 2.0315 after dividing by the Frobenius norm); a second view with a 4x4 gradient, updates as heatmaps and singular values as bars.
   - *Check values:* 2x2 gradient, singular values 4.236 and 0.236; sign matrix 2 and 0; exact Muon 1 and 1; five approximation steps 0.70 and 0.87. The 4x4 matrix, rounded: `[[24.05,-42.41,40.05,19.64],[26.20,-43.33,36.02,32.14],[-1.08,2.80,0.06,-4.52],[10.40,-18.11,17.16,8.94]]` has 100, 10, 1, 0.1; its sign matrix 3.65, 1.65, 0, 0; exact Muon 1, 1, 1, 1; five steps about 0.70, 0.71, 0.70, 0.45. With more steps the values keep moving between about 0.68 and 1.13. Label the exact panel as the ideal.
   - *Status:* computed; the matrices are constructed (illustrative). *Reader task:* find a gradient for which AdamW's step also keeps the circle round. *Notice:* equal entries do not mean equal directions.
   - Mobile: panels in a 2x2 grid.
3. **"Hold the rate high, then let it fall"** (live simulation). Noisy descent on a small quadratic, 200 averaged runs, seeded. *Changes:* batch size, plateau length, decay length; cosine ghost line. *Status:* simulated in the browser, labelled. *Notice:* the drop begins when decay begins. Distinguish the smoothed floor from any single run.
4. **"Two divergences, two diagnoses"** (annotated real case, side by side). *Reader:* inspects curves, picks a diagnosis from four and a response from four, then reveals what the team did and what it could show. In the second case the result of the 16-bit test is shown before the diagnosis. *Status:* sourced, Nemotron Figures 3 and 5-7. Vector data may be extracted from the PDF; otherwise "approximate, read from the plot". Insets: train loss about 1.135-1.145 over 7.75-8.75T; about 1.12-1.14 over 15.2-16.0T. *Notice:* an auxiliary loss moved first in one case; in the other the correct answer is "unknown".

## Terms introduced here
| key | term | definition |
|---|---|---|
| `learning-rate-schedule` | Learning-rate schedule | How the step size changes over a run, usually a short rise, a long high stretch and a fall. |
| `adamw` | AdamW | An optimizer that divides each weight's step by a running estimate of that weight's typical gradient size, and shrinks weights slightly each step. |
| `muon` | Muon | An optimizer that reshapes the update to a whole weight matrix so that all its directions have about the same size. |
| `gradient-clipping` | Gradient clipping | Shrinking an update whose overall size exceeds a set limit, so that one bad batch cannot throw the weights far. |
| `gradient-noise` | Gradient noise | The difference between the gradient of one batch and the gradient over all the data. |
| `warmup-stable-decay` | Warmup-stable-decay (WSD) | A schedule with a rise, a constant stretch of any length and a short final decay. |
| `checkpoint` | Checkpoint | A saved copy of the weights and optimizer state from which training can resume. |
| `divergence` | Divergence | A sustained rise in training loss from which the run does not recover by itself. |

## Terms and ideas assumed
Cross-entropy loss (`next-token-prediction`); embedding, output step, layers (`attention-residual-stream`); induction bump (`in-context-learning`). SVD, conditioning and SGD from college.

## Misconceptions
- "The learning rate is lowered because the model is nearly done." The fall itself exposes progress hidden under noise.
- "Adam fixes ill-conditioning." It fixes the part aligned with coordinates.
- "If a fix worked, the cause is known."

## Check prompts
1. Before Figure 3: *Halfway along the plateau you halve the learning rate. What happens to the loss in the next few steps, and what have you given up?* It drops as the noise floor falls; later progress per token is slower.
2. In section 5: *Loss recovers after rolling back and lowering the learning rate. Which hypotheses does this rule out?* Almost none, as a lower rate damps most instabilities.

## Self-test questions
1. Why can an AdamW step with equal-sized entries still leave a direction untouched? Entries and singular directions differ; a sign matrix can have very low rank.
2. What does Muon risk by equalizing directions? It enlarges directions that contain mostly noise.
3. Why is loss measured mid-plateau a pessimistic estimate? It includes a noise floor proportional to the learning rate.
4. What does WSD let a team do that cosine does not? Extend the run or branch a decay without having fixed the end in advance.
5. Why might two teams disagree on WSD versus cosine without either making an error? The best settings differ per schedule, and data, model and tuning effort differ.
6. Why was the auxiliary loss a useful early warning in Nemotron's first divergence? Its tiny gradient contributions were the first lost to rounding.
7. Moving a diverging run to higher precision changed nothing. What was learned? That low precision was not the cause; every other hypothesis remains.
## Contested or unknown
- Cause of Nemotron's second divergence: unknown, per the authors.
- WSD versus cosine: conflicting reports. K3's study is internal and fixes the minimum learning rate.
- Why Muon helps: direction equalization is the leading intuition; independent large-scale comparisons are few.

## Optional depth
1. *Deeper:* the Newton-Schulz iteration: why odd matrix polynomials act on singular values only, and why these coefficients trade an exact result for speed on weak directions.
2. *Deeper:* deriving the noise floor on a one-dimensional quadratic.

## Hand-off
89 chip-years and a state too large for one chip. How is one model run on a thousand?

## Sources
- Nemotron 3 Ultra, NVIDIA, 2026, https://arxiv.org/abs/2606.15007. Schedule, both divergences, the 16-bit test.
- Muon is Scalable for LLM Training, Liu et al., 2025, https://arxiv.org/abs/2502.16982. Muon and the 52% figure.
- MiniCPM, Hu et al., 2024, https://arxiv.org/abs/2404.06395. WSD, 10% decay, small weight changes during decay.
- Kimi K3, Kimi Team, 2026, link above. Cosine versus WSD.
- DeepSeek-V4, 2026, https://arxiv.org/abs/2606.19348. Muon with AdamW exceptions.
- Olmo 3, 2025, https://arxiv.org/abs/2512.13961. Batch, schedule, clipping, throughput.
- Smol Training Playbook, Hugging Face, 2025, https://huggingface.co/spaces/HuggingFaceTB/smol-training-playbook. Further reading only: the page was read through a summary, so do not quote numbers from it unchecked.
