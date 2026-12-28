# Outline: One model across thousands of GPUs (`distributed-training`)

**Central question:** Why can't you add chips and go proportionally faster?
**Two hard ideas:** a chip has three separate limits; each way of splitting the work runs into a different one. Sources opened 2026-12-28.

## After this lesson the reader can explain
1. The three limits (arithmetic, memory bandwidth, network) and how to tell which one a job is hitting.
2. Why training a 32B model needs about 512 GB before any activations, when the weights take 64 GB.
3. What splitting by data, by matrix and by layer each cost in memory, traffic and idle time.
4. Why speedup stalls: larger batches run into the gradient-noise limit, smaller shares per chip run into the network.
5. How 16-bit accumulation can delete a gradient, and why failures every few hours are planned for.

## Opening
Lesson 3.1 ended with 89 years on one H100 for Olmo 3 32B. The real run took about 44.5 days, on 512 GPUs and then 1,024. Two obstacles appear if chips are added naively: the model's training state does not fit on any one of them, and the chips must agree on the weights after every step. The lesson follows this one model through both.

## Sequence (about 2,200 words)

### 1. A chip has three speeds (330 words)
- **Point:** arithmetic, reading memory and talking to other chips are separate limits, and the slowest one sets the pace.
- **Reasoning:** H100: 990 TFLOP/s at 16-bit, 3.35 TB/s from its own memory, 450 GB/s each way to the other 7 GPUs in the server, 50 GB/s each way beyond it on a typical 400 Gb/s link. (Olmo 3's cluster had 200 Gb/s per GPU, so 25 GB/s; section 4 uses that number.) In the time to read one 2-byte number it can do about 590 operations (990e12 x 2 / 3.35e12). Training reuses each loaded weight across thousands of tokens at once, so memory bandwidth rarely limits it. Writing one token at a time is different: link forward to `inference-cost` in one sentence, do not explain. The ladder of ratios (1 : 1/7 : 1/67 for the three bandwidths) decides where each kind of traffic should run.
- **Source:** https://jax-ml.github.io/scaling-book/gpus/
- **Figure 1** (small table) here.

### 2. What fills the memory (330 words)
- **Point:** the weights are the small part.
- **Reasoning:** with the standard mixed-precision AdamW set-up: weights 2 bytes and gradients 2 bytes per parameter, plus a 4-byte copy of the weights and two 4-byte running statistics. Total 16 bytes. For 32B: 512 GB, or 6.4 H100s of 80 GB, against 64 GB of weights.
- Activations, the intermediate results the backward pass needs, come on top. They grow with tokens in flight, not parameters. The scaling book's accounting for a 13B model keeps the large matrix results of each layer, about 2.6 MB per token. For Olmo's 64 layers of the same width that is about 4.2 MB, so one 8,192-token sequence needs about 34 GB (derived estimate). Keeping only each layer's input and recomputing the rest cuts this to about 5 GB, for roughly one extra forward pass, a third more arithmetic (derived).
- **Note:** 16 bytes is ZeRO's accounting; the scaling book uses 10 because it counts differently (no separate stored gradient or copy). State the convention.
- **Sources:** https://arxiv.org/abs/1910.02054 ; https://jax-ml.github.io/scaling-book/training/

### 3. Three ways to cut the work (560 words, second hard idea)
- **Point:** each cut removes one problem and creates another.
- **Reasoning, on one 8-GPU server, 8,192 tokens per GPU:**
  - **By data.** Every GPU has the whole model and different text; gradients are averaged after each step. Traffic is proportional to the *model*, whatever the batch. Plain copies need 512 GB each: impossible. Fix: each GPU stores one eighth of all state and fetches weights as needed (ZeRO, or fully sharded data parallelism). State falls to 64 GB per GPU, but the 34 GB of activations stay, and 98 GB does not fit in 80. Two ways out: recompute activations, or spread each copy over more GPUs. Over 64 the state is 8 GB. Traffic is about 112 GB per GPU per step with 8 and 126 GB with 64, so it hardly changes.
  - **By matrix.** Each GPU holds a slice of every weight matrix, so partial results are exchanged inside every layer. Traffic is proportional to *tokens x width x layers*. About 150 GB per GPU here. Needs the fast links within a server.
  - **By layer.** GPU 1 has the first eighth of the layers, and so on. Only activations at the cuts move: about 1.3 GB. The cost is waiting: with 8 stages and m small batches in the pipe, the idle share is 7/(m + 7), so 47% at m = 8 and 18% at m = 32.
  - Real runs nest them. Llama 3 405B: 8 by matrix, 16 by layer, 128 by data, which is 16,384 GPUs. Olmo 3 32B needed only data splitting: 16 copies, each spread over 64 GPUs, one sequence of 8,192 tokens per GPU.
- **Sources:** Llama 3 Table 4 https://arxiv.org/abs/2407.21783 ; Olmo 3 Table 34 https://arxiv.org/abs/2512.13961 . The GB figures are derived, see Figure 2.
- **Figure 2** (signature) here. **Check prompt 1** before it.

### 4. Why the speedup stops (480 words)
- **Point:** arithmetic divides by the number of chips; the exchange does not.
- **Reasoning:**
  1. Hold Olmo's batch at 8.4M tokens. At 1,960 tokens/s per GPU the arithmetic is about 4,280 GPU-seconds per step, so 4,280/n seconds with n GPUs. If every GPU fetched all the weights and sent all the gradients over its own 25 GB/s link, 128 GB would take 5.1 s, whatever n is. Even with perfect overlap, step time cannot fall below that, and chips beyond about 840 are wasted.
  2. Olmo ran on 1,024. The prediction fails because it wastes the fast links. The eight GPUs of a server can each fetch a different eighth of the weights from outside and pass it round at 450 GB/s. Each number then crosses into the server once, over eight links together: about 0.64 s. The wall moves to about 6,700 GPUs, and at 1,024 the 4.2 s of arithmetic dominates. This is why exchanges are organized by levels, with most traffic on the shortest links. (Idealized arithmetic of ours; the report does not break down its traffic.)
  3. The other way to use more chips is a larger batch. By 3.1, noise falls as the batch grows. Beyond some size, the *gradient noise scale*, the estimate is already good and extra tokens per step are wasted. That size grows as training uses up the easy signal, which is why DeepSeek-V4-Flash starts with a small batch, raises it to 75.5M tokens and holds it there.
  4. The network and the noise scale together answer the central question.
- **Evidence:** Llama 3's share of peak arithmetic fell from 43% on 8K GPUs to 41% on 16K, because the batch per group had to shrink. Olmo 3 32B reports 41%.
- **Sources:** Olmo 3 Table 34; https://arxiv.org/abs/1812.06162 ; https://arxiv.org/abs/2606.19348
- **Figure 3** here. **Check prompt 2** before point 2.

### 5. Fewer bits, and what falls off the end (320 words)
- **Point:** halving bits halves traffic and memory, and small additions to large sums can vanish.
- **Reasoning:** BF16 keeps FP32's range but only 8 significant bits. Add 1 to a BF16 counter repeatedly and it stops at 256, because 257 is not representable and rounds back. An addend disappears once it is below 1/256 to 1/512 of the sum, depending on where the sum lies between two powers of two. Gradient accumulation is such a sum. In Nemotron's first divergence (3.1) the auxiliary contributions carried a weight of 0.05. That alone is only 1/20, which survives. They must also have been some 13 to 26 times smaller than the accumulated sum to vanish outright (derived; the report says only that they were "essentially lost"). Llama 3 keeps FP32 for accumulation for this reason. General rule: multiply in low precision, accumulate in high.
- BF16 is no longer the lowest step: Nemotron 3 Ultra did many of its large matrix multiplications in a 4-bit format, keeping embeddings and other sensitive parts in higher precision.
- **Source:** https://arxiv.org/abs/2606.15007 sections 2.2 and 2.7.
- **Figure 4** here.

### 6. Something is always broken (180 words)
- **Point:** at this scale failure is a rate to be budgeted.
- **Reasoning:** Llama 3 405B: 419 unexpected interruptions in 54 days on up to 16K GPUs, one every 3.1 hours (derived); about 78% attributed to confirmed or suspected hardware. One failed GPU can stop all, because every step waits for everyone; a slow one delays everyone. Hence frequent checkpoints: more often costs time, less often loses more work. A rarer fault is silent corruption (6 cases), which gives wrong numbers with no error.

## Figures
1. **"Three speeds of one chip"** (small table, sourced specs, derived times). Rows: own memory, a neighbour in the server, another server. Columns: bandwidth, time to move 1 GB, operations possible meanwhile. *Notice:* each step out costs roughly an order of magnitude.
2. **SIGNATURE. "Cut one model across eight GPUs"** (spatial view, computed).
   - Eight panels in a 4x2 grid, one server. Each shows a miniature of the model: 64 layers as rows, matrix width as columns, coloured where this GPU holds that part. Below each: an 80 GB memory gauge with two segments, *training state* (weights, gradients, optimizer) and *activations (estimate)*. Links are drawn between GPUs with thickness by traffic, and a step timeline is split into computing, exchanging and waiting.
   - *Primary control:* the cut (plain copies, sharded data, matrix, layer). *Second control:* tokens per GPU (1K to 64K). *Third, for sharded data only:* GPUs sharing one copy (8 or 64; at 64 the drawing shows one server of the eight).
   - *More settings:* recompute activations on/off; link speed (450 or 50 GB/s); micro-batches for the layer cut (1 to 64); model presets (13B, 32B).
   - *Formulas:* state = 16P bytes, divided by the number of GPUs sharing it when split. Activations = 2 x L x T x (d + 2F) bytes with F = 2.7d, the scaling book's accounting; with recomputation 2 x L x T x d and one extra forward pass (compute time x 4/3). Traffic per GPU: copies 2 x 2P x 7/8; sharded over s, 2 x 2P x (s-1)/s; matrix = 4 exchanges x L x (T x 8 tokens) x d x 2 bytes x 7/8; layer = 2 x (T x 8) x d x 2 bytes. Olmo constants: L = 64, d = 5,120, P = 32e9; 13B: L = 40, d = 5,120. Compute time = T / 1,960 s for 32B, scaled by P/32B. Idle share for layers = 7/(m+7). Assumes no overlap in the timeline; say so.
   - *Check values, 32B, 8,192 tokens per GPU:* plain copies 512 + 34 GB; sharded over 8, 64 + 34 = 98 GB, does not fit; with recomputation 64 + 5 = 69 GB; sharded over 64, 8 + 34 = 42 GB. At 64K tokens activations alone are 275 GB.
   - *Status:* computed from published constants, simplified; activations are an estimate and working buffers are left out. Label both.
   - *Initial state:* sharded over 8, 32B, 8,192 tokens, reading "does not fit: about 98 GB of 80 GB", in words as well as colour. *Reader task:* make it fit in two different ways, and see what each costs. *Notice:* change tokens per GPU: matrix traffic and activations follow it, data traffic does not.
   - Mobile: 2x4 grid, timeline below.
3. **"Where adding chips stops helping"** (log-log line chart, computed). Seconds per step against GPU count: the falling arithmetic line, a flat line for "every GPU fetches everything", a lower flat line for "fetch once per server, then share", and the resulting step time. A marker at 1,024 GPUs. *Changes:* exchange pattern (primary); batch (1M to 64M tokens). *More settings:* link speed between servers (25 or 50 GB/s). A shaded band marks batches past an adjustable noise scale (illustrative). *Check values:* 8.4M tokens, 25 GB/s: walls at about 840 and 6,700. *Notice:* the first pattern says Olmo's cluster was too large; the second says it was not. A larger batch also moves the wall right, into the shaded band.
4. **"Bits that fall off the end"** (binary view, live calculation). Two numbers as rows of cells, aligned by exponent: the running sum with its 8 significant bits, and the addend, whose bits slide right as it gets smaller until they pass the edge. The FP32 row beneath keeps them. *Changes:* auxiliary weight (default 0.05); how many times smaller the auxiliary gradient is than the accumulated sum before weighting (1 to 100, labelled illustrative); a "repeat 1,000 times" button. *Notice:* a weight of 0.05 alone survives; combined with a gradient some 13 to 26 times smaller it leaves the sum unchanged, and nothing signals an error.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `flop` | FLOP | One floating-point operation. FLOPs count the arithmetic of a run; FLOP/s is a chip's speed. |
| `memory-bandwidth` | Memory bandwidth | How fast a chip can read its own memory, as opposed to how much it can hold or compute. |
| `optimizer-state` | Optimizer state | The running statistics and high-precision copies an optimizer keeps for every weight. |
| `data-parallelism` | Data parallelism | Giving each chip different text for the same model and averaging the gradients. |
| `tensor-parallelism` | Tensor parallelism | Splitting each weight matrix across chips, which exchange partial results in every layer. |
| `pipeline-parallelism` | Pipeline parallelism | Giving each chip a consecutive block of layers and passing activations along. |
| `gradient-noise-scale` | Gradient noise scale | The batch size beyond which extra examples per step barely improve the gradient estimate. |
| `bf16` | BF16 | A 16-bit number format with the range of FP32 but only about two to three decimal digits of precision. |
| `utilization` | Utilization | The share of a chip's peak arithmetic that a job uses. |

## Terms and ideas assumed
Gradient noise, checkpoint, divergence, AdamW (`training-run`); layers, parameter counts, activations (`features-superposition`); batch and loss (`next-token-prediction`).

## Misconceptions
- "GPUs are busy if utilization is 40%, so 60% is waste." Peak is unreachable in practice; around 40% is what well-tuned published runs report.
- "Memory needed equals model size." State is 8 times the 16-bit weights under this accounting, before activations.
- "More bandwidth always helps." Only if traffic is the current limit.

## Check prompts
1. Before Figure 2: *You double the tokens each GPU processes per step. Which kind of split sends more data?* The matrix and layer splits; data-split traffic depends on the model's size.
2. In section 4: *This estimate says chips beyond about 840 are wasted, yet Olmo used 1,024 of them on these links. What did the estimate get wrong?* It let every GPU fetch everything over the slow link, when a server can fetch each number once and share it.

## Self-test questions
1. Why does the data split tolerate slow links better when each GPU has more tokens? The exchange is fixed while computing time grows.
2. Why is the matrix split kept inside one server? It exchanges activations in every layer and needs the fastest links.
3. What does the layer split trade traffic for? Idle time while the pipeline fills and drains.
4. Weights are 64 GB; why is 512 GB needed? Gradients, a high-precision copy and two statistics per weight.
5. Why can a sum in BF16 stop growing? An addend below half the gap between representable numbers rounds away.
6. Why does one slow GPU matter in a run of 16,000? Every step waits for the last participant.
7. Why not double the batch whenever you double the chips? Past the noise scale the gradient is already accurate, so the extra tokens barely improve the step.

## Contested or unknown
Closed labs publish little about failure rates or utilization, so the figures come from open reports. The best nesting of splits depends on hardware and is found by measurement; Llama 3's team built estimators for it.

## Optional depth
1. *Deeper:* choosing a checkpoint interval from failure rate and save time (interval about the square root of 2 x save time x mean time between failures; a standard result, no source opened).

## Hand-off
A cluster for a month is a fixed number of FLOPs. Olmo 3 32B spent about 1.06e24. Should they have gone into a larger model, or more text?

## Sources
- How to Scale Your Model, Google DeepMind authors, 2025, https://jax-ml.github.io/scaling-book/ . GPU specs, split costs, activation example.
- ZeRO, Rajbhandari et al., 2020, https://arxiv.org/abs/1910.02054 . 16 bytes per parameter, sharding.
- The Llama 3 Herd of Models, 2024, https://arxiv.org/abs/2407.21783 . Tables 4 and 5, FP32 accumulation.
- Olmo 3, 2025, https://arxiv.org/abs/2512.13961 . Tables 33-35, throughput 1,960 tokens/s per GPU, 200 Gb/s links, 41%.
- Nemotron 3 Ultra, 2026, https://arxiv.org/abs/2606.15007 . Precision failure, 4-bit training.
- An Empirical Model of Large-Batch Training, McCandlish et al., 2018, https://arxiv.org/abs/1812.06162 . Noise scale.
- DeepSeek-V4, 2026, https://arxiv.org/abs/2606.19348 . Batch schedule.
- Ultra-Scale Playbook, Hugging Face, 2025, https://huggingface.co/spaces/nanotron/ultrascale-playbook . Further reading; **not opened**.
