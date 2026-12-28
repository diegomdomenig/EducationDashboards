# 4.2 Attention for a million tokens (`long-context-attention`)

**Central question:** What do you give up to read a million tokens?

**Argument in one line:** exact access to every past token costs storage and comparisons in proportion to the context, so every cheaper design gives up one of three things: detail per token, the number of tokens looked at, or the ability to look back at all. Real models mix them so that each covers another's loss, and what a model accepts is not what it can use.

Show a "last checked 2026-12-28" date on the page (curriculum rule 5).

## After this lesson the reader can explain
1. The three ways to make attention cheaper, and what each loses.
2. Why a fixed-size memory keeps recent items and loses old ones, and why most models that use it keep some ordinary attention.
3. Which parts of DeepSeek-V4's design reduce storage and which reduce comparisons.
4. How rotating queries and keys lets attention see distance, and why positions past the trained range are a problem.
5. Why "supports 1M tokens" says little about what the model can do at 1M tokens.

## Opening
Continue 4.1's machine. The model there stores 328 KB per token. One conversation of a million tokens needs 328 GB of cache, more than twice the weights (141 GB), and every new token must read all of it: 12 ms per token for that alone on eight H100s. Reading the prompt is worse: 91% of the arithmetic would go to comparing tokens with each other. Lesson 3.7 mentioned a long-document stage at the end of pretraining. That stage teaches a model to use long context. This lesson is about making it affordable.
(Computed from 4.1: 327,680 bytes x 10^6; 328 GB / 26.8 TB/s = 12.2 ms.)

## Sequence (about 2,250 words)

### 1. Two bills that grow with the context (250 words)
- **Point:** storage and comparisons are separate costs, and a design can cut one without the other.
- **Reasoning:** (a) Storage: bytes per past token x tokens. (b) Comparisons: tokens looked at per new token. (c) Both are proportional to context in ordinary attention. (d) That gives the possible savings: fewer bytes per token, fewer tokens looked at, or a summary whose size does not grow. Everything below is one of these or a mixture.
- **Figure:** 1 (signature), showing ordinary attention only. It returns with more designs in sections 3 and 5.

### 2. Trade one: store less about each token (250 words)
- **Point:** give up the independence of the heads' memories.
- **Reasoning:** (a) Every head normally has its own keys and values. (b) Let groups of query heads share one key/value head: 4.1's model has 64 query heads and 8 key/value heads, so its cache is 8 times smaller than it would be. (c) All tokens remain reachable; what is lost is how many different things can be remembered about each.
- **Evidence (the one example):** T5-XXL converted from full heads to 8 shared: 1.51 to 0.28 seconds per sample, average score 47.2 to 47.1. One shared head: 0.24 s and 46.6. https://arxiv.org/abs/2305.13245 (Table 1)
- **Limit:** a constant factor. The bill still grows with context. DeepSeek-V3's stronger compression appears by name in figure 3 only.

### 3. Trade two: look at fewer tokens (450 words). First hard idea.
- **Point:** give up reading everything; then the question is who chooses.
- **Reasoning:** (a) A fixed window keeps the last w tokens. Cheap in both bills, but older text is gone from that layer. (b) Learned selection: a small, cheap scorer rates every past token, and full attention runs only on the best k. (c) Distant text stays reachable, provided that the scorer picks it. (d) The scorer still visits every token, so comparisons become much cheaper without becoming constant, and **the cache does not shrink**, because anything might be chosen next.
- **Example:** DeepSeek-V3.2 reads 2,048 selected tokens per new token. At 1M, that is 0.2% of the past. https://arxiv.org/abs/2512.02556
- **Evidence that the chooser matters:** GLM-5's team took a 9B model with full attention (75.3 at 128K on RULER, a set of synthetic retrieval and tracking tasks at fixed lengths). Switching alternate layers to a 4,096-token window with no retraining gave 6.5; after retraining, 44.9; choosing by search which layers to convert, 69.6. https://arxiv.org/abs/2602.15763 (Tables 4-5)
- **Evidence that the scorer must be learned with the model:** the same team added learned selection to another model, GLM-4.7-Flash. Training only the scorer took RULER at 128K from 79.2 to 71.4. Training scorer and model together brought it back to 78.9 (Table 6).
- **Caution:** GLM-5 calls learned selection "lossless by construction". It discards nothing from storage, but an item that the scorer misses is not read; the 71.4 shows what that can cost.
- **Figure:** 1 again, with the window, shared heads and learned selection added.

### 4. Trade three: keep a summary (450 words). Second hard idea.
- **Point:** give up exact recall of the past in exchange for a memory that never grows.
- **Reasoning:** (a) Drop the softmax and the order of multiplication can change: accumulate one matrix S by adding key x value for each token, then answer a query by multiplying it with S. (b) The size of S is fixed; cost per token is constant. (c) Everything shares the same few dimensions, so items interfere, as features did in 2.2. (d) Better write rules first remove what is stored under a similar key and let old content fade. That protects recent items and gives up old ones. (e) State-space layers such as Mamba reach the same kind of fixed-size recurrent state by another route; one sentence.
- **Equation, because it is the idea:** $S_t = S_{t-1} + k_t v_t^\top,\quad o_t = S_t^\top q_t$. Read it out in words.
- **What it buys, with equal bytes:** a 32 x 32 matrix takes the space of 16 stored pairs. A window of 16 recalls exactly the last 16. The matrix, after 128 random pairs, still identifies about 58 of them, but unreliably and with no say in which. More is remembered, and none of it is certain.
- **Figure:** 2, computed in the browser.
- **Practical cost worth one sentence:** a summary cannot be cut at an arbitrary point, so reusing a shared prefix (4.1) needs saved snapshots. K3 stores them at sparse boundaries. https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf (section 5.4.1)

### 5. Real models combine the losses (450 words)
- **Point:** the mix is designed so that what one layer cannot reach another can.
- **Kimi K3:** three summary layers, then one that attends to everything, repeated: 69 and 24 layers. In the earlier Kimi Linear study (48B, 1.4T tokens) the 3:1 mix averaged 54.5 on eight long-context tests against 52.2 for full attention, and at 1M tokens took 1.84 ms per output token against 11.48 ms. https://arxiv.org/abs/2510.26692
- **DeepSeek-V4-Pro:** two kinds of layer alternate. One merges every 4 tokens into one stored entry and reads the best 1,024 entries. The other merges every 128 tokens into one and reads all of them. Both also see the last 128 tokens uncompressed. At 1M tokens: 250,000 stored entries with 1,024 read, and about 7,800 stored and read.
- **Result:** 27% of the per-token FLOPs and 10% of the cache of V3.2 at 1M, as estimated by DeepSeek. https://arxiv.org/abs/2606.19348 (Figure 1; sections 2.3, 4.2.1)
- **Point to draw out:** V3.2 cut comparisons; V4's merging is what cut storage. One stored entry holds about as many numbers in both models (640 against 704), so nearly all of the saving comes from having fewer entries. Merging is a real loss: the 4 or 128 tokens can no longer be read apart.
- **Contested block (`<Note kind="contested">`):** see below.
- **Figures:** 1 with the two mixtures added, then 3.

### 6. What a model accepts and what it can use (400 words)
- **Point:** context length is an input limit. Two things separate it from usable length: positions the model was not trained on, and tasks harder than finding a matching phrase.
- **Position, compact block (200 words, no derivation, no rotation matrix):** (a) Matching by content alone ignores order, so each query and key is rotated by an angle proportional to its position. The angle between a query at position m and a key at position n then depends only on m - n. (b) Different pairs of coordinates turn at different speeds: fast ones resolve neighbours, slow ones resolve long distances. (c) With base 10,000 and 128 dimensions the slowest pair takes about 54,400 positions per turn: 54 degrees at 8K, 217 degrees at 32K. A model trained to 8K has never seen the larger angles. (d) Remedies: squeeze positions into the trained range, which blurs neighbours, or start with slower rotations (Llama 3 uses base 500,000, a slowest turn of about 2.56M positions), then train briefly on long text, as in 3.7. Position interpolation took LLaMA from 2,048 to 32,768 with up to 1,000 fine-tuning steps. https://arxiv.org/abs/2306.15595 (e) Kimi K3 uses no explicit position signal; order comes from its summary layers, which process tokens in sequence.
- **Figure:** 4.
- **Evidence on use (200 words):** (a) RULER, 2024: Llama 3.1 70B claimed 128K, scored 96.5 at 4K and 66.6 at 128K, and fell under the authors' pass mark beyond 64K. (b) Nemotron 3 Ultra's base model, trained at 1M: 95.3 at 64K, 76.8 at 1M. (c) NoLiMa, 2025: when the question shares no words with the passage, GPT-4o fell from 99.3% in short contexts to 69.7% at 32K.
- **Older result, dated:** in 2023, models used facts in the middle of a prompt worse than at the ends ("Lost in the Middle"). State the year; do not present it as true of current models.
- **Figure:** 5. Then the hand-off.

## Figures (5)

### Figure 1. SIGNATURE. "What one new token can see"
**Form:** spatial/pattern view with linked meters. One component with a `preset` prop, shown three times as the lesson adds designs; it counts as one figure.
- **Section 1:** Everything only, at 8K. The reader raises the context to 1M and watches both meters climb. **Section 3:** adds Shared heads, Window, Learned selection. **Section 5:** adds Summary and the two mixtures.
- **Main view:** 256 past tokens as a 32 x 8 grid of cells (oldest top left; 16 x 16 on mobile), with the new token at the end. Each cell is drawn by status: read exactly (solid accent), stored but not read this step (outline), merged into a block (cells joined into one bar), only in the summary (faint fill that fades with age), gone (empty). Provide a text legend and a pattern for merged cells, so status does not depend on colour.
- **Design picker (`Segmented`, wraps), limited by the preset:** Everything; Shared heads; Window; Learned selection; Summary; "Alternate: summary + everything" (K3-like); "Alternate: light merge with selection + heavy merge" (V4-like). For the two mixtures, a layer toggle shows each layer type separately and a third state overlays "reachable somewhere".
- **Second control:** the reader drags one "needle" cell to any position. The figure reports whether that token is readable exactly, readable as part of a merged block, or only blended into the summary. For learned selection the scorer is computed: 255 random keys and the needle (64 dimensions, unit length), a query equal to the needle plus a random unit vector times 0.6, all projected to a few dimensions and ranked by dot product. The reader sets the scorer's width (2 to 64) and sees the needle's rank among the 256 and whether it is inside the best 16. Checked in Node, 100 seeds: median rank 49 at width 2, 14 at 4, 4 at 8, 1 at 16; inside the best 16 in 25, 55, 83 and 98 of 100. A narrow scorer misses because it cannot tell keys apart.
- **Third control:** real context length, 8K to 1M, for the meters only.
- **Meters (computed):** entries stored per layer and entries read per new token, both on log axes:

| Design | Stored entries at N | Read per new token |
|---|---|---|
| Everything | N | N |
| Shared heads (8 to 1) | N, each 1/8 the size | N |
| Window 4,096 | min(N, 4,096) | the same |
| Learned selection | N | 2,048, plus a cheap score for all N |
| Summary | one fixed matrix | one fixed matrix |
| V4 layer A | N/4 + 128 | 1,024 + 128, plus a cheap score for N/4 |
| V4 layer B | N/128 + 128 | the same |

- **Status:** entry counts computed from sourced settings; the grid is schematic (window, merge sizes and k scaled down so that they are visible) and labelled illustrative; the scorer runs live on random vectors ("Simulated in your browser").
- **Initial state:** Everything, N = 8K, needle one third of the way in. Later presets open on their first new design at 1M.
- **Notice:** each cheap design has a different kind of blind spot; mixtures place them so that they do not coincide.
- **Build notes:** SVG or CSS grid; animate only the change of status between designs (`motion/react`, 250 ms). Selected cells for learned selection are the scorer's actual best 16.

### Figure 2. "Forgetting, computed"
**Form:** live experiment with a strip of stored items, oldest to newest, coloured and marked by whether recall succeeded, and recall by age printed above it (oldest quarter, last 8).
- **What runs:** N random unit keys and values of dimension d; write them in order into one d x d matrix; query each key and pick the nearest of the N values. Compare "add only" with "overwrite similar" (delta rule: $S \leftarrow S + k(v - S^\top k)^\top$). Beside them: a list of all items (always right) and a window with the same number of bytes as the matrix, which is d/2 pairs (16 at d = 32).
- **Reader changes:** N from 8 to 512, d from 16, 32, 64, write rule.
- **Expected values (checked in Node, d = 32, mean of 30 runs):**

| N | Add only: recall | Items recovered | Overwrite: recall | Last 8 | Oldest quarter | Window |
|---|---|---|---|---|---|---|
| 16 | 1.00 | 16 | 0.97 | 1.00 | 0.92 | 16 |
| 32 | 0.99 | 32 | 0.81 | 1.00 | 0.53 | 16 |
| 64 | 0.82 | 53 | 0.46 | 1.00 | 0.07 | 16 |
| 128 | 0.45 | 58 | 0.22 | 0.98 | 0.01 | 16 |
| 256 | 0.16 | 41 | 0.10 | 0.99 | 0.00 | 16 |

- **Caption must state the help given:** recall is scored by choosing among the N true values, a list that the matrix does not hold. The scores therefore flatter the summary.
- Label: "Computed in your browser with random items; trained layers are better at choosing what to keep."
- **Notice:** add-only degrades for every age at once; overwriting sacrifices the old to protect the new. Training can improve the choice of what to keep. It cannot remove the limit on how much fits.

### Figure 3. "Cache for one conversation"
**Form:** area to scale, linear. One row per real model; outlines of 80 GB chips fill as the context grows. All rows use one byte per stored number, so that they compare designs and not number formats (4.1's 328 KB per token was at two bytes).
- **Computed at 2^20 tokens:** Llama 3.1 405B 271 GB (3.4 chips); Llama 3.1 70B 172 GB; DeepSeek-V3 37 GB; V3.2 45 GB (V3 plus selection keys, assumed 128 numbers per layer); V4-Pro about 5.1 GB. V3's 16-bit figure of 70.3 KB per token is published (https://arxiv.org/abs/2505.09343, Table 1). V4's value is computed from its settings and agrees with the plot in its report.
- **Reader changes:** context (4K to 1M) and number of conversations held at once (1 to 64).
- **Second view, "Where the saving comes from":** numbers stored per past token per layer. V3.2: 704. V4's light layers: 640 for every 4 tokens, 160 each. Its heavy layers: 512 for every 128 tokens, 4 each. Averaged over the two kinds, about 81, or 8.7 times fewer.
- **Caption:** DeepSeek reports 9.5 times, using its own mix of number formats.
- **Notice:** sharing heads and compressing each token shorten a row by a constant factor; merging tokens makes the row almost disappear.

### Figure 4. "The angle knows the distance"
**Form:** dials. Three dials (fast, middle, slow pair), each with a query and a key hand.
- **Reader changes:** position of both tokens together (angle between hands stays constant), then the gap, then a "context" slider past the trained range, where the unvisited arc of the slow dial is shaded. Toggle "squeeze positions" to see the slow dial return to the trained arc and the fast dial's neighbouring angles shrink. Base 10,000 or 500,000.
- Fully computed. **Notice:** moving both changes nothing; stretching breaks the slow dial, squeezing blunts the fast one.

### Figure 5. "Claimed length, measured use"
**Form:** published data as small multiples or a dot plot; score against length on a log axis.
- RULER (glossed in section 3), 2024 (Table 3): Llama 3.1 70B: 96.5, 95.8, 95.4, 94.8, 88.4, 66.6 at 4K to 128K; Mixtral 8x22B: 95.6, 94.9, 93.4, 90.9, 84.7, 31.7. Nemotron 3 Ultra base (its Table 2): 95.30 at 64K, 92.49 at 128K, 86.22 at 256K, 84.54 at 512K, 76.83 at 1M.
- Horizontal line at 85.6, the RULER authors' pass mark. Separate panels for 2024 and 2026, since prompts and settings may differ; do not connect them.
- **Notice:** the curve usually falls before the advertised length.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `rotary-position` | Rotary position encoding | Turning each query and key by an angle proportional to its position, so that how well they match depends on the distance between them. |
| `grouped-query-attention` | Grouped-query attention | Attention in which several query heads share one set of keys and values, so that less is stored per token. |
| `sliding-window-attention` | Sliding-window attention | Attention restricted to a fixed number of the most recent tokens. |
| `sparse-attention` | Sparse attention | Attention in which each token reads only a selected subset of past tokens, chosen by a fixed pattern or by a learned scorer. |
| `linear-attention` | Linear attention | Attention without the softmax, which lets the past be folded into a matrix of fixed size instead of a growing list. |
| `hybrid-attention` | Hybrid attention | A model whose layers use different attention designs, usually many cheap ones and a few with wider access. |
| `effective-context` | Effective context length | The longest input at which a model still performs a given task well, often shorter than the input it accepts. |

## Terms and ideas assumed
- `inference-cost`: `kv-cache`, `prefill`, `decode`, `memory-bound`, `prefix-caching`, and the example server.
- `attention-residual-stream`: query, key, value, head, softmax over past tokens.
- `features-superposition`: interference between directions that share dimensions.
- `mid-training`: a long-document stage late in pretraining.

## Misconceptions
1. *"Sparse attention shrinks the cache."* Learned selection cuts what is read. The store stays the same unless entries are merged or dropped.
2. *"A 1M-token context means the model can use a million tokens."* It means that the input is accepted.
3. *"Linear attention is ordinary attention made faster."* It is a different memory, with fixed capacity.

## Check prompts
1. (Section 3) *A model reads only 2,048 selected tokens per step. Does its cache at 1M tokens shrink?* No. Any token might be selected next, so all must be kept.
2. (Before figure 2) *A 32 x 32 matrix stores key-value pairs by adding. Roughly how many random pairs before recall becomes unreliable?* A small multiple of 32: about 0.99 at 32 pairs, 0.82 at 64 and under half at 128.

## Self-test questions
1. **Why does the angle between a rotated query and a rotated key not depend on where in the text the pair sits?** Both are turned by angles proportional to their positions, so shifting both adds the same angle to each and the difference remains.
2. **A model was trained on 8K tokens. Why might it fail at 32K even with unlimited memory?** Its slowest-turning coordinates reach angles it never saw in training, so matches at those distances are untrained inputs. It also never practised using distant text.
3. **Two designs have the same cost per token at 1M: a 2,048-token window and a learned selection of 2,048 tokens. What does each still have to store, and what can each miss?** The window stores 2,048 tokens and misses everything older. Selection stores all of them and misses whatever its scorer ranks too low.
4. **Why do models built on summary layers usually keep some layers with ordinary attention?** A fixed-size state mixes old items together, so exact retrieval of a particular distant token fails. A few layers with direct access restore it.
5. **DeepSeek-V4 merges 4 tokens per entry in one kind of layer and 128 in the other. Why does the second not need to select what it reads?** At 1M tokens it has only about 7,800 entries, few enough to read in full.
6. **A vendor reports perfect needle-in-a-haystack results at 1M tokens. What would you ask next?** Whether the question shares words with the needle, and how the model does when it must combine several distant facts. Literal matching is the easiest case.
7. **Which costs less with learned selection: answering a long prompt's first token, or holding ten thousand idle conversations?** The first. Selection reduces comparisons, while idle conversations cost storage, which it leaves alone.

## Contested or unknown
- **Is hybrid attention free of loss?** Kimi reports a 3:1 mix that beats full attention when both are trained from scratch. GLM-5 found an accuracy gap for every windowed or linear variant it tried, but it converted a finished model, with half of the layers left as full attention. The setups differ, so neither settles the other.
- **No settled design.** Raschka (10 Nov 2026) counts the second half of 2026 as split evenly between models with some full attention and models with none. https://sebastianraschka.com/blog/2026/full-to-hybrid-attention.html
- DeepSeek itself calls V4's architecture "relatively complex" and plans to reduce it to its essentials.
- V4's 27% and 10% are the developer's estimates, include lower-precision storage, and compare models of different sizes.
- Closed labs that offer 1M tokens do not say how.

## Optional depth (one block)
1. **Why the order of multiplication matters.** With softmax, every query needs all the keys at once. Without it, (qK^T)V = q(K^T V), and K^T V has a fixed size.

## Hand-off
Reading a million tokens is now affordable. Attention was one of the two terms. The other is unchanged: every token, however short the context, still passes through every MLP weight, and most of the parameters are there. The next lesson asks whether each token needs all of them.

## Sources
| Title | Authors, year | URL | Supports |
|---|---|---|---|
| RoFormer | Su et al., 2021 | https://arxiv.org/abs/2104.09864 | Position as rotation |
| Extending Context Window ... via Position Interpolation | Chen et al., 2023 | https://arxiv.org/abs/2306.15595 | Stretching the range |
| The Llama 3 Herd of Models | Llama Team, 2024 | https://arxiv.org/abs/2407.21783 | Base 500,000; shared heads |
| GQA | Ainslie et al., 2023 | https://arxiv.org/abs/2305.13245 | Speed and quality of sharing |
| DeepSeek-V2 | DeepSeek-AI, 2024 | https://arxiv.org/abs/2405.04434 | Compressed keys and values (figure 3 only) |
| Insights into DeepSeek-V3 | DeepSeek-AI, 2025 | https://arxiv.org/abs/2505.09343 | Published cache sizes |
| DeepSeek-V3.2 | DeepSeek-AI, 2025 | https://arxiv.org/abs/2512.02556 | 2,048 selected tokens |
| Native Sparse Attention | Yuan et al., 2025 | https://arxiv.org/abs/2502.11089 | Background: selection trained from the start |
| Kimi Linear | Kimi Team, 2025 | https://arxiv.org/abs/2510.26692 | 3:1 ratio, scores, 1.84 against 11.48 ms |
| Kimi K3 | Kimi Team, 2026 | https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf | 69 + 24 layers, no explicit positions, snapshots |
| DeepSeek-V4 | DeepSeek-AI, 2026 | https://arxiv.org/abs/2606.19348 | Merge ratios, selection, 27% and 10% |
| GLM-5 | GLM-5 Team, 2026 | https://arxiv.org/abs/2602.15763 | Comparison of variants, Tables 3-6 |
| Nemotron 3 Ultra | NVIDIA, 2026 | https://arxiv.org/abs/2606.15007 | RULER to 1M |
| RULER | Hsieh et al., 2024 | https://arxiv.org/abs/2404.06654 | Claimed against effective length |
| NoLiMa | Modarressi et al., 2025 | https://arxiv.org/abs/2502.05167 | Retrieval without shared words |
| Lost in the Middle | Liu et al., 2023 | https://arxiv.org/abs/2307.03172 | Position effect in 2023 models |
| From Full to Hybrid Attention | Raschka, 2026 | https://sebastianraschka.com/blog/2026/full-to-hybrid-attention.html | State of the field, Nov 2026 |

**Not verified:** V4-Pro's cache at 1M is not printed as a number. The 5.1 GB assumes 30 light and 31 heavy layers (the report says the first two are heavy and the rest alternate), entries of 512 numbers that serve as both key and value, and 128-number selection keys in the light layers. V3.2's report does not give the width of its selection keys. K3's summary-state size and compressed key/value width are not in the parts of the report read, so K3 is left off figure 3. The V4 report gives no accuracy-by-length table that was found. The figure 1 row for shared heads assumes 4.1's 8-to-1 ratio.
