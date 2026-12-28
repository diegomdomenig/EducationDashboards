# 4.4 What sparsity costs and what it buys (`sparse-model-costs`)

**Central question:** If only 3% of the parameters run per token, what do the other 97% cost?

**Argument in one line:** sparsity removes arithmetic, which was often not the scarce resource, and adds to memory, to the batch needed to use that memory well, to network traffic and to the risk of instability. The penalty falls on writing, hardly on reading. Sparsity is worth it for large models serving many tokens, and the right degree depends on the task and on who pays which bill.

Show a "last checked 2026-12-28" date on the page (curriculum rule 5).

## After this lesson the reader can explain
1. Why a sparse model needs a much larger batch than a dense one before its hardware is used well, and why this widens the gap between reading and writing.
2. Where network traffic comes from, when it can be hidden behind computation, and why large sparse models want many chips on one fast network.
3. What activation outliers are, how routing may make them worse, and what two teams did about it.
4. Why "sparser is better" holds for training loss in one study and fails for mathematical reasoning in another.

## Opening
Lesson 4.3 ended with arithmetic per token cut to that of a 49B model. Put V4-Pro beside an imagined dense model with the same 49B active parameters. Arithmetic is equal, about 98 GFLOP per token. At one byte per weight the dense model fits in the 80 GB of one H100; V4-Pro needs about 1.6 TB, twenty of them, before storing any context. The question is what else is on the bill and what the extra 1.55T buys. (3% here is the share of *parameters* active; the share of experts chosen is lower, see section 5.)
The 49B dense model is hypothetical: say so. "Twenty" is 1,600 / 80, weights only. At 4 bits for the experts (how V4 is served) it is about 830 GB, or eleven.

## Sequence (about 2,250 words)

### 1. Memory: every expert must be ready (450 words). First hard idea, part one.
- **Point:** the 97% is not idle in a batch. It is read, and few tokens share each read.
- **Reasoning:** (a) From 4.1: a weight fetch is cheap only when many tokens share it. (b) In a dense layer all B tokens share it. In a sparse layer each expert gets on average B x k/E tokens. For V4-Pro, k/E = 6/384 = 1/64. (c) With one user, few experts are touched and the model reads only its active 49 GB. As the batch grows, almost all experts are touched, and each is read for a handful of tokens. (d) The measure to follow is chip time per token: how many milliseconds of one H100 a token occupies, whichever of reading and arithmetic takes longer.
- **Example (computed; uniform routing, 1 byte per weight, arithmetic in bf16, weights only):**

| Tokens per step | Dense 49B, chip-ms per token | V4-Pro, chip-ms per token |
|---|---|---|
| 1 | 14.6 | 14.6 |
| 64 | 0.23 | 4.7 |
| 512 | 0.10 | 0.92 |
| 4,096 | 0.10 | 0.11 |

  V4-Pro reads 24.8 GB always + 1,547 GB x (1 - (1 - 1/64)^B) per step; the dense model always reads 49 GB. Divide by B and by 3.35 TB/s. The floor is arithmetic: 98 GFLOP / 989.5 TFLOP/s = 0.10 ms.
- **What the table says:** the two start together, separate by up to about 29 times (near 148 tokens), and meet again. The dense model reaches the arithmetic floor at about 148 tokens (4.1's crossover for 8-bit weights), V4-Pro at about 4,700.
- **Consequence for reading and writing (two sentences):** one 8,192-token prompt already supplies more than 4,700 tokens in a single pass, so reading costs the same in both models. At 64 requests a written token costs V4-Pro about 47 times as much as a read one, against 2.3 for the dense model (weights only), so sparsity widens the gap of 4.1 and weighs most on workloads that mostly generate, such as the RL of Section 6.
- **Who is affected:** sparse models are cheap for operators with much traffic. For low-latency serving with small batches, NVIDIA's analysis finds loading weights to be the bottleneck. https://arxiv.org/abs/2601.18089 (section 2.1)
- **Figure:** 1 (signature).

### 2. Network: tokens travel to their experts (450 words). First hard idea, part two.
- **Point:** experts sit on different chips, so every mixture layer sends each token out and back.
- **Reasoning:** (a) No chip holds 1.6 TB, so experts are spread out: expert parallelism, a fourth way of splitting beside the three in 3.2. (b) For each layer a token's vector goes to the chips of its chosen experts and results return. (c) V4 counts 3 bytes per number of width: 3 x 7,168 bytes per token and expert. With 6 experts that is 129 KB per layer, 7.9 MB per token over 61 layers (upper limit, since some experts are local). (d) Uneven loads make every chip wait for the busiest one, so balance matters for speed as well as learning.
- **When it can be hidden:** send the next group's data while computing the current one. V4's condition: communication disappears when arithmetic speed / network speed is at most 6,144 FLOP per byte (twice the expert's hidden size). Computed for three cases:

| Link | Arithmetic | FLOP per byte | Hidden? |
|---|---|---|---|
| H100, inside a server of 8 (450 GB/s each way) | 8-bit | 4,400 | yes |
| H100, between servers (50 GB/s) | 8-bit | 39,600 | no, by a factor of six |
| GB200, rack of 72 chips on one network (900 GB/s each way) | 8-bit | 5,600 | barely |
| the same rack | 4-bit | 11,100 | no |

- **Point to draw out:** the first row cannot happen for this model. Even at 4 bits V4-Pro needs at least eleven H100s and a server holds eight, so some traffic must cross the slow link. This is why large sparse models want many chips on one fast network, and why faster arithmetic makes the network matter more.
- **Conflict to report:** DeepSeek's profiling finds communication shorter than computation in V4's layers. NVIDIA estimates it at about 9 times computation for Qwen3-235B on GB200 with 4-bit arithmetic. Three things differ. The experts are half as wide (1,536 against 3,072), the arithmetic is faster, and the work is counted differently: NVIDIA charges each expert for one matrix, DeepSeek for three. Counting three would bring 9 down to about 3 (our recalculation, label it so).
- **What designers do:** GLM-5 cut its layer count to 80 to reduce this traffic. K3 and Nemotron 3 Ultra shrink the vector before sending it (7,168 to 3,584; 8,192 to 2,048) and spend the saving on more experts.
- **Figure:** none; the table carries it.

### 3. Keeping it stable: outliers and routing (400 words). Second hard idea.
- **Point:** a few huge values can derail a run, and a learned route can feed them.
- **Reasoning:** (a) Recall loss spikes and rollback from 3.1. DeepSeek reported no irrecoverable spike and no rollback for V3. V4 was different: spikes recurred, rollback only postponed them, and they consistently coincided with outliers in the mixture layers. (b) How outliers arise: the MLP's gate multiplies two unbounded numbers, so when both are large the product is very large, and low-precision formats handle that badly (from 3.2). (c) DeepSeek reports that routing appears to make it worse, a "vicious cycle". A plausible reading, marked as such: an odd value changes the route, the token reaches an expert not used to it, and that update shifts the routes of the next step.
- **Two responses in V4:**
  - *Clamping,* applied throughout training: limit one factor to [-10, 10] and the other to at most 10. It removes the extreme values themselves.
  - *Anticipatory routing:* choose the routes for step t using slightly older weights, so that features and routes no longer change together. It costs about 20% more time while on, so it works as an emergency mode: a detected spike triggers a short rollback, the mode runs for a while, and training returns to normal.
  - DeepSeek writes that a theoretical understanding of the mechanisms "remains an open question for now" (section 4.2.3).
- **K3's independent answer:** a smooth cap on both factors, at 4 and 25, plus a normalization on the experts' summed output.
- **Figure:** 2.

### 4. The other change: how layers are connected (120 words, then a `<Deeper>` block)
- **Body:** 2.1 said that the plain residual sum is now being modified. The largest sparse models adopted the changes, though both help dense models too. They answer two separate problems.
  - *The sum dilutes.* It grows with depth, so each later layer changes it by a smaller fraction, and no layer can choose which earlier outputs to read. In Kimi K3 each layer takes a learned weighted average of earlier outputs instead (attention residuals).
  - *Learned mixing compounds.* Several parallel streams with learned mixing between layers (hyper-connections) give signals more routes and improve results, but they lose the plain sum's property of passing a signal through unchanged, and small gains multiply across layers. DeepSeek-V4 constrains the mixing to restore that property.
- **`<Deeper title="Mixing sixty times without blowing up">`:** see optional depth 1, with figure 3.

### 5. How sparse? (600 words)
- **Point:** what sparsity buys is real, but which measure you look at changes the answer.
- **Reasoning:** (a) Fix training compute and lower the share of experts that run. (b) *By loss:* over 300 models up to 28B parameters, sparser models needed less compute for the same loss, and the advantage grew with budget. A model with 0.85B active and 17.5B total parameters roughly matched a dense 6.1B on 1T tokens, over 7 times cheaper in compute. (c) That law counts arithmetic only; the authors list hardware cost as a limitation. Sections 1 and 2 are what it leaves out.
- **By task:** (d) a second study trained families of models on the same 125B tokens, adding experts while keeping the active size fixed. More experts always lowered training loss. TriviaQA (recall of facts) improved with it almost without exception. GSM8K (grade-school maths word problems) did not: in one family, going from 8 to 128 experts took TriviaQA from about 27% to 42% and GSM8K from about 35% to 24%. Later RL training and voting over many answers raised scores without removing the pattern. (e) Two factors are at work, and the authors name both. Maths scores follow the computation done per token, which more experts do not add. And with the text fixed, more total parameters means fewer training tokens per parameter: maths peaked near 20 tokens per parameter, while recall kept gaining below that. (f) Limits: small models, one data budget, noisy maths scores. The authors expect more data to favour sparser models again.
- **What to take from it:** extra parameters store facts (3.8), and loss is not ability (3.4). A sparse model buys knowledge cheaply; skills that need work on each token still depend on the active part.
- **What labs chose:** share of parameters active: DeepSeek-V3 5.5%, V4-Flash 4.6%, V4-Pro 3.1%, K2 3.1%, K3 3.7%, GLM-5 5.4%, Nemotron 3 Ultra 10%. The share of *experts* chosen (activation ratio) is lower: 1.6% for V4-Pro and 1.8% for K3. Keep the two apart; the studies in (b) and (d) use expert ratios.
- **Sources:** https://arxiv.org/abs/2507.17702 ; https://arxiv.org/abs/2508.18672
- **Figures:** 4 and 5.

### 6. When to stay dense (200 words, one or two paragraphs)
- Small models; services with small batches; tight memory; teams that value a predictable run. Meta gave training stability as its reason for a dense Llama 3. Olmo 3 is also dense at 7B and 32B (section 3.2 of https://arxiv.org/abs/2512.13961, which presents it as following Olmo 2).
- **Counter-case, to prevent a slogan:** for a single user with plenty of cheap, slow memory, sparse can be better: only active weights are read per token. DeepSeek cites the full V3 running at almost 20 tokens per second on a server of about $10,000. The question is which is scarce, capacity or bandwidth.
- Then the hand-off.

## Figures (4 in the body, 1 in a `<Deeper>` block)

### Figure 1. SIGNATURE. "One step's bill"
**Form:** two machines side by side, as unit grids, above one linked chart.
- **Main view:** left, dense 49B; right, V4-Pro. Each square is 10 GB of weights at one byte (5 squares against 160). Squares light up when read in this step. For V4-Pro, two and a half squares (24.8 GB: attention, shared experts and the rest) are always lit; the others are routed experts and light in proportion to 1 - (1 - 1/64)^B, which gives about five squares at B = 1. Chip outlines (80 GB, 8 squares) group them: 1 chip against 20.
- **Headline measure, chip-milliseconds per token,** printed large for each machine and drawn below as two curves against tokens per step (log-log, 1 to 32,768) with a cursor at the current batch. Each machine carries a label, "waiting for memory" or "limited by arithmetic". Formula: max(bytes read / (B x 3.35 TB/s), 98 GFLOP / 989.5 TFLOP/s).
- **Controls:** tokens per step (log); bits per expert weight (16, 8, 4); share of experts chosen (1/8 to 1/128, active size fixed).
- **Computed:** from V4's published settings with 4.1's H100 figures. Assumptions printed under the figure: uniform routing, weights only, ideal hardware, network excluded, and only busy chip time counted (chips waiting for others would add to the sparse bill).
- **Initial state:** B = 64, 8 bits: 4.7 against 0.23, about 20 times.
- **Notice:** at B = 1 the two cost the same. The curves separate, reach 29 to 1 near 148 tokens and rejoin near 4,700. That gap is what the other 97% costs. A mark at 8,192 shows one long prompt being read, already past the join.
- **Mobile:** machines stack; squares shrink to at least 6 px.

### Figure 2. "Two numbers that multiply"
**Form:** response surface or curve plus a histogram. Gate and value on two axes, product as colour; the reader drags a point. Switch: unbounded (SwiGLU), V4 clamp, K3 smooth cap (4 tanh(x/4) x sigmoid(x), times 25 tanh(y/25)).
- **Beside it:** products from 100,000 heavy-tailed random pairs, on a log axis, with the largest value printed. Computed; inputs illustrative.
- **Notice:** near zero all three agree, so ordinary behaviour is kept; only the rare extreme is cut.

### Figure 3 (inside `<Deeper>`). "One signal through sixty mixings"
**Form:** `LineChart`, log axis, one quantity only: gain on a signal that enters at the first layer, against depth. Free mixing and constrained mixing, switched by a "constrain" toggle that leaves the free curve as a ghost.
- **Computed live:** product of 60 matrices, 4 x 4, identity plus noise of size s; the constrained version is normalised for 20 rounds so that rows and columns are non-negative and sum to 1. Gain is the largest singular value of the product. Checked over 5 seeds: at s = 0.2 free gain 18-176 and constrained 1.00-1.01; at s = 0.3 free gain 142-8,600.
- **Reader changes:** noise size, seed, constrain.
- Labelled "Simulated in your browser". Published anchors in the caption: about 3,000 against 1.6 in a 27B model (mHC paper).
- **Notice:** tiny excesses compound across layers, and the constraint removes the compounding while keeping the mixing. The caption says that this is the gain on one early signal. The stream as a whole still grows, because every layer goes on adding to it.

### Figure 4. "What a sparser model saves, and what it adds"
**Form:** explorer with one shared x axis (share of experts active, 100% to 0.8%, log) and two stacked panels: compute saving and total memory.
- **Compute saving from the paper's fitted law** (Tian et al., eq. 13, Table 2): EL = Â^(a + d·log10 C + g·(ln G)^2 + b·ln G), a = 1.23, d = -0.0761, g = 0.0167, b = -0.117; 1/Â = 1/(A + 1/(1/0.0163 - 1/5.28e16)) + 1/5.28e16. **The paper writes only "log".** Base 10 for C and natural log for G is my reading; it reproduces the paper's "over 7x" as 6.9 at A = 3.1%, G = 12, C = 10^22. Other readings give absurd values. State this in a code comment.
- **Values, G = 12:**

| Share active | 10^20 FLOP | 10^21 | 10^22 |
|---|---|---|---|
| 25% | 1.9 | 2.1 | 2.3 |
| 12.5% | 2.6 | 3.0 | 3.4 |
| 6.25% | 3.4 | 4.1 | 5.0 |
| 3.1% | 4.3 | 5.5 | 6.9 |
| 1.6% | 5.2 | 6.8 | 8.8 |

- **Reader changes:** training budget (10^20 to 10^22 only; do not extrapolate to frontier runs near 10^25) and active size. Memory = always-active part + active expert part / A, computed. The caption adds that traffic per token depends on how many experts are chosen, not on how many exist, so it does not change along this axis.
- **Notice:** the saving flattens while memory keeps climbing.

### Figure 5. "Lower loss, worse arithmetic"
**Form:** published data, two aligned panels sharing the x axis (number of experts): TriviaQA and GSM8K accuracy, from Nakamura et al., Figure 3. The family with width 2,048 and 4 experts chosen is drawn boldly; the other ten or so families are faint, so the noise is visible.
- **Values (read from the vector plot, approximate; label them so):**

| Experts | Training loss | TriviaQA | GSM8K |
|---|---|---|---|
| 8 | 1.74 | 27% | 35% |
| 16 | 1.69 | 31% | 32% |
| 32 | 1.66 | 34% | 30% |
| 64 | 1.63 | 40% | 33% |
| 128 | 1.61 | 42% | 24% |

- The expert counts are inferred from the order of the points (five per family, up to 128 at this width). The other families can be extracted from the paper's PDF in the same way.
- **Setup printed beside it:** 125B training tokens for every model, 4 experts per token, so active size is fixed and larger totals mean fewer tokens per parameter.
- **Reader action:** sees loss and TriviaQA, predicts the GSM8K points, then reveals them. **Notice:** the same five models come out in nearly the opposite order, unevenly.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `expert-parallelism` | Expert parallelism | Spreading the experts of a layer over many chips, so that tokens are sent to the chips holding their experts and the results are sent back. |
| `activation-ratio` | Activation ratio | The share of a layer's experts that run for each token. Lower means sparser. |
| `activation-outlier` | Activation outlier | A value inside the network far larger than the rest, which can overflow low-precision formats and set off a loss spike. |
| `anticipatory-routing` | Anticipatory routing | Choosing the experts for a training step with slightly older weights, so that routes and features do not change at the same moment. |
| `hyper-connections` | Hyper-connections | Several parallel residual streams with learned mixing between layers, in place of a single running sum. |
| `attention-residuals` | Attention residuals | Letting a layer take a learned weighted average of earlier layers' outputs, in place of their plain sum. |

## Terms and ideas assumed
- `mixture-of-experts`: all its terms.
- `inference-cost`: `memory-bound`, `decode`, sharing a fetch across a batch, 295 tokens on an H100 (148 at 8 bits), `quantization-aware-training`.
- `distributed-training`: three limits, splitting a model, reduced precision.
- `training-run`: loss spike, rollback.
- `attention-residual-stream`: residual stream as a plain sum.
- `scaling-laws`: compute budget, power law. `loss-and-capability`: loss is not ability.

## Misconceptions
1. *"A model with 49B active parameters costs the same to run as a dense 49B model."* Only the arithmetic is the same.
2. *"Sparser is always better, since loss keeps falling."* That counts arithmetic and loss. Memory, batch size and reasoning tasks can each reverse it.
3. *"The two percentages mean the same."* Active over total parameters (3.1%) and experts run over experts held (1.6%) differ, because attention and shared parts always run.

## Check prompts
1. (Section 1) *A batch of 64 tokens reaches a layer with 384 experts, 6 chosen per token. How many tokens does an average expert get?* One: 64 x 6 / 384. Its weights are fetched for a single token.
2. (Section 5) *Two models have equal training loss. One is much sparser. Would you expect them to be equally good at maths?* Not necessarily. In one controlled study the one with more active computation did better.

## Self-test questions
1. **Why is a sparse model relatively cheaper for a large provider than for a small one?** Each expert sees only a small part of the batch, so the weight fetches are well used only when very many tokens are processed together.
2. **At one token per step, V4-Pro and a dense 49B model read about the same number of bytes. Why does the sparse one still need so much more memory hardware?** Any expert may be chosen for the next token, so all must be held where they can be read quickly.
3. **A new chip doubles arithmetic speed but keeps the same network. What happens to a sparse model that could just hide its communication?** Computation finishes sooner, so communication no longer fits behind it and becomes the limit.
4. **Why might it help to choose routes with slightly older weights?** Routes and features then stop reacting to each other within one step, which interrupts a loop in which an outlier changes the route and the new route produces more outliers. The developers report that it works and say that the reason is not established.
5. **Why does freely learned mixing between layers become unstable in deep networks, and why does making rows and columns sum to one help?** Mixing matrices multiply across layers, so small gains compound. With non-negative entries that sum to one, each step can only redistribute the signal.
6. **A paper shows that a 3% activation ratio gives a 7-fold saving. What should you ask before copying it?** Saving in what (here training FLOPs at equal loss), at which budget and size, and whether your memory, batch sizes and target tasks match.
7. **When is a sparse model attractive for one person on their own machine?** When memory is large and cheap but slow. Only the active weights are read per token, so it can respond faster than a dense model of similar ability.

## Contested or unknown
- Why loss spikes arise in V4 and why its two remedies work. DeepSeek calls it open.
- The best activation ratio for reasoning. Small studies disagree with the simple reading of loss-based laws, and frontier labs do not publish their ablations.
- Whether communication dominates: depends on hardware and expert size, and the two published analyses use different systems.
- Constrained mixing against averaging over blocks: the second paper reports parity with a light version of the first; there is no independent comparison at scale.
- K3's 2.5-fold efficiency gain over K2 combines architecture, data and training changes. No share can be assigned to sparsity.

## Optional depth (three blocks)
1. **Mixing sixty times without blowing up** (with figure 3; opened from section 4). Free mixing multiplies matrices across depth: in a 27B model the gain peaked at about 3,000. Making the rows and columns of each matrix non-negative and sum to 1 lets it redistribute and not amplify, and the gain stayed near 1.6, for 6.7% more training time (https://arxiv.org/abs/2512.24880). The averaging design works on blocks in K3: 93 layers in blocks of 12, the eighth partial, plus the embedding. It is reported to match a plain model trained with 1.25 times the compute, read from curves fitted to models of up to 528M active parameters, at 5.6 PFLOP/s-days (https://arxiv.org/abs/2603.15031).
2. **Where 6,144 comes from.** Per token and expert: 6 x h x d FLOP of work, 3 x h bytes of traffic; the width h cancels and leaves 2d, with d = 3,072.
3. **Shrinking the vector before routing.** Nemotron 3 Ultra: 8,192 to 2,048, 22 of 512 experts. K3: 7,168 to 3,584, 16 of 896. Extra matrices in a chain were one cause of K3's exploding activations, hence its added normalization.

## Hand-off
Section 4 closes. A capable base model can now be built and run at reasonable cost: context is compressed, most parameters rest on any given token, and the run stays stable. Type a question into it, and it may still reply with four more questions, because continuing a document is all it was trained to do. The next section changes the signal.

## Sources
| Title | Authors, year | URL | Supports |
|---|---|---|---|
| DeepSeek-V4 | DeepSeek-AI, 2026 | https://arxiv.org/abs/2606.19348 | Configuration, traffic condition (3.1), stability (4.2.3), limitations (6) |
| Kimi K3 | Kimi Team, 2026 | https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf | Smaller expert width, smooth cap, blocks, Table 1 |
| LatentMoE | Elango et al., 2026 | https://arxiv.org/abs/2601.18089 | Memory and network limits, factor of 9; GB200 speeds |
| DeepSeek-V3 | DeepSeek-AI, 2024 | https://arxiv.org/abs/2412.19437 | No irrecoverable spikes or rollbacks |
| Insights into DeepSeek-V3 | DeepSeek-AI, 2025 | https://arxiv.org/abs/2505.09343 | Single-user case, 20 tokens per second |
| mHC | Xie et al., 2025 | https://arxiv.org/abs/2512.24880 | Gain of 3,000 against 1.6; 6.7% |
| Attention Residuals | Kimi Team, 2026 | https://arxiv.org/abs/2603.15031 | Dilution in the plain sum; 1.25x |
| Towards Greater Leverage | Tian et al., 2025 | https://arxiv.org/abs/2507.17702 | Saving law, over 7x, FLOP-only limitation |
| Optimal Sparsity of MoE Language Models for Reasoning Tasks | Nakamura et al., 2025 (ICLR 2026) | https://arxiv.org/abs/2508.18672 | Recall against reasoning |
| Nemotron 3 Ultra; GLM-5 | NVIDIA; GLM-5 Team, 2026 | https://arxiv.org/abs/2606.15007 ; https://arxiv.org/abs/2602.15763 | Configurations; fewer layers to cut traffic |
| The Llama 3 Herd of Models | Llama Team, 2024 | https://arxiv.org/abs/2407.21783 | Dense chosen for stability |
| Olmo 3 | Olmo Team, 2025 | https://arxiv.org/abs/2512.13961 | Dense at 7B and 32B |
| NVIDIA H100 product page | NVIDIA, read 2026-12-28 | https://www.nvidia.com/en-us/data-center/h100/ | 900 GB/s link (both directions), speeds |

**Not verified:** V4 does not say whether its network speed B counts one direction or both; I used one (450 GB/s), and the in-server conclusion holds either way. 50 GB/s per GPU between servers is a typical 400 Gb/s network card, not a figure from these reports. For GB200, the 8-bit speed is taken as half of the 10 PFLOP/s that NVIDIA's paper gives at 4 bits. The curriculum says that each K3 layer attends over the outputs of earlier layers; the report uses blocks of layers, so follow the wording in optional depth 1.
