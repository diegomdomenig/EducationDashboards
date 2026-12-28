# 4.1 Why writing costs more than reading (`inference-cost`)

**Central question:** Why is reading a prompt cheap and writing an answer expensive?

**Argument in one line:** each token needs the same arithmetic whether it is read or written, but written tokens arrive one at a time, so the chip spends its time fetching weights and stored context from memory. Sharing the fetch across requests fixes the weights and not the context.

## After this lesson the reader can explain
1. Why a model stores keys and values for every past token, and what would have to be recomputed without them.
2. Why generation is limited by memory bandwidth while prompt reading is limited by arithmetic, with numbers for one model on one machine.
3. Why batching makes tokens cheaper but each user slower, why long contexts make it stop helping, and why written tokens are priced a few times higher than read ones when a single user's cost hundreds of times more to produce.
4. Why a repeated prompt prefix is billed at a small fraction of a new one.
5. How draft-then-verify decoding turns some writing back into reading without changing the output distribution.

## Opening
Lesson 3.8 ended with a trained base model whose every answer must be paid for. Open on a price list: DeepSeek lists V4-Pro (off-peak, read 2026-12-28) at $0.022 per million cached input tokens, $0.66 per million uncached input tokens and $1.98 per million output tokens. That is 1 : 30 : 90. One set of weights does all three. (The listed price is for the August release, V4-Pro-0813. The technical report cited below describes the April preview.) Lesson 3.3 treated cost per token as one number proportional to size; this lesson takes it apart. Prices are commercial decisions, so use them as motivation and never as a measurement of cost. Section 4 returns to the factor of 3 between output and input.
Source: https://api-docs.deepseek.com/quick_start/pricing

Then the first `<Check>` (generation is serial; see Check prompts).

## Running example for the whole lesson
**Llama 3.1 70B, 16-bit weights, on one server of eight H100s.** Dense, published, simple.
- 80 layers, 64 query heads, 8 key/value heads, width 8,192 (Llama 3 paper, Table 3). In words: each group of 8 query heads shares one set of keys and values (named and weighed up in 4.2). Head size 8,192 / 64 = 128. Parameters: use 70.6B (nominal "70B").
- Per H100 (SXM): 989.5 TFLOP/s at bf16 (NVIDIA lists 1,979 *with sparsity*; halve it), 80 GB, 3.35 TB/s. Eight: 7.9 PFLOP/s, 640 GB, 26.8 TB/s.
- All timings are **computed lower bounds**: perfect efficiency, no communication between GPUs. Say this once in the text and in each figure.

| Quantity | Value | How |
|---|---|---|
| Weights | 141 GB | 70.6B x 2 bytes |
| Arithmetic per token, weights | 141 GFLOP | 2 x parameters |
| Read all weights once | 5.27 ms | 141 GB / 26.8 TB/s |
| Arithmetic for one token | 0.018 ms | 141 GFLOP / 7.9 PFLOP/s |
| Cache per token | 327,680 bytes | 2 x 80 x 8 x 128 x 2 |
| Cache at 8,192 tokens | 2.68 GB | |
| Cache at 131,072 tokens | 42.9 GB | |

## Sequence (about 2,100 words)

### 1. The same arithmetic, two schedules (300 words)
- **Point:** reading and writing do nearly the same work per token; what differs is how many tokens are available at once.
- **Reasoning:** (a) Under the causal mask all prompt positions can be computed in one pass, because the tokens already exist. (b) An answer token does not exist until the previous one is sampled. (c) So a 1,000-token prompt is one pass and a 1,000-token answer is 1,000 passes. (d) Name the phases: prefill and decode.
- **Example:** both cost about 141 GFLOP per token through the weights. If arithmetic set the price, they would cost the same.
- **Figure:** none; the Check sits here.

### 2. What must be remembered between passes (400 words)
- **Point:** keys and values of past tokens never change, so store them. This is the KV cache.
- **Reasoning:** (a) Naively, writing token n+1 re-runs all n earlier tokens. (b) Under the causal mask, an earlier token's state cannot depend on later ones, so recomputation gives identical results. (c) A new token touches earlier ones only through their keys and values. (d) Store those: each step then processes one token through the weights and reads the cache.
- **Attention cost:** each new token compares itself with all n past tokens, so a step's attention work grows linearly with n, and reading a whole prompt of length N costs on the order of N^2/2 comparisons. For this model the attention arithmetic at position n is about 2.62 MFLOP x n (4 x 8,192 x 80), which passes the 141 GFLOP of the weights at about n = 54,000. In an 8K prompt it is 7% of the arithmetic, at 128K 55%, at 1M 91%.
- **Example:** 328 KB per token; an 8K conversation holds 2.7 GB. DeepSeek publishes the same 327.68 KB for Qwen-2.5 72B, which has the same shape: https://arxiv.org/abs/2505.09343 (Table 1).
- **Figure:** 1 (signature).

### 3. Fetching costs more than calculating (400 words). First hard idea lands here.
- **Point:** in decode, the chip waits for memory.
- **Reasoning:** (a) Recall the memory-bandwidth limit from 3.2: weights sit in memory beside the chip and must be carried to the arithmetic units on every pass. (b) One token: 5.27 ms to carry the weights, 0.018 ms to use them. (c) The ratio, about 295, belongs to the H100. Lesson 3.2 found about 590 operations in the time it takes to read one 2-byte number; each weight needs two operations per token, a multiply and an add, so 295 tokens can share one fetch before arithmetic becomes the limit. (d) In prefill, thousands of prompt tokens share the fetch, so arithmetic dominates: an 8,192-token prompt takes about 157 ms, or 19 microseconds per token. (e) In decode with one user, one token pays for the whole fetch: at most 190 tokens per second, about 280 times more machine time per token than prefill.
- **Read-out in words:** step time = (time to read each request's cache) + max(time to read weights, time to compute). Give this equation; it is the idea. $t_\text{step} = \frac{B \cdot KV}{BW} + \max\!\left(\frac{W}{BW}, \frac{2PB}{F}\right)$
- **Source:** formula and the 295-token figure for H100, https://jax-ml.github.io/scaling-book/inference/
- **Figure:** 2.

### 4. Sharing the fetch, and what cannot be shared (500 words). Second half of the bandwidth idea.
- **Point:** batching divides the weight fetch among users, but every user brings their own cache.
- **Reasoning:** (a) Answer B users in one pass: the weights are read once. (b) Without caches the crossover to arithmetic-limited would be at B = 295. (c) Each cache must be read too, every step. At 8K context, 53 caches equal the size of the weights. (d) So total throughput flattens and each user slows down. (e) Memory also runs out: 499 GB is left after the weights, enough for about 185 requests at 8K, 46 at 32K, 11 at 128K.
- **Example table (8K context, computed). Last column: machine time per written token over machine time per read token (19 microseconds).**

| Requests | Step time | Tokens/s per user | Tokens/s total | Write / read |
|---|---|---|---|---|
| 1 | 5.4 ms | 186 | 186 | 280 |
| 8 | 6.1 ms | 165 | 1,318 | 40 |
| 64 | 11.7 ms | 86 | 5,480 | 9.5 |
| 128 | 18.1 ms | 55 | 7,076 | 7.4 |
| 185 (memory full) | 23.8 ms | 42 | 7,773 | 6.7 |

  At 32K and 32 requests: 18.1 ms, 55 per user, 1,769 total.
- **Answer to the opening question:** batching takes the gap from 280 to about 7. What remains is mostly cache, so smaller caches (4.2) narrow it further, as does drafting (section 6). With a cache one tenth the size, 295 requests would bring it to about 1.5 (computed). A price ratio of 3 is therefore plausible, and it is still a price: operators do not publish their batch sizes or costs.
- **Trade named:** latency for the user against throughput for the operator. The same mechanism is consistent with cheaper batch APIs and dearer fast modes, without proving how they are priced.
- **How real servers differ from the model here (two sentences):** requests join and leave a running batch at any step, so they do not start and finish together. Reading and writing are often placed on separate machines, because one is limited by arithmetic and the other by memory.
- **Figure:** 3.

### 5. Reading the same thing twice (200 words)
- **Point:** the cache for a prefix depends only on the prefix, so it can be kept and reused.
- **Reasoning:** (a) Causal masking again: a shared opening gives identical keys and values whatever follows. (b) Load them instead of computing them. (c) Any change early in the text invalidates everything after it. (d) Reuse saves prefill only; during decode the cache must still be read at every step.
- **Example:** cached input at 1/30 of the uncached price (DeepSeek V4-Pro). DeepSeek-V4 stores compressed caches on disk for shared-prefix requests: https://arxiv.org/abs/2606.19348 (section 3.5.2).
- **Figure:** 4 (small).

### 6. Remedies built in during training (300 words)
- **Point:** training can make each fetch smaller, or make one fetch yield several tokens.
- **Fewer bits.** Weights at 4 bits instead of 16 are a quarter of the bytes. Rounding a finished model can hurt it, so apply the rounding in the forward pass during training and let the weights adapt: quantization-aware training. DeepSeek-V4 and Kimi K3 do this after pretraining for the weights that dominate their memory. (Their expert weights: say "the bulk of their weights" and link forward to `mixture-of-experts`; do not use the word "expert".)
- **Draft, then verify.** Checking several proposed tokens is reading, and reading is cheap. A cheap drafter proposes; the large model scores all proposals in one pass and keeps or replaces them by a rule that leaves the output distributed exactly as if it had written alone. State the guarantee in words; the rule itself is in optional depth 1. What changes is speed, and only when drafts are good.
- **Where the drafter comes from.** Multi-token prediction adds a small module trained to predict one token further ahead. It is an auxiliary loss during training and a drafter at inference. DeepSeek-V3 accepts 85-90% of these second tokens and reports 1.8 times the tokens per second. Drafting pays less on open-ended text than on code (Nemotron 3 Ultra, Table 6).
- **Figure:** 5.

### 7. Hand-off (included in the 6 total; about 100 words)

## Figures (5)

### Figure 1. SIGNATURE. "Reading a thousand tokens, writing a thousand tokens"
**Form:** live simulation on one unbroken time axis, with a zoom on a single step and a memory bar below.
- **Main band, time.** The prompt is a sliver at the left holding 1,000 chips. The answer is a long comb of 1,000 steps, one chip each. With the initial settings the sliver lasts 18 ms and the comb 5.3 s, about 290 to 1, drawn to scale. The first words are legible (the 360-divisors question and a short answer, labelled illustrative); the rest are plain marks.
- **Zoom, one step.** The step under the cursor opens into three fills: weights read, cache read, arithmetic not hidden behind the weight read (max(weight, compute) - weight). Concurrent arithmetic is a thin line beneath, so the reader sees that it is almost empty. Its three numbers are printed.
- **Memory bar.** 640 GB: fixed weights, then one segment per request that lengthens with every token. An outline marks capacity.
- **Permanent readout:** machine time per token, read and written, and their ratio. Secondary: tokens per second per user, total tokens per second.
- **Controls, in this order:** requests at once (1 to 256, log); prompt length (512 to 131,072, log); play/pause/step/reset via `Player`. The answer stays at 1,000 tokens. Reaching capacity stops the run with the label "out of memory", not a colour alone.
- **Formulas:** prefill = max(weight read, B x (2PN + 2.62M x N^2/2)/F); step = B x KV x n / BW + max(2P/BW, 2PB/F). Attention arithmetic in decode is only 8 FLOP per cached byte here, far under 295, so the cache read hides it.
- **Initial state:** one request, prompt 1,000, answer 1,000, finished, zoom open on one step. Replay runs slowed, with the factor shown.
- **Honesty:** computed from published specs; "lower bound, ideal hardware". All requests start together, unlike real serving.
- **Notice:** the sliver and the comb hold the same number of tokens. Then add requests and watch the ratio fall; raise the prompt to 131,072 and find how few requests still fit (11).
- **Mobile:** the axis keeps its scale; the sliver is at least 2 px wide and carries a label line.

### Figure 2. "One fetch, how many tokens?"
**Form:** two bars to scale on one linear axis. The upper bar is one read of the weights (5.27 ms) and never changes. The lower bar is arithmetic, built from one segment per token sharing the fetch, with the tokens drawn as chips beside it. It grows until it matches the upper bar at 295 tokens and then passes it. The longer bar is labelled as the limit.
- **Reader changes:** tokens sharing the pass (1 to 600), with marks at 1 ("one user writing"), 64 and 295; bits per weight (16, 8, 4), which shortens the upper bar and moves the crossover to 295, 148 and 74 (arithmetic still in bf16). A note states that an 8K prompt puts 8,192 tokens in one pass, far off the scale.
- Computed; excludes caches, and the caption says figure 3 adds them.
- **Notice:** nothing about the model changes, only how many tokens share the fetch. 4.4 reuses 148.

### Figure 3. "What one more user costs"
**Form:** trade-off curve, not time series. x = tokens/s per user, y = total tokens/s; one curve per context length (2K, 8K, 32K), dots at batch sizes, curve ends where 640 GB is full. Direct labels.
- **Reader changes:** KV heads 8 or 64; selects a dot to see its step time split and the ratio of written to read machine time (section 4 table).
- Computed. **Notice:** more users always raise the total, by less and less; a longer context moves the whole curve inwards. Set up 4.2.

### Figure 4. "Where the prefix stops matching"
**Form:** annotated tokens (`Tokens`). Two requests with the same system prompt; the reader moves one edited word earlier or later. Reused tokens in one tint, recomputed in another, with the bill at DeepSeek V4-Pro's listed prices.
- Text constructed (label illustrative); prices sourced and dated. **Notice:** an edit at the top (a timestamp, say) throws away the whole cache.

### Figure 5. "Draft, check, keep or replace"
**Form:** stepper plus live histogram. Four drafted tokens with drafter probability q and large-model probability p; step through accept, accept, reject, resample from the leftover; then "run 5,000 times".
- **Reader changes:** how closely the drafter matches (interpolate q between uniform and p), draft length 1 to 7.
- The caption states the rule in words: keep a token if the large model likes it at least as much as the drafter did, otherwise keep it sometimes, and replace rejected ones from what the drafter under-supplied.
- **Computed live:** acceptance = sum of min(p, q); expected tokens per large-model pass = (1 - a^(g+1)) / (1 - a), e.g. a = 0.85, g = 1 gives 1.85; the output histogram against p. Distributions invented, label illustrative.
- **Notice:** a bad drafter costs speed. The histogram still matches p.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `prefill` | Prefill | Processing all the tokens of a prompt together in one pass, before any answer token is produced. |
| `decode` | Decode | Producing the answer one token at a time, with one pass through the model for each. |
| `kv-cache` | KV cache | The stored keys and values of every past token, kept so that earlier tokens need not be recomputed when the next one is generated. |
| `memory-bound` | Memory-bound | Limited by how fast data can be read from memory, with arithmetic units waiting. The opposite is compute-bound. |
| `prefix-caching` | Prefix caching | Reusing the KV cache of an opening stretch of text for any later request that begins with exactly the same tokens. |
| `quantization-aware-training` | Quantization-aware training | Training with weights rounded to few bits in the forward pass, so that the model adapts to the rounding it will be served with. |
| `speculative-decoding` | Speculative decoding | Having a cheap model draft several tokens and the large model check them in one pass, with a rule for accepting and replacing that leaves the output distribution unchanged. |
| `multi-token-prediction` | Multi-token prediction | An extra training loss for predicting tokens further ahead than the next one, computed by a small added module that can also draft tokens at inference. |

## Terms and ideas assumed
- `attention-residual-stream`: query, key, value, head, causal mask, parallel training and serial generation.
- `distributed-training`: memory bandwidth as one of three hardware limits; `memory-bandwidth`; reduced precision; 590 operations per 2-byte number read.
- `scaling-laws`: FLOPs as a budget; inference cost entering model sizing.
- `tokens-and-sampling`: sampling from a distribution.

## Misconceptions
1. *"Output tokens cost more because generating takes more thought or arithmetic."* The arithmetic per token is about the same. The fetch is not shared.
2. *"The KV cache is an approximation that saves work."* It is exact (up to floating-point order). It trades memory for recomputation.
3. *"Speculative decoding gives slightly worse text."* With the acceptance rule it gives the same distribution. Looser acceptance rules exist and do not carry the guarantee.

## Check prompts
1. (Section 1) *Training scores every position of a text in one pass. Why can the model not write a 1,000-token answer in one pass?* Each answer token is an input to the next, and does not exist until it has been sampled.
2. (Before figure 1) *One token takes 0.018 ms of arithmetic on this server. Roughly how long does a step take with a single user?* About 5 ms, because all 141 GB of weights must be read first.
3. (Section 4) *Would 64 users with 32K-token contexts fit?* No: 64 x 10.7 GB = 687 GB of cache alone.

## Self-test questions
1. **Why does batching help generation far more than it helps reading a long prompt?** A long prompt already puts thousands of tokens through each fetch of the weights, so the chip is busy with arithmetic. A single user's decode step puts one token through, so sharing the fetch with others is nearly free at first.
2. **A server is memory-bound during decode. You replace its chips with ones that have twice the arithmetic and the same memory bandwidth. What changes?** Prefill can get up to twice as fast. Decode barely changes, because the arithmetic units were already waiting.
3. **Why does increasing the batch eventually stop raising total throughput even before arithmetic is the limit?** Weights are read once per step but each request's cache is read separately. Once caches dominate the bytes read, doubling the requests doubles the step time.
4. **Two prompts share 10,000 tokens, but one begins with a different date. How much cache can be reused?** Only the tokens before the date. Every later key and value depends on what came before it.
5. **Speculative decoding performs more total arithmetic than ordinary decoding. How can it be faster?** Decode is limited by fetches. Checking five tokens in one pass needs the same weight fetch as writing one, and the additional arithmetic uses units that were idle.
6. **A single user's written token costs about 280 times a read one here, yet output is priced at 3 times input. What closes most of the gap?** Serving many users at once shares the weight fetch, which takes the ratio to about 7 on this server. Smaller caches and drafting take it lower, and prices need not follow costs.
7. **Halving the bits per weight halves the weight-read time. Why might the benefit be small for a server with many long conversations?** Most bytes read per step are then cache, which the change does not shrink.

## Contested or unknown
- Operators do not publish real costs or batch sizes. Price ratios are not cost ratios.
- How much quality is lost at 4 bits depends on the model and test. DeepSeek and Kimi report adapting to it, not a full public comparison; say so.
- Reported drafting speed-ups depend on batch size and text and are not comparable across reports.

## Optional depth (two blocks)
1. **The acceptance rule, and why it gives back exactly p.** Keep a drafted token with probability min(1, p/q), where q is the drafter's probability and p the large model's. At the first rejection, sample from the leftover max(0, p - q), renormalised. The probability drafted and kept is min(p, q); the leftover mass max(0, p - q) is supplied by resampling; they sum to p. The original paper reports 2-3x on T5-XXL.
2. **Packing caches in memory.** Request lengths are unknown, so early servers reserved the maximum. PagedAttention measured only 20.4-38.2% of cache memory holding real token states, and got 2-4x throughput by allocating fixed-size pages. https://arxiv.org/abs/2309.06180

## Hand-off
Two terms remain in the step time. The cache grows with every token of context and cannot be shared between users: 1M tokens of this model's cache would be 328 GB for one conversation. The weights grow with the parameters used per token. The next lesson attacks the first; the two after it attack the second.

## Sources
| Title | Authors, year | URL | Supports |
|---|---|---|---|
| How to Scale Your Model, part 7: inference | Austin et al., 2025 | https://jax-ml.github.io/scaling-book/inference/ | Prefill/decode split, step-time formula, about 295 for H100 |
| The Llama 3 Herd of Models | Llama Team, 2024 | https://arxiv.org/abs/2407.21783 | Shape of the example model (Table 3) |
| NVIDIA H100 product page | NVIDIA, read 2026-12-28 | https://www.nvidia.com/en-us/data-center/h100/ | Memory, bandwidth, FLOP/s |
| Insights into DeepSeek-V3 | DeepSeek-AI, 2025 | https://arxiv.org/abs/2505.09343 | Published cache sizes per token; decode as memory-bound |
| Efficient Memory Management ... with PagedAttention | Kwon et al., 2023 | https://arxiv.org/abs/2309.06180 | Cache waste and throughput |
| Fast Inference from Transformers via Speculative Decoding | Leviathan, Kalman, Matias, 2022 | https://arxiv.org/abs/2211.17192 | Rule, exactness, 2-3x |
| DeepSeek-V3 Technical Report | DeepSeek-AI, 2024 | https://arxiv.org/abs/2412.19437 | Multi-token prediction, 85-90%, 1.8x |
| Nemotron 3 Ultra | NVIDIA, 2026 | https://arxiv.org/abs/2606.15007 | Accepted length by text type (Table 6) |
| DeepSeek-V4 | DeepSeek-AI, 2026 | https://arxiv.org/abs/2606.19348 | 4-bit training of weights, on-disk prefix cache |
| Kimi K3 | Kimi Team, 2026 | https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf | 4-bit training from SFT onward; drafter from the prediction layer |
| DeepSeek API pricing | DeepSeek, read 2026-12-28 | https://api-docs.deepseek.com/quick_start/pricing | Opening price ratio |

**Not verified:** 70.6B is the commonly quoted parameter count; the Llama paper's table says 70B. Real achieved step times for this server were not looked up. Prices change: re-read the page when writing.
