# Training over long horizons

- **id:** `long-horizon-rl` (7.5). Show "last checked 2026-12-28".
- **Central question:** How do you learn from one reward after hundreds of actions, on rollouts that finish hours apart?
- **Argument in one line:** A long episode returns about one bit for a great many decisions, so learning needs many episodes; episodes end at very different times, so waiting wastes most of the hardware; not waiting means learning from an older or slightly different model, and the standard correction for that breaks down exactly when episodes are long.
- **Hard ideas (two):** credit assignment over a long episode; off-policy data and the limits of correcting for it.

## After this lesson the reader can explain
1. Why the same reward teaches less per decision when episodes get longer.
2. Which tokens of an agent's transcript are trained on, and why the others are not.
3. Why synchronous training leaves hardware idle, and what the two alternatives give up.
4. The two reasons why training data can come from a different distribution than the model being trained, one present even at equal weights.
5. What effective sample size measures and why importance weights fail over long sequences.

## Opening
**Pick-up from `rubric-rewards`.** Whatever judges the work, it speaks once, at the end.

**The problem.** The `count_divisors` repair took nine turns. Kimi K3's assistant tasks can take thousands of tool calls and millions of tokens. Suppose an episode of 300 actions fails. Which action was at fault? And suppose 512 such episodes are started together: the quick ones end in minutes, the slowest in hours. Does the cluster wait?

## Sequence (about 2,200 words)

### 1. One bit for many decisions (500 words)
- **Point:** with a single end reward, every action receives the same credit, and the noise grows with the number of actions.
- **Steps:** (a) From `policy-gradients`: the update is the gradient of the episode's log-probability times its advantage. The log-probability is a sum over tokens, so a success raises them all, including the pointless ones. (b) Information: a pass or fail carries at most one bit (the chart in `policy-gradients` made this comparison), and an episode in one open recipe may have 64 tool calls. (c) Exact small example. An episode has T fifty-fifty choices and only one decides the outcome. Sixteen attempts, group mean as baseline. The share of the squared update that falls on the deciding choice is about (N − 1)/(N + T − 2) for N attempts: 83% for T = 4, half for T = 16, 19% for T = 64, under 6% for T = 256. The rest is random movement of choices that did not matter. (d) T counts uncertain choices, not tokens. A token the model is nearly sure of adds noise in proportion to p(1 − p), which is almost nothing. If 90% of 256 choices are made with 99% confidence, the deciding one gets 30% of the update and not 6%. So a transcript of 65,536 tokens is far from 65,536 decisions, but the number of real decisions still grows with the task, and the number of attempts needed grows with it. (e) Remedies, each with a cost. More attempts: expensive. A value model that estimates success midway, as in `rlhf`: a second large model that must be trained. Intermediate rewards: more signal, and more to game. (f) What is not trained on: tool outputs sit in the transcript, but the model did not write them. Their tokens are masked, as in the loss mask of `supervised-fine-tuning`, or the model would be reinforced for the environment's words.
- **Sources:** TMin (for the episode size), https://arxiv.org/abs/2612.04874 ; GLM-5, section 4.1 (masking)
- **Figure:** 1. **`<Check>` 1**.

### 2. The slowest episode sets the pace (350 words)
- **Point:** if training waits for a whole batch, most of the hardware is idle, and more so the more episode lengths vary.
- **Steps:** (a) The synchronous loop: generate, wait for all, update, repeat. (b) Compute it. With 64 parallel episodes whose durations are log-normal with spread 0.3, slots are busy 52% of the time; with spread 0.8, 22%. The waste grows with the number of slots, since the slowest of many is slower: at 0.8 it is 34% busy with 16 slots and 15% with 256. (c) Lengths of agent episodes vary widely, since they include tool waits, retries and giving up at different points. (d) Discarding the slow ones is worse than it looks: they are not a random sample. Long episodes are often the hard tasks, so dropping them trains toward short work. DeepSeek makes the same point about interrupted generations: restarting them from scratch favours short responses, so it saves and resumes them.
- **Source:** DeepSeek-V4, section 5.2.3
- **Figure:** 2 (signature), synchronous mode.

### 3. Do not wait (300 words)
- **Point:** two ways of not waiting, both of which mix data from several versions of the model.
- **Steps:** (a) *Asynchronous training:* some GPUs generate all the time, others train all the time, and new weights are sent across now and then. GLM-5 sends them every K updates. AReaL reports up to 2.57 times the training throughput of synchronous systems. (b) *Pause and resume:* Kimi K3 stops a generation phase once a set share of episodes has finished, trains, and continues the others first in the next phase. This requires keeping the state of the sandbox and of the model's cache. (c) In both, an episode may begin under one version and end under another. The gap between the version that generated data and the version being trained is its staleness.
- **Sources:** AReaL, https://arxiv.org/abs/2505.24298 ; Kimi K3, section 4.1.2
- **Figure:** 2 continues.

### 4. Two ways to be off-policy (350 words)
- **Point:** data can come from the wrong distribution because the weights are old, or because the same weights are computed differently.
- **Steps:** (a) On-policy was defined in `policy-gradients`. Off-policy is its opposite: the data came from another distribution. (b) Stale weights are the first source. (c) The second is present even at equal weights. The software that generates text quickly and the software that trains round differently, use different precision and group requests differently; grouping alone is enough to make one sampler give 80 distinct texts for one prompt at temperature 0. (d) What the gap does in training, from the same authors' RL run on an 8B model: with a correction, the KL between sampler and trainer stayed near 0.001. Without one, reward collapsed partway, and the KL spiked at about the same time. Making the two systems agree bit for bit kept the KL at zero, and training was stable without a correction. (e) The two sources behave differently. The numerical gap stays about constant during training. Staleness feeds itself: a bad update moves the model further from its data, which makes the next update worse. A 2026 study finds that a correction which works for one can fail for the other.
- **Sources:** Defeating Nondeterminism https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/ ; On the Origin and Evolution of Training-Inference Mismatch https://arxiv.org/abs/2610.40945
- **Figure:** none.

### 5. Correcting, and where it stops working (600 words)
- **Point:** importance weights are right on average and useless in practice once a few episodes carry all the weight.
- **Steps:** (a) From `rlhf`: weight each sample by how likely the current model is to produce it, divided by how likely the sampler was. For a whole episode the ratio is a product over its tokens. (b) Worked example. Per token, the log-ratio is tiny and of either sign, with a spread of 0.03. Over 1,000 tokens the log-weight has a spread of about 0.95: an episode one spread above average gets weight 2.6, one below gets 0.39, a ratio of 7. Over 10,000 tokens the spread is 3: weights 20 and 0.05, a ratio of 400. Nothing changed but the length. (c) Effective sample size: (Σw)² / Σw², the number of equally weighted samples that would be as informative. Of 64 episodes, about 30 remain in the first case and about 4 in the second. (d) A 2026 study finds that a collapse of effective sample size comes before the collapse of training. (e) Practice accepts some bias to limit variance: clip the ratios, or drop tokens whose ratio is outside a band and episodes that are too old (GLM-5 does both), penalize movement per token (Kimi K3), take smaller steps when the effective sample size falls. (f) How much delay does a correction buy? AReaL's test on a 1.5B model, AIME 2024: with batches up to 4 versions old, 23.3 uncorrected against 42.2 corrected, where fresh data gave 42.0. The uncorrected results are not monotone (35.7 at 8 versions), so read them as instability and not as a dose-response curve. Single-turn mathematics, not agent episodes.
- **Sources:** Stable Asynchrony, https://arxiv.org/abs/2602.17616 ; AReaL, Table 2
- **Figure:** 3, then 4 at (f). **`<Check>` 2** before (c).

### 6. One long run, or several (100 words)
- **Point:** with these costs, how to organize the work becomes a design choice.
- **Steps:** two sentences, then the hand-off. GLM-5 trains several domains in one run within its reasoning stage, which gives one model directly, although domains differ in episode length and suitable settings. DeepSeek-V4 and Kimi K3 train per domain and effort, so runs can be tuned and can fail independently, and the result is several models. `distillation` has the data on this choice.
- **Sources:** DeepSeek-V4; Kimi K3; GLM-5, section 3.2

## Figures (4)

**1. "Who gets the credit?" (live simulation, heat strips).** Rows are 16 attempts, columns are T choices; one hidden column decides success. Each cell is coloured by the push it receives (blue up, red down). Under the grid, the summed update per column. Sliders: T (4 to 256), attempts N (4 to 256), share of choices the model is 99% sure of (0 to 95%). "Reveal" marks the deciding column. The reader first guesses it from the summed bars. Readout: share of the squared update on that column, simulated and from (N − 1)/(N + T − 2), where near-certain choices count for 4p(1 − p) each. Computed in the browser. *Notice:* at T = 256 the deciding column cannot be picked out; it returns when N is raised in proportion, or when most choices are near-certain.

**2. Signature: "Three ways to run the cluster" (event-driven scheduler simulation, timeline).**
- *Shows:* a Gantt view. Generation slots as rows (64 simulated by default, 16 drawn; readouts use all), time across, one bar per episode, coloured by the model version that started it, with a tick where the version changes during an episode. A trainer row at the bottom shows updates. Two readouts per mode: share of slot time in use, and distribution of staleness at the moment of training (small histogram).
- *Modes:* synchronous (wait for all); asynchronous (a finished slot starts anew, the trainer fires whenever a batch is ready); pause and resume (stop at a chosen fraction, train, continue).
- *Reader changes:* mode and spread of episode length (log-normal, σ from 0.1 to 1.2). Under "more settings": number of slots (8 to 256), batch size, fraction at which to pause, how often weights are sent, maximum permitted staleness (older episodes are dropped, shown as hatched). `Player` controls; a saved run stays as a ghost for comparison.
- *Extra readout:* mean length of episodes trained on against episodes started, which exposes the bias from dropping.
- *Initial state:* synchronous at σ = 0.8, finished run, large idle areas visible.
- *Computed vs illustrative:* a real discrete-event simulation with a seeded generator and invented durations. Label `illustrative="Simulated in your browser"`. Learning is not simulated; the caption says that staleness is a cost whose size figure 4 shows.
- *Reference values for testing:* mean/max utilization in synchronous mode for 64 slots is about 0.79, 0.52, 0.36, 0.22, 0.13 at σ = 0.1, 0.3, 0.5, 0.8, 1.2 (before counting training time); for 16 slots 0.84, 0.62, 0.47, 0.34, 0.24; for 256 slots at σ = 0.8, 0.15.
- *Mobile:* 8 of the simulated slots drawn; readouts above the chart.
- *Notice:* no mode has both full use and zero staleness, and even with nearly equal episode lengths the synchronous cluster idles: about a fifth of slot time at σ = 0.1, plus the time the trainer runs.

**3. "Sixty-four episodes, four that count" (interactive, bubble strip).** 64 episodes as circles with area equal to their normalized importance weight. Sliders: per-token difference between sampler and trainer, episode length, clip level (off at first). Readout: effective sample size, and bias introduced by clipping (on a known toy reward). Computed from random log-weights; label illustrative. *Notice:* length alone, at a fixed tiny difference per token, reduces the crowd to one circle. Clipping restores the crowd and moves the average.

**4. "How old can the data be?" (published data, dot-and-line chart).** AReaL Table 2, 1.5B model, AIME 2024. x: maximum staleness 0, 1, 2, 4, 8, 16, unlimited. Uncorrected: 42.0, 41.8, 40.0, 23.3, 35.7, 35.8, 34.0. Corrected: 42.0, 42.1, 41.8, 42.2, 41.0, 38.7, 36.9. Exact values. *Notice:* the correction buys roughly eight versions of delay, not unlimited delay.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `credit-assignment` | credit assignment | Working out which of many earlier actions caused a later outcome. |
| `long-horizon` | long-horizon task | A task in which many actions come before the result that is scored. |
| `straggler` | straggler | An episode that finishes much later than the others in its batch. |
| `asynchronous-rl` | asynchronous RL | Generating episodes and updating the model at the same time, without either waiting for the other. |
| `staleness` | staleness | How many updates the model has received since the version that generated a piece of data. |
| `off-policy` | off-policy | Learning from data that a different distribution than the current model's produced. |
| `sampler-trainer-mismatch` | sampler-trainer mismatch | A difference between the probabilities computed by the generating software and by the training software, even with equal weights. |
| `effective-sample-size` | effective sample size | The number of equally weighted samples that would carry as much information as a set of unequally weighted ones. |

## Terms and ideas assumed
- `policy-gradients`: log-likelihood weighted by advantage, variance, on-policy, offline. `rlvr`: group baseline.
- `rlhf`: value model, importance sampling and the clipped ratio.
- `supervised-fine-tuning`: loss mask. `distributed-training`: precision, communication. `rl-in-practice`: one sentence on sparse models routing differently in sampler and trainer.
- `agents`: trajectory, compaction, observation. `rl-environments`: episode, rollout, sandbox.

## Misconceptions to correct
1. **"RL finds out which step was the mistake."** With one reward at the end it pushes on all steps alike. Only many attempts separate them.
2. **"If sampler and trainer hold the same weights, the data is on-policy."** Different arithmetic gives different probabilities.
3. **"Importance weights fix off-policy data."** They remove bias at the price of variance, which grows with length until almost no information is left.

## Check prompts
1. *Two hundred uncertain choices, one decides the result, sixteen attempts. Can you tell which one from the update?* Hardly. Less than a tenth of the squared update falls on it; the rest is chance.
2. *Before moving the slider: per-token differences stay the same and episodes become ten times longer. What happens to the effective sample size?* The variance of the log-weights grows tenfold, so the effective size falls steeply, in the example from about 30 of 64 to about 4.

## Self-test questions
1. **Why are tool outputs left out of the loss?** The policy did not choose them. Raising their probability would train the model to predict its environment, not to act better.
2. **A team drops every episode that takes over an hour. Utilization rises. What is the hidden cost?** Long episodes are mostly the harder tasks, so the model is trained toward work that finishes quickly.
3. **What do asynchronous training and pause-and-resume have in common?** Both keep hardware busy, and both produce episodes written by several versions of the model.
4. **Why does staleness become more dangerous over time while a numerical mismatch stays about the same?** Updates based on stale data move the model further from the sampler, which makes the next data more off-policy. Rounding differences do not react to training.
5. **Why not simply apply exact importance weights to whole episodes?** They are products over thousands of tokens and become extremely unequal, so a few episodes dominate each update.
6. **Give two reasons to train separate specialists instead of one mixed run.** Settings and episode lengths differ between domains, and a failure in one run leaves the others untouched.

## Contested or unknown
- **Established:** stragglers waste much of a synchronous cluster; uncorrected staleness can break training.
- **Contested:** how much staleness is safe. Reports range from about 8 versions to claims of robustness at far longer delays with special methods, on small models.
- **Contested:** mixed runs against specialists; both are used by leading open labs.
- **Undisclosed:** episode lengths, attempts per task and staleness limits in closed models' training.

## Optional depth (at most two)
1. *Sending new weights mid-sentence.* PipelineRL swaps weights while sequences are being generated, so early tokens are staler than late ones.
2. *Training through compaction.* When an episode is longer than the context, the model summarizes and continues. CompactionRL trains the summaries with the same end reward, and has to correct for the summary's artificial closeness to the end.

## Hand-off
Training by domain leaves a lab with a model that codes, one that searches, one that writes, perhaps each at several effort levels. A user wants one. Averaging the weights helped two short runs in `mid-training`, but it is unreliable for specialists that have moved far apart. Training everything again repeats the cost. → `distillation`

## Sources
- GLM-5, 2026. https://arxiv.org/abs/2602.15763. Asynchronous design; masking of tool output and of tokens outside a band; dropping stale episodes; mixed reasoning RL.
- AReaL, Fu et al., 2025. https://arxiv.org/abs/2505.24298. Up to 2.57 times throughput; Table 2.
- PipelineRL, Piché et al., 2025. https://arxiv.org/abs/2509.19128. In-flight updates; effective sample size.
- Stable Asynchrony, Huang et al., 2026. https://arxiv.org/abs/2602.17616. Effective sample size falls before collapse.
- On the Origin and Evolution of Training-Inference Mismatch, Li et al., 2026. https://arxiv.org/abs/2610.40945. Two sources, different dynamics.
- Defeating Nondeterminism in LLM Inference, He et al. (Thinking Machines), 2025. https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/. 80 distinct completions; KL and collapse with and without correction.
- CompactionRL, Li et al., 2026. https://arxiv.org/abs/2607.05378. Training through compaction (optional depth).
- Kimi K3, 2026. https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf. Partial rollouts; per-token regularization; thousands of tool calls.
- DeepSeek-V4, 2026. https://arxiv.org/abs/2606.19348. Resuming interrupted generations; specialists.
- TMin, Khan et al., 2026. https://arxiv.org/abs/2612.04874. 64 tool calls, 65,536 tokens (its description of the TMax recipe).

**Verification notes.** Numbers read on 2026-12-28. The credit-assignment shares, utilization values and effective sample sizes were simulated for this outline; the formula (N − 1)/(N + T − 2) is an approximation that ignores the sampling variance on the deciding choice and matched the simulation to about one point for T of 16 or more. With 90% of 256 choices at 99% confidence, simulation and the adjusted formula both give 30%. The independence of per-token log-ratios is a simplification. The mismatch study used Qwen3-0.6B and 1.7B for 40 steps. AReaL's experiments are single-turn math and code, not agent tasks. The first author of 2602.17616 is taken from another paper's citation.
