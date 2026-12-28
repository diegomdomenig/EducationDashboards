# 4.3 Mixture of experts: routing tokens to parameters (`mixture-of-experts`)

**Central question:** How can a model hold 1.6 trillion parameters and use 49 billion per token?

**Argument in one line:** split each layer's MLP into many small ones and let a learned router pick a few per token. Left alone, the choice feeds on itself and most of the parameters go unused, so the load has to be balanced; balancing costs something, and it also shapes what each part ends up doing, which is not a subject.

## After this lesson the reader can explain
1. The difference between total and active parameters, and where each enters cost.
2. How a token is routed, and which parameters receive a gradient from it.
3. Why routing collapses, and why this is a feedback loop, not bad luck.
4. Two ways to balance the load, and why one interferes with learning.
5. What individual experts have been found to respond to, and what is still disputed.

## Opening
Lesson 4.2 made looking back affordable. Whatever the context, each token still passes through every MLP weight, and lesson 2.2's count showed that most parameters of a dense model are there. DeepSeek-V4-Pro has 1.6T parameters. If each token used them all, every token would need about 3.2 TFLOP. It uses 49B, about 3%. Open on that number and the obvious worry: who decides which 3%, and what stops it from always being the same 3%?
Source: https://arxiv.org/abs/2606.19348

## Running example
**DeepSeek-V4-Pro's MLP layers** (section 4.2.1 of its report): 61 layers, width 7,168, 384 routed experts per layer with hidden size 3,072, 6 chosen per token, plus 1 shared expert.
- One expert: 3 x 7,168 x 3,072 = 66.1M parameters (three matrices, as in 2.2's gated MLP).
- All routed experts: 66.1M x 384 x 61 = 1.55T, almost the whole model.
- Used per token: 7 x 66.1M x 61 = 28.2B. The other roughly 21B of the 49B is attention and the rest.
- These are computed from published settings. The report gives only the totals.

## Sequence (about 2,150 words)

### 1. Most knowledge is irrelevant to most tokens (300 words)
- **Point:** parameters do two jobs, storing and computing, and a token needs only a little of what is stored.
- **Reasoning:** (a) From 2.2: MLP units detect a pattern and write something in response, and few are active on any token. (b) From 3.3: in a dense model size and cost per token are the same number, so knowing more means paying more for every token, including commas. (c) From 4.1: weights used per token set both arithmetic and the bytes read. (d) So separate the two counts: hold many parameters, use few.
- **Define:** total parameters, active parameters.
- **Is it as good as a dense model? (one or two sentences):** trained on the same text, it behaves like a dense model larger than its active count and smaller than its total. In one study a model with 0.85B active and 17.5B total parameters roughly matched a dense 6.1B on the same 1T tokens. https://arxiv.org/abs/2507.17702 How far this goes is 4.4's question.
- **Example:** 1.6T and 49B; Kimi K3 2.78T and 104B (3.7%).
- **Figure:** 2 sits here or in section 2, never directly after another chart.

### 2. The router (400 words). First hard idea.
- **Point:** a small linear layer scores the experts for each token and the best k run.
- **Reasoning:** (a) Replace one large MLP by E small ones (experts). (b) The router multiplies the token's vector by one learned vector per expert, giving E scores. (c) Take the top k, run those experts, add their outputs weighted by normalised scores, and add the result to the residual stream. (d) This happens separately for each token and each layer: in V4-Pro a token makes 61 choices of 6 from 384. (e) Learning: chosen experts get a gradient. The router learns through the weights on the chosen experts. An expert that is not chosen learns nothing from this token.
- **Equation:** $y = \sum_{i \in \text{top-}k(s)} g_i\, E_i(x)$, with $s = W_r x$. Read out in words.
- **Detail worth one sentence:** V4 fixes the choice in its first 3 mixture layers by a hash of the token ID, with no learned router. This shows that routing need not be clever to be usable.
- **Correct here:** the "mixture" is inside each layer. There are not several models voting.
- **Figure:** 1 (signature), with balancing off, first seconds.

### 3. Why a few experts take everything (350 words)
- **Point:** (e) above creates a feedback loop.
- **Reasoning:** (a) At the start, small random differences decide who is chosen. (b) The chosen improve, because only they are trained. (c) A better expert reduces the loss when it is chosen, so the router raises its score. (d) It is chosen more. (e) Unchosen experts stay near their random start and look worse and worse in comparison. The end is routing collapse.
- **Link to 5.3 without naming it:** the choice determines which data you learn from, a problem that returns when models learn from their own samples. One sentence with a link to `policy-gradients`.
- **What it costs:** paid-for parameters that do nothing, and, since experts live on different chips, some chips overloaded while others wait (next lesson).
- **Example:** the figure 1 simulation. Median over 12 seeds: about 3 of 8 experts end with under 2% of the tokens, and the busiest has 3 times its share.
- **Figure:** 1, left to run.

### 4. Balancing, and its price (450 words). Second hard idea.
- **Point:** pushing for equal loads through the loss changes what the model learns; adjusting the choice from outside does not add a gradient.
- **Reasoning:** (a) Auxiliary loss: add a term that is smallest when loads are equal (Switch Transformer used a coefficient of 0.01). (b) Its gradient competes with predicting the next token. Weak: loads stay uneven. Strong: tokens are sent to the wrong expert to fill quotas. (c) Alternative: give every expert a bias used only to decide who is in the top k. After each batch lower it if the expert was overloaded, raise it if underloaded. The output weights use the original scores, so no gradient passes through the bias.
- **Numbers:** 3B-parameter model: perplexity 7.97 with the auxiliary loss and 7.92 with the bias; worst overload 52% and 4%. 1B model: 9.56 and 9.50; 72% and 4%. https://arxiv.org/abs/2408.15664 (Table 2). The perplexity gain is small; say so.
- **Real use:** DeepSeek-V4 uses the bias (step 0.001) plus a very weak loss (0.0001) against imbalance inside a single sequence. Kimi K3, with 896 experts, found fixed bias steps hard to tune and computes from score quantiles the bias that gives each expert its target load.
- **What balance does not fix:** it is a constraint, not a wish of the data. If text really needs one expert more often than another, equal load forces some tokens elsewhere.
- **Figure:** 1 with the balancing control.

### 5. Many small experts, and one for everybody (300 words)
- **Point:** at the same cost, smaller experts give more combinations, and shared experts keep common work from being copied.
- **Reasoning:** (a) 16 experts, choose 2: 120 combinations. Cut each into four, choose 8 of 64: 4,426,165,368, with the same parameters and arithmetic. (b) Finer pieces fit a token's needs more closely. (c) Without a common part, every expert must relearn what all tokens need. Give that to an expert that always runs.
- **Evidence:** in DeepSeekMoE 2B, removing the shared expert and activating one more routed expert raised loss from 1.808 to 2.414. https://arxiv.org/abs/2401.06066 (section 4.5). This shows that *that* trained model depends on it. OLMoE's authors found a shared expert slightly worse when training from scratch, so the design choice is unsettled. https://arxiv.org/abs/2409.02060
- **Trend:** K2 to K3 went from 384 choose 8 to 896 choose 16.
- **Limit:** many tiny experts add routing and communication; next lesson.
- **Figure:** 3 (small).

### 6. What an expert is expert in (400 words)
- **Point:** nobody tells the router to sort by subject, and what it learns is mostly narrower and odder than subjects.
- **Return to figure 1:** in the balanced end state each expert holds a couple of unrelated patterns. Balance forced the sharing, and nothing asked for a theme.
- **A plausible account, marked as reasoning and not as a finding:** two pressures work against subjects. Balance: a batch or a document on one subject must still be spread over all experts. Interference (2.2): patterns that rarely occur together can share an expert at little cost, so unlike things are cheap to combine.
- **Evidence:**
  - One study labels experts automatically in several open models and describes most as doing narrow operations, for example completing chemical suffixes such as "-amine" and "-ase", or closing LaTeX brackets. It also finds some that come close to domain experts, mostly in middle to late layers (one handles legal and patent text). https://arxiv.org/abs/2604.02178
  - RouterInterp finds that one expert's best predictors fall into about 11 groups out of a possible 20 (gpt-oss-20b, layer 20), where one coherent subject would give 1 and random assignment about 16.6. The authors read this as many separate narrow domains with "some thematic coherence" left. Expert 2 in layer 12 responds to bruises and blisters, to code and citations, to brand-name endings, and to "diode" and "resistor". https://arxiv.org/abs/2610.11775
  - OLMoE reports experts strongly tuned to sources such as arXiv and GitHub, while Mixtral shows little of this. https://arxiv.org/abs/2409.02060
- **Status:** contested. The subject view fails as a general rule, and "experts have no themes" fails too. The studies use different models, layers and measurements (what an expert outputs, against what gets sent to it).
- **Figure:** 4. End with the hand-off.

## Figures (4)

### Figure 1. SIGNATURE. "The router at work"
**Form:** live training simulation, really computed.
- **View:** left, a stream of tokens as small discs, each marked with one of 16 kinds. Kinds are named after narrow patterns reported in the papers of section 6: "-amine", "-ase", closing LaTeX brace, patent wording, "both … alike", game-rule abbreviation, assignment operator, "-ly" ending, "bruis-", "blister", "diode", "rectifier", brand-name ending, legal citation, acronym ending, job title. The names are labels only; the inputs behind them are random vectors with no built-in relations. Colour marks the expert, never the kind; centre, the router; right, 8 expert columns. In each training step (batch of 64) tokens move to their expert and pile up; a dashed line marks the fair share (8). Column header: share of recent tokens. Column foot: the kinds it now holds, in words. Column fill: how well the expert predicts what it receives. An unused expert is drawn as an outline and labelled "unused".
- **Below:** two small traces over steps: prediction error, and the busiest expert's load relative to fair share.
- **Controls:** balancing (`Segmented`: Off, Through the loss, By bias); strength slider for the selected method; seed button "new random start"; `Player` with step, play, reset, and "run 1,500 steps".
- **What is computed:** each kind has a random input vector (dimension 8, noise 0.1) and a random target. Experts are linear maps; the router is linear with softmax; top-1 routing. Loss is squared error. Everything trains by SGD.
- **Checked reference settings:** 16 kinds, 8 experts, dimension 8, batch 64, 1,500 steps, initial weight scale 0.1. Expert step: `W[j][i][c] -= (0.1/64)*8*(2/8)*err[i]*p[j]*x[c]`. Router step: `R[q][c] -= (0.1*8/64)*g*x[c]`, with `g = (2/8)*(err.o)*p[j]*((q==j)-p[q])`, where the output is `p[j]*o`. Through the loss: add `lam*p[q]*(f[q]-sum(p*f))` to g, with f = load/fair share. By bias: choose argmax of p + b, then `b[q] += u*sign(fair - load[q])`.
- **Results to expect (median of 12 seeds; error, busiest expert's excess over fair share, unused experts of 8):**

| Balancing | Error | Excess | Unused |
|---|---|---|---|
| Off | 0.022 | 198% | 2.9 |
| Loss, 0.05 | 0.019 | 90% | 0.6 |
| Loss, 0.15 | 0.013 | 14% | 0 |
| Loss, 0.5 | 0.017 | 6% | 0 |
| Loss, 5 | 0.176 | 6% | 0 |
| Bias, 0.002 | 0.021 | 71% | 0.4 |
| Bias, 0.005 | 0.011 | 4% | 0 |
| Bias, 0.02 | 0.013 | 3% | 0 |
| Bias, 0.1 | 0.042 | 4% | 0 |

- **Honesty:** in this toy a well-tuned loss does about as well as the bias, and too large a bias step also hurts. Say so in the caption; the advantage in real models comes from the paper, not from this figure. Single seeds vary; keep the seed button.
- **Initial state:** balancing off, already run to step 1,500 on a fixed seed with collapse visible (in the reference run seed 1 left 4 of 8 experts unused; pick a seed again if the implementation draws numbers in another order), with a replay button.
- **Performance:** 1,500 steps of 64 small vectors are cheap; animate only every nth batch.
- **Notice:** collapse needs no bad data, only choosing and learning together. Then push the loss strength up and watch loads equalise while the error rises.
- **Caption names the balanced end state:** 16 kinds over 8 experts leaves about two per expert, and the pairs are arbitrary ("bruis-" with "diode"). Equal load forces sharing. Nothing in the training asks for a theme.

### Figure 2. "Held and used"
**Form:** log-log scatter (`Plot`), total against active parameters, diagonal = dense, faint lines at 10% and 3%.
- **Data:** Llama 3.1 70B and 405B (on the diagonal); DeepSeek-V3 671B/37B; GLM-5 744B/40B; Nemotron 3 Ultra 550B/55B; V4-Flash 284B/13B; V4-Pro 1.6T/49B; Kimi K2 1.04T/32.6B; Kimi K3 2.78T/104.2B. All from the reports.
- **Reader changes:** colour or label by year; hover for exact values and percentage.
- **Notice:** totals grew about 40-fold from 70B while the active counts stayed within 13B-104B, below several dense models. The active share runs from 10% to 3% and does not fall steadily.

### Figure 3. "Cutting experts up"
**Form:** small static strip of four bars with equal total area, cut into 16, 32, 64 and 128 experts with 2, 4, 8 and 16 lit. The number of combinations is printed beside each: 120; 35,960; 4.43 x 10^9; about 9.3 x 10^19 (computed). Parameters and arithmetic are the same in all four.
- **Notice:** the count explodes while cost is constant. The caption warns that combinations are possibilities, not skills.

### Figure 4. "One expert's tokens"
**Form:** annotated real text (`Tokens`), as a prediction game. The reader sees short snippets, all routed to one expert, revealed one group at a time, and names the subject after each: "Her face was bruised and there..."; "Q3, and diode D1."; "Inverted microscope; Leica Microsystems GmbH"; a line of code. After the fourth, show the published explanation.
- **Source:** RouterInterp, Table 9, expert 2, layer 12 of gpt-oss-20b. Use only the snippets printed there. Contrast panel: OLMoE layer 15 expert 17, which closes LaTeX brackets (The Expert Strikes Back, Table 1).
- **Notice:** the guess "medicine" fails at the second group. One expert, several unrelated jobs; another has one narrow job.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `mixture-of-experts` | Mixture of experts (MoE) | A layer that replaces one large MLP with many smaller ones and runs only a few of them for each token. |
| `expert` | Expert | One of the small MLPs in a mixture-of-experts layer. The name does not mean that it covers a subject. |
| `router` | Router | The small learned layer that scores the experts for a token and selects which ones run. |
| `active-parameters` | Active parameters | The parameters used to process one token, as opposed to all those the model holds. |
| `routing-collapse` | Routing collapse | A failure in which the router sends most tokens to a few experts, which improve while the rest stay untrained. |
| `load-balancing` | Load balancing | Any method that keeps the number of tokens sent to each expert roughly equal. |
| `shared-expert` | Shared expert | An expert that runs for every token, so that common work need not be learned separately by many others. |

## Terms and ideas assumed
- `features-superposition`: MLP as detect-then-write; parameter count by component; superposition and interference; sparse autoencoder features (used by RouterInterp; one clause).
- `scaling-laws`: cost per token proportional to parameters in a dense model.
- `inference-cost`: arithmetic and bytes read per token.
- `next-token-prediction`: `perplexity`.

## Misconceptions
1. *"Experts are subject specialists: a medicine expert, a code expert."* See section 6.
2. *"It is several models whose answers are combined."* Routing happens per token and per layer inside one model.
3. *"3% active means that 97% is wasted."* The 97% differs from token to token. With balanced routing every expert is trained and used across a corpus.

## Check prompts
1. (Before section 3) *Eight identical experts start with tiny random differences, and only the chosen one learns from each token. What happens after many steps, with no other rule?* A few take most of the tokens. Being chosen makes an expert better, and being better gets it chosen.
2. (Section 4) *The bias decides which experts run, but is left out of the weights on their outputs. Why?* So that the router still learns only from how useful the experts were. The bias shifts traffic without telling the model that the expert was good.

## Self-test questions
1. **V4-Pro has 1.6T parameters and 49B active. Which number would you use for arithmetic per token, and which for the memory needed to serve it?** 49B for arithmetic, 1.6T for memory, because any expert may be needed for the next token.
2. **Why does an expert that is rarely chosen tend to become even rarer?** It gets a gradient only when chosen. It falls behind experts that are trained constantly, and the router learns to prefer them.
3. **A team doubles its balancing-loss coefficient and loads become even, but the model gets worse. Why?** The added gradient competes with next-token prediction and pushes tokens to experts that suit them less.
4. **Splitting each expert into four and choosing four times as many leaves cost unchanged. What improves?** The number of possible combinations grows enormously, so the parts used can match a token's needs more closely.
5. **How could load balancing itself make experts less like subject specialists?** A batch dominated by one subject must still be spread across all experts, so tokens on one subject cannot all go to the same place.
6. **You find that an expert fires strongly on "diode" and on "bruise". Is the router broken?** Not necessarily. Patterns that rarely appear together can share an expert with little interference, as features share directions.

## Contested or unknown
- What experts specialize in (section 6). Different models and measurements give different pictures, and none of the studies examines models at the scale of V4-Pro or K3.
- Whether shared experts help when a model is trained from scratch.
- Why hash routing in early layers works well enough for V4 to use it. The report does not explain.
- Best balancing method at hundreds of experts: K3's and V4's choices were not compared with each other.

## Optional depth (two blocks)
1. **How a bias can be computed directly.** K3's method: for each expert, find the shift in scores at which exactly its target number of tokens would select it (a quantile over the batch), and apply it to the next batch.
2. **Why not let experts choose tokens?** Fixed quotas balance perfectly, but whether an early token is chosen then depends on later ones, which leaks the future into a next-token predictor. https://arxiv.org/abs/2408.15664 (section 5.2)

## Hand-off
Arithmetic per token fell to that of a 49B model. The 1.6 trillion parameters still have to sit in memory, spread over many chips, with tokens travelling between them at every layer, and the choice of route has to stay stable for months of training. What does sparsity cost?

## Sources
| Title | Authors, year | URL | Supports |
|---|---|---|---|
| DeepSeek-V4 | DeepSeek-AI, 2026 | https://arxiv.org/abs/2606.19348 | Running example, hash routing, balancing settings |
| Kimi K3 | Kimi Team, 2026 | https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf | K2 and K3 configurations (Table 1), quantile balancing |
| Switch Transformers | Fedus, Zoph, Shazeer, 2021 | https://arxiv.org/abs/2101.03961 | Balancing loss, coefficient 0.01 |
| DeepSeekMoE | Dai et al., 2024 | https://arxiv.org/abs/2401.06066 | Small experts, shared expert, 1.808 to 2.414 |
| Auxiliary-Loss-Free Load Balancing | Wang et al., 2024 | https://arxiv.org/abs/2408.15664 | Bias method, Table 2 |
| Towards Greater Leverage | Tian et al., 2025 | https://arxiv.org/abs/2507.17702 | 0.85B active roughly matching a dense 6.1B |
| OLMoE | Muennighoff et al., 2024 | https://arxiv.org/abs/2409.02060 | Domain specialization, shared-expert ablation |
| The Expert Strikes Back | Herbst, Wermter, Lee, 2026 | https://arxiv.org/abs/2604.02178 | Narrow operations |
| RouterInterp | Lasy, Cai, Ayonrinde, 2026 | https://arxiv.org/abs/2610.11775 | Unions of unrelated features, Table 9 |
| DeepSeek-V3; GLM-5; Nemotron 3 Ultra; Llama 3 | 2024-2026 | https://arxiv.org/abs/2412.19437 ; https://arxiv.org/abs/2602.15763 ; https://arxiv.org/abs/2606.15007 ; https://arxiv.org/abs/2407.21783 | Points in figure 2 |

**Not verified:** V4's split between experts and the rest is my calculation, not a published table; it covers 61 layers and leaves out the separate multi-token prediction module, which also contains experts. OLMoE's domain percentages were read from its text and not from its plot.
