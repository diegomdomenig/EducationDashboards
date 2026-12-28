# How large language models work and are made: curriculum

41 lessons in 8 sections. Last checked against sources: 2026-12-28.

## Narrative thread

**A language model is built by choosing a training signal, optimizing it hard, and then discovering what the signal failed to specify.** Each stage exists because of what the previous signal left out.

| Stage | Signal | What it leaves unspecified | Lessons |
|---|---|---|---|
| Pretraining | The next token of existing text | Which of the many voices in the corpus to use | Sections 1-3 |
| Supervised fine-tuning | Demonstrations | What this model knows; which of two answers is better | 5.1-5.2 |
| RLHF | Comparisons, through a learned reward | Whatever the reward model gets wrong, which the optimizer finds | 5.3-5.8 |
| RLVR | A program that checks the answer | Everything the checker does not test; tasks with no checker | 6.3-6.6 |
| Agentic RL | The end state of an environment | Which of hundreds of steps mattered; whether the check was gamed | 7.1-7.5 |
| RL with rubrics | A judge that applies written criteria | Whatever the judge credits wrongly, above all where it shares the policy's blind spots | 7.4 |
| Distillation | A teacher's opinion of every token | Whatever the teachers got wrong | 7.6 |
| Evaluation | A benchmark score | Everything the benchmark does not measure | 8.1-8.4 |

The reader sees the first two columns in 1.1 and the third only in 8.4, after meeting each gap.

A second thread is **compute**: where a finite budget is spent (parameters, tokens, experts, samples, thinking, rollouts) and what it buys. It explains Section 4 and why Section 4 precedes post-training: RL and long reasoning are mostly generation workloads. Its largest question, how to divide a budget between pretraining and RL, is raised in 3.3 and answered as far as the evidence allows in 6.5.

**Section 2 serves both threads.** It supplies three limits used later: a fixed number of serial steps per token (6.1), attention over every past token (4.1, 4.2) and features that share directions (6.6, 8.3).

Four questions return on purpose. When a lesson meets one, it links to the earlier meeting.

- **Teach or elicit?** Did this stage add an ability or raise the probability of one already present? (2.3, 5.1, 6.2, 6.5, 7.6)
- **Proxy versus goal.** Each lesson that meets it makes one claim no other lesson makes, and refers back in one sentence instead of explaining the idea again:
  - 3.5: a filter encodes a definition of quality.
  - 5.5: selecting hard on a noisy score selects its noise.
  - 5.8: a judge that is a model shares biases with the model it trains.
  - 6.4: a checker that rejects correct answers starves learning.
  - 7.2: verifier error rates are a design quantity.
  - 7.3: a capable agent searches for gaps and may hide the search.
  - 7.4: a judge fails differently when the work exceeds what it can assess.
  - 8.1: a benchmark is selected on by a whole community.
- **How much information does the signal carry?** Every token, one label, one bit at the end, a full distribution per token. (1.1, 5.3, 5.7, 7.5, 7.6)
- **Serial versus parallel compute.** (2.1, 4.1, 6.1, 6.2)

### Running example

One small piece of mathematics recurs, so that each training stage shows up as a change in behaviour. Its form changes with the kind of signal being taught.

- **Bare question:** "How many positive divisors does 360 have?" 360 = 2^3 · 3^2 · 5, so (3+1)(2+1)(1+1) = 24. Used in 1.1, 1.2, 2.3, 3.4, 3.8 and 5.1.
- **No answer key (5.3-5.8):** "Explain to a student why 360 has 24 divisors." Every candidate is correct. They differ in clarity, length and tone, so only a preference can rank them. This is why Section 5 needs learned judges, and why the return to checkable questions in 6.3 is a change.
- **Harder and checkable (Section 6):** divisors of 7,560 = 2^3 · 3^3 · 5 · 7, which are 4 · 4 · 2 · 2 = 64, for written steps (6.1). For sampling, RLVR and effort (6.2-6.4): "What is the smallest positive integer with exactly 28 divisors?" The answer is 960 = 2^6 · 3 · 5. The figures need a middling success rate, so sample a small named open model or label the rate illustrative.
- **Agent form (Section 7):** repair `count_divisors(n)`, which loops up to √n and adds 2 for each divisor found. It is right for 360 (24) and wrong for perfect squares: it returns 10 for 36, whose correct count is 9. A test suite containing only 360 passes the bug.

Use it where it fits. Do not force it into lessons on data, hardware or architecture. Label model outputs as illustrative unless they were sampled from a named model.

### Recurring real models

Numbers gain meaning when the same few models return.

- **Olmo 3 32B** (Dec 2025): fully open, so every stage can be inspected. About 56 days on a 1,024-H100 cluster: about 47 for pretraining including mid-training and long context, about 9 for post-training. The report prices this at $2.75M at $2 per H100-hour. https://arxiv.org/abs/2512.13961
- **DeepSeek-V4-Pro** (2026): 1.6T parameters, 49B active, 33T pretraining tokens, 1M context. https://arxiv.org/abs/2606.19348
- **Kimi K3** (2026): 2.8T parameters, 104B active, 16 of 896 routed experts per token, 1M context. https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf
- **Nemotron 3 Ultra** (2026): 550B parameters, 55B active, 20T pretraining tokens, hybrid Mamba-attention. https://arxiv.org/abs/2606.15007
- **GLM-5** (2026): 744B parameters; best public account of staged RL and environments. https://arxiv.org/abs/2602.15763

### Rules for lesson authors

1. At most two hard new ideas per lesson. Other listed concepts are consequences, evidence or one-paragraph mentions.
2. Respect the boundary notes. If a later concept is unavoidable, describe it in plain words, without its name, and link forward.
3. Mark claims as established, contested or unknown where the status matters. Contested: 3.4 (emergence), 4.2 (hybrid attention), 4.3 (what experts learn), 6.5 (teach or elicit), 6.6 (monitorability), 7.3 (penalizing detected hacks), 7.6 (when on-policy data helps), 8.2 (shaping behaviour through pretraining data).
4. Open the primary source before using any number that is not in a "Real anchor" line. An arXiv ID here confirms a title, not a claim about the paper's contents.
5. Show a "last checked" date on 4.2, 4.4, 5.6, 6.4-6.6, 7.2-7.6 and all of Section 8.

---

## Section 1. The prediction problem

**Why it exists:** fixes what a language model is as a mathematical object before looking inside it. Likelihood, tokens and sampling are used in every later lesson.

### 1.1 Why predicting the next token teaches so much
- **id:** `next-token-prediction`
- **Central question:** Why does such a narrow objective force a model to learn so much?
- **Key concepts:** autoregressive factorization; cross-entropy as MLE and as code length (bits per token); irreducible entropy versus model error; which tokens carry the loss; what a good predictor has to represent; the model as a conditional distribution. Closes with a short map of the pipeline showing each stage and its signal.
- **Boundary notes:** treat "token" as "a piece of text"; details are in `tokens-and-sampling`. The map only orients: name each stage and its signal, do not explain them, and leave out what each signal fails to specify (that column is completed in `frontier-recipe`). One sentence says that images can enter the same stream as further tokens; the course follows text. Whether falling loss means rising ability is `loss-and-capability`.
- **Depends on:** nothing
- **Leaves open:** what the units being predicted are, and how a table of probabilities becomes text.
- **Figure ideas:** (1) A passage shaded by surprisal. The reader guesses each next token before revealing the distribution, and sees that names, numbers and the "24" carry the loss. (2) Loss split into entropy floor and model error for contexts of different ambiguity. (3) Pipeline map: click a stage for its input, signal and output, sized by Olmo 3's reported wall-clock time.
- **Key sources:** Language Modeling Is Compression https://arxiv.org/abs/2309.10668 ; Olmo 3 https://arxiv.org/abs/2512.13961 ; CS336 https://cs336.stanford.edu/

### 1.2 Tokens and sampling: from probabilities to text
- **id:** `tokens-and-sampling`
- **Central question:** What are the units a model predicts, and what does the model define once you sample from it repeatedly?
- **Key concepts:** byte-pair encoding in brief, and what token boundaries cost (digits, spelling, uneven cost across languages); special tokens as reserved symbols; the autoregressive loop; temperature and top-p; why the most probable sequence is often poor text; the model as a distribution over whole responses; a base model as a continuer of documents, so a prompt is conditioning; few-shot prompting shown as an observed fact.
- **Boundary notes:** "a distribution over whole responses" is the main idea, since Sections 5-7 rest on it. Tokenization gets at most a third of the lesson. Chat templates belong to `supervised-fine-tuning`. How few-shot learning works is `in-context-learning`. Cost of generation is `inference-cost`.
- **Depends on:** `next-token-prediction`
- **Leaves open:** what function turns a context into these probabilities.
- **Figure ideas:** (1) Tokenizer comparison for English, another language, code and digits, with token counts and a short step-through of BPE merges. (2) Tree of continuations with probabilities, reshaped by temperature and pruned by top-p. (3) Histogram of complete answers to the 360 question, built up sample by sample, under several framings (exam sheet, forum post, worked examples).
- **Key sources:** BPE https://arxiv.org/abs/1508.07909 ; Byte Latent Transformer https://arxiv.org/abs/2412.09871 ; Language Models are Few-Shot Learners https://arxiv.org/abs/2005.14165 ; min-p https://arxiv.org/abs/2407.01082

---

## Section 2. Inside the transformer

**Why it exists:** gives an accurate working model of the computation, selected for what later sections need. It supplies three limits that return later: fixed serial depth, attention over all past tokens, and entangled features.

### 2.1 Attention and the residual stream
- **id:** `attention-residual-stream`
- **Central question:** How does information get from one token to the place where it is needed?
- **Key concepts:** a token becomes a vector on entry; the residual stream as a running state that layers add to; query/key matching (where to read) versus value/output copying (what to write); heads; causal mask, and why training is parallel while generation is serial; the output step that turns the final vector into token probabilities.
- **Boundary notes:** two hard ideas only, the residual stream and attention as routing. One sentence each for: attention can see relative distance (the mechanism is in `long-context-attention`); depth is fixed, so the serial steps per token are limited (developed in `chain-of-thought`); the plain sum is the baseline design and is now being modified (developed in `sparse-model-costs`); normalization. MLPs appear as a box labelled "transforms each position" and are opened in `features-superposition`. The quadratic cost is `inference-cost`.
- **Depends on:** `tokens-and-sampling`
- **Leaves open:** attention moves information. What transforms it, and where are facts kept?
- **Figure ideas:** (1) Six-token attention calculator: drag query and key vectors, watch weights and output, toggle the mask. (2) One token's state from embedding through the layers to the output step, with the next-token guess decoded at each depth. (3) Training versus generation: all positions scored at once under the mask, then the same model producing one token per pass.
- **Key sources:** Attention Is All You Need https://arxiv.org/abs/1706.03762 ; A Mathematical Framework for Transformer Circuits https://transformer-circuits.pub/2021/framework/index.html

### 2.2 MLPs, features and superposition
- **id:** `features-superposition`
- **Central question:** How can a few thousand dimensions represent far more concepts than that?
- **Key concepts:** the MLP as detect-then-write; the whole block assembled, with a parameter count by component showing that most dense-model parameters sit in MLPs; concepts as directions; near-orthogonality in high dimension; superposition and its dependence on sparsity; interference as the price; why single neurons are hard to read; sparse autoencoders as an attempt to undo superposition, with one steering result as causal evidence and unexplained error as the limit.
- **Boundary notes:** opens by completing the transformer (MLP and parameter count), because `distributed-training`, `scaling-laws` and `mixture-of-experts` all count parameters. Superposition is the one hard idea; sparse autoencoders get one short section. Tracing a computation from input to output is explained where it is used, in `reasoning-faithfulness`. How facts are learned from data is `knowledge-memorization`. Using internals to audit a model is `worst-case-behaviour`.
- **Depends on:** `attention-residual-stream`
- **Leaves open:** we have parts and a representation. Do they combine into recognizable algorithms?
- **Figure ideas:** (1) One transformer block with parameters counted by component as width, depth and vocabulary change. (2) MLP neuron as detector and writer. (3) Toy model: vary sparsity and feature count, watch vectors move from orthogonal axes to a pentagon, with an interference heatmap.
- **Key sources:** Toy Models of Superposition https://arxiv.org/abs/2209.10652 ; Scaling Monosemanticity https://transformer-circuits.pub/2024/scaling-monosemanticity/

### 2.3 Learning from the prompt
- **id:** `in-context-learning`
- **Central question:** How can a network with frozen weights pick up a new task from examples in its context?
- **Key concepts:** induction heads as a two-layer algorithm; their abrupt appearance during training; in-context learning as posterior inference over tasks (exact in the idealized setting, a hypothesis for real models); recognizing a known task versus learning a new mapping.
- **Boundary notes:** first statement of the "teach or elicit" question. Use worked divisor examples in the prompt for the new-task case. The training run itself is next; use only a loss curve with a bump. Long-context retrieval failures belong to `long-context-attention`.
- **Depends on:** `tokens-and-sampling`, `attention-residual-stream`
- **Leaves open:** nobody asked for this ability in the loss. How does training on trillions of tokens produce it?
- **Figure ideas:** (1) Induction-head stepper on a repeated random sequence, one stage per layer. (2) Loss curve with the induction bump and per-token loss early versus late in context. (3) Bayesian view: posterior over candidate tasks sharpening as examples are added.
- **Key sources:** Induction heads https://arxiv.org/abs/2209.11895 ; Implicit Bayesian Inference https://arxiv.org/abs/2111.02080 ; Few-Shot Learners https://arxiv.org/abs/2005.14165

---

## Section 3. Pretraining

**Why it exists:** first centre of gravity. Most capability originates here and later stages are bounded by it. **Internal order:** run it, split it, size it, judge it, feed it, extend it, then ask what it learned.

### 3.1 What happens during a training run
- **id:** `training-run`
- **Central question:** What happens between random weights and a working model, and what keeps the run on course?
- **Key concepts:** AdamW as per-coordinate scaling versus Muon as equalizing the directions of a matrix update; warmup, plateau and decay; batch size as gradient noise; loss spikes, divergence and rollback.
- **Boundary notes:** two hard ideas, optimizer geometry and schedule/stability. The order in which abilities appear is shown in figure 1, not discussed at length. Splitting across chips and number formats are `distributed-training`. Transferring hyperparameters from small runs is `loss-and-capability`. Refer to the real models here as large models and leave their architecture to Section 4; instabilities specific to sparse models are `sparse-model-costs`.
- **Depends on:** `next-token-prediction`, `attention-residual-stream`, `in-context-learning`
- **Leaves open:** one chip cannot hold this model or finish the run in a lifetime.
- **Figure ideas:** (1) Scrubbable run: loss, learning rate, sample completions (real checkpoints from an open model, or labelled illustrative). (2) SGD, Adam and Muon on one ill-conditioned matrix problem, showing singular values of each update. (3) Nemotron 3 Ultra's two divergences side by side: the reader inspects the curves, picks a diagnosis and a response, then sees what the team did.
- **Real anchor:** Nemotron 3 Ultra diverged twice. The first, around 8T tokens, was traced to accumulating output-layer gradients at lower precision; an auxiliary loss spiked before the main one. The second, around 16T tokens, was never explained: rolling back to 15T and starting learning-rate decay early mitigated it, and the planned token budget was cut. K3 finds cosine decay beats warmup-stable-decay when each is tuned separately; Nemotron 3 Ultra uses warmup-stable-decay.
- **Key sources:** Nemotron 3 Ultra https://arxiv.org/abs/2606.15007 ; Muon is Scalable https://arxiv.org/abs/2502.16982 ; MiniCPM (WSD) https://arxiv.org/abs/2404.06395 ; Kimi K3 (link above) ; Smol Training Playbook https://huggingface.co/spaces/HuggingFaceTB/smol-training-playbook

### 3.2 One model across thousands of GPUs
- **id:** `distributed-training`
- **Central question:** Why can't you add chips and go proportionally faster?
- **Key concepts:** three limits (arithmetic, memory bandwidth, network); what fills memory (weights, optimizer state, activations); splitting by data, by matrix, by layer; communication versus computation; reduced precision, what it saves and how it can lose small gradients; hardware faults and checkpoints as routine events.
- **Boundary notes:** concepts only, no framework or kernel detail. Introduce the memory-bandwidth limit here, since `inference-cost` depends on it. Expert parallelism is `sparse-model-costs`. RL infrastructure is `long-horizon-rl`.
- **Depends on:** `training-run`, `features-superposition`
- **Leaves open:** a cluster is a compute budget. What is the best model to buy with it?
- **Figure ideas:** (1) Split one model across 8 GPUs by data, matrix or layer; see memory, traffic and idle time. (2) Memory budget bar for a given size and precision. (3) Speedup against GPU count with communication cost adjustable.
- **Real anchor:** the first Nemotron 3 Ultra divergence is the precision example. Local gradient accumulation for the output layer had been cut from FP32 to BF16 to save communication; restoring FP32 from an earlier checkpoint removed that failure.
- **Key sources:** How to Scale Your Model https://jax-ml.github.io/scaling-book/ ; Ultra-Scale Playbook https://huggingface.co/spaces/nanotron/ultrascale-playbook ; ZeRO https://arxiv.org/abs/1910.02054 ; Nemotron 3 Ultra https://arxiv.org/abs/2606.15007

### 3.3 Scaling laws: sizing a run before paying for it
- **id:** `scaling-laws`
- **Central question:** Given a fixed compute budget, how large should the model be and how much text should it see?
- **Key concepts:** training FLOPs ≈ 6 × parameters × tokens; power laws in parameters, data and compute; compute-optimal allocation; why Kaplan and Chinchilla disagreed; why labs overtrain small models once usage cost counts; extrapolation as an empirical bet.
- **Boundary notes:** treat cost per generated token as one number proportional to size; its anatomy is `inference-cost`. Plot dense models only; total versus active parameters is `mixture-of-experts`. What loss means for ability is `loss-and-capability`. Finite data and repetition are `data-mixtures-synthetic`. One line says that a real budget must also be divided between pretraining and later training, a question taken up in `teach-or-elicit`.
- **Depends on:** `training-run`, `distributed-training`, `features-superposition`
- **Leaves open:** the law predicts loss for one recipe. Is lower loss what we want, and how do you compare recipes?
- **Figure ideas:** (1) Budget explorer: fix FLOPs, slide along the parameter/token frontier to the minimum, then add lifetime usage and watch the optimum move. (2) Fit a power law on small runs, then reveal the large ones. (3) Released dense models placed against the compute-optimal line.
- **Key sources:** Kaplan https://arxiv.org/abs/2001.08361 ; Chinchilla https://arxiv.org/abs/2203.15556 ; replication https://arxiv.org/abs/2404.10102 ; Beyond Chinchilla-Optimal https://arxiv.org/abs/2401.00448

### 3.4 What falling loss tells you, and what it doesn't
- **id:** `loss-and-capability`
- **Central question:** How do teams decide that one recipe is better than another without training both at full size?
- **Key concepts:** evaluating base models by likelihood and few-shot prompts; the nonlinear map from loss to task accuracy; emergence as real change versus metric artefact; ablations that compare whole scaling curves, since rankings can flip with scale; retuning hyperparameters for each option.
- **Boundary notes:** covers what is needed to read pretraining results. Use the 360 answer to contrast exact match with partial credit. Include one sentence on sampling noise: a two-point gap on a few hundred items is often within error. Call K2 and K3 "two recipes from one lab"; the design changes between them are Section 4 and `frontier-recipe`. Contamination is mentioned in `web-to-corpus`; the validity of benchmarks for finished models and agents is `evaluation`.
- **Depends on:** `scaling-laws`, `tokens-and-sampling`
- **Leaves open:** many of the largest gains these experiments find come from the data.
- **Figure ideas:** (1) Emergence toggle: one per-token accuracy curve scored by exact match, partial credit and log-likelihood, with answer length adjustable. (2) Two recipes whose ranking flips: the reader buys small runs, commits, then sees the large result (illustrative). (3) K2 and K3 as shifted scaling curves.
- **Real anchor:** K3 reports about 2.5× better scaling efficiency than K2, from curves fitted across scales. OpenAI (22 Nov 2026) reports loss on a held-out internal codebase of about 0.99 for GPT-3.5, 0.91 for GPT-4 and 0.76 for a recent model, and notes that the entropy floor is unknown. Check whether the log base is stated; if not, do not convert these to bits or compare them with other labs' losses.
- **Key sources:** Emergent Abilities https://arxiv.org/abs/2206.07682 ; Mirage https://arxiv.org/abs/2304.15004 ; Perplexity and Intelligence https://openai.com/index/perplexity-and-intelligence/ ; Tensor Programs V https://arxiv.org/abs/2203.03466 ; Reproducible evaluation https://arxiv.org/abs/2405.14782 ; Kimi K3 (link above)

### 3.5 From web crawl to corpus
- **id:** `web-to-corpus`
- **Central question:** What makes text good training data, and how is it found at scale?
- **Key concepts:** extraction; exact and fuzzy deduplication; quality filtering by heuristics and classifiers; quality as an empirical claim tested by ablation, and as a value judgement (selection bias); what filters discard; benchmark decontamination. Poisoning gets one paragraph, and consent and licensing another.
- **Boundary notes:** deduplication and quality filtering are the two main ideas. The claim specific to this lesson is that a filter encodes a definition of quality, and the model inherits it. Covers selecting existing text; proportions between sources and model-written text are the next lesson.
- **Depends on:** `loss-and-capability`
- **Leaves open:** filtering shrinks a finite supply.
- **Figure ideas:** (1) Funnel with adjustable thresholds: tokens surviving, domain mix shifting, good documents lost. (2) Keep/reject game against a classifier (constructed documents, labelled). (3) FineWeb ablation results per filtering step.
- **Key sources:** FineWeb https://arxiv.org/abs/2406.17557 ; DCLM https://arxiv.org/abs/2406.11794 ; Deduplication https://arxiv.org/abs/2107.06499 ; Poisoning https://arxiv.org/abs/2510.07192

### 3.6 Mixing data, and manufacturing it
- **id:** `data-mixtures-synthetic`
- **Central question:** What do you train on when good text runs short?
- **Key concepts:** rephrasing real documents versus generating from nothing; where new information enters; repeating data and its diminishing value; mixture weights across web, code, maths and languages; model collapse in one block, and why accumulating instead of replacing real data changes the outcome; what labs do not disclose.
- **Boundary notes:** synthetic *pretraining* text only. Lead with which synthetic text helps and why. Rephrasing needs a model that follows instructions: say so in one clause and link forward to `supervised-fine-tuning`, which also covers model-written demonstrations. Learning from a teacher's probabilities is `distillation`. Changing the mixture over time is `mid-training`.
- **Depends on:** `web-to-corpus`, `scaling-laws`
- **Leaves open:** so far the mixture is fixed. Does it matter when the model sees what?
- **Figure ideas:** (1) Rephrase versus generate: one source document, its rewrites and a from-scratch text, with what information each contains and the reported effect on training. (2) Mixture dials with per-domain loss, including the value of the nth repetition. (3) Generational simulator on a one-dimensional mixture: replace or accumulate real data, watch the tails.
- **Real anchor:** DeepSeek-V4 filters auto-generated and templated pages, citing collapse risk.
- **Key sources:** BeyondWeb https://arxiv.org/abs/2508.10975 ; Systematic synthetic-data study https://arxiv.org/abs/2604.13977 ; Data-constrained scaling https://arxiv.org/abs/2305.16264 ; Curse of Recursion https://arxiv.org/abs/2305.17493 ; Accumulating data https://arxiv.org/abs/2404.01413

### 3.7 Mid-training: changing the data before the run ends
- **id:** `mid-training`
- **Central question:** Why change the data near the end of pretraining, before any assistant training?
- **Key concepts:** outsized effect of late data at a decaying learning rate; shift to code, maths, worked solutions and logs of programs being called; a long-document stage; checkpoint averaging; forgetting; choosing by few-shot scores.
- **Boundary notes:** motivate the stage only by late-data effects and few-shot scores. Say "worked solutions" and "later stages"; one plain sentence notes that base models are also chosen for how well later training works on them, with a link to `teach-or-elicit`, which holds the evidence. Another points to `training-generalization` for the dispute over inserting documents about intended behaviour. Stretching the position range and the memory cost of long context are Section 4.
- **Depends on:** `training-run`, `loss-and-capability`, `data-mixtures-synthetic`
- **Leaves open:** pretraining is finished. What does the model now know?
- **Figure ideas:** (1) Timeline of a real run with the data switch and learning rate aligned (Nemotron 3 Ultra or Olmo 3). (2) Movable switch point trading targeted skill against forgetting (illustrative). (3) Two runs, their averaged checkpoint and reported scores.
- **Real anchor:** Nemotron 3 Ultra uses 15T tokens biased to diversity, 5T biased to quality, then 33B for long context. Olmo 3 32B merges two 100B-token mid-training runs with different seeds; the 7B did not benefit from merging.
- **Key sources:** Olmo 3 https://arxiv.org/abs/2512.13961 ; Nemotron 3 Ultra https://arxiv.org/abs/2606.15007 ; MiniCPM https://arxiv.org/abs/2404.06395

### 3.8 What a base model knows
- **id:** `knowledge-memorization`
- **Central question:** When a base model answers correctly, did it recall or compute, and why is its recall so uneven?
- **Key concepts:** verbatim memorization and its drivers; finite capacity in bits per parameter; storage versus extractability (varied phrasing matters); the reversal curse; rare facts.
- **Boundary notes:** covers recall from the weights; what an assistant does when recall fails is `limits-of-imitation`. Use the divisor task for recall versus computation: 360 is a well-known case, 7,560 is not. Grokking goes in a collapsed `<Deeper>` block.
- **Depends on:** `features-superposition`, `web-to-corpus`, `data-mixtures-synthetic`
- **Leaves open:** the base model is trained, and every answer it gives has to be paid for. What does running it cost?
- **Figure ideas:** (1) Fact-exposure grid: number and variety of mentions against forward, backward and paraphrased recall, from the papers. (2) Capacity: memorization rising then giving way to generalization as data grows. (3) Inside `<Deeper>`: grokking replay for modular addition with the circular embedding forming.
- **Key sources:** Knowledge Storage and Extraction https://arxiv.org/abs/2309.14316 ; Reversal Curse https://arxiv.org/abs/2309.12288 ; How much do language models memorize? https://arxiv.org/abs/2505.24832 ; Grokking progress measures https://arxiv.org/abs/2301.05217 ; Knowledge Capacity https://arxiv.org/abs/2404.05405

---

## Section 4. Architecture under cost pressure

**Why it exists:** most differences between modern architectures are explained by the cost of running them. It comes before post-training because RL and reasoning consume generated tokens in bulk.

### 4.1 Why writing costs more than reading
- **id:** `inference-cost`
- **Central question:** Why is reading a prompt cheap and writing an answer expensive?
- **Key concepts:** prefill versus decode; the KV cache; attention cost growing with the square of length when reading and linearly per token when writing; memory bandwidth as the bottleneck; batching, and latency against throughput; prefix caching. One block, "Remedies built in during training": fewer bits per weight, including training with the rounding applied (quantization-aware training), and draft-then-verify decoding, which preserves the output distribution, with multi-token prediction as an auxiliary loss that also supplies the drafts.
- **Boundary notes:** the cache and the bandwidth limit are the hard ideas. Open with a `<Check>` recalling why generation is serial. The remedies block is short. Shrinking the cache is next.
- **Depends on:** `attention-residual-stream`, `distributed-training`, `scaling-laws`
- **Leaves open:** cost grows with context length and with parameters used per token. The next lesson attacks the first and the two after it the second.
- **Figure ideas:** (1) Decode timeline: tokens appear while the cache fills, with context, batch and head controls. (2) Compute time versus memory time per step as batch size changes. (3) Draft-and-verify stepper with accepted and rejected tokens.
- **Real anchor:** DeepSeek-V4 and K3 both apply quantization-aware training in post-training so that expert weights can be served at 4 bits. DeepSeek-V4, Nemotron 3 Ultra and GLM-5 all train multi-token prediction.
- **Key sources:** PagedAttention https://arxiv.org/abs/2309.06180 ; Speculative decoding https://arxiv.org/abs/2211.17192 ; DeepSeek-V3 (multi-token prediction) https://arxiv.org/abs/2412.19437 ; How to Scale Your Model https://jax-ml.github.io/scaling-book/

### 4.2 Attention for a million tokens
- **id:** `long-context-attention`
- **Central question:** What do you give up to read a million tokens?
- **Key concepts:** position as rotation, so that a query-key match depends on distance, and what happens when the range is stretched beyond training; three trades: store less per past token (shared or compressed keys and values), look at fewer past tokens (windows, learned sparsity), or keep a fixed-size summary (linear and state-space layers); real models combine them; exact recall versus compressed history; advertised versus usable context.
- **Boundary notes:** organize by *what is given up*, with one real example per trade. Other variant names appear in the figure only, and hybrids are a combination, not a fourth idea. Position gets one compact block, no derivation. How agents manage a full context is `agents`.
- **Depends on:** `attention-residual-stream`, `inference-cost`, `mid-training`
- **Leaves open:** attention is cheaper, but every token still passes through every MLP weight.
- **Figure ideas:** (1) Pattern grid: pick a design, see which past tokens are reachable, cache size and compute, with a schematic needle test. (2) Rotation dial showing that the query-key angle depends only on distance, then a stretched range. (3) Cache size against context length for real configurations.
- **Real anchor:** at 1M context, DeepSeek-V4-Pro reports 27% of the per-token FLOPs and 10% of the KV cache of V3.2.
- **Key sources:** RoFormer https://arxiv.org/abs/2104.09864 ; GQA https://arxiv.org/abs/2305.13245 ; DeepSeek-V2 (MLA) https://arxiv.org/abs/2405.04434 ; Native Sparse Attention https://arxiv.org/abs/2502.11089 ; Kimi Linear https://arxiv.org/abs/2510.26692 ; DeepSeek-V4 https://arxiv.org/abs/2606.19348 ; Lost in the Middle https://arxiv.org/abs/2307.03172 ; Raschka on hybrid attention https://sebastianraschka.com/blog/2026/full-to-hybrid-attention.html

### 4.3 Mixture of experts: routing tokens to parameters
- **id:** `mixture-of-experts`
- **Central question:** How can a model hold 1.6 trillion parameters and use 49 billion per token?
- **Key concepts:** total versus active parameters; top-k routing per token and per layer; why routing collapses onto a few experts; balancing the load, and what balancing costs; many small experts plus shared ones; what experts come to specialize in.
- **Boundary notes:** routing and balancing are the hard ideas. Hardware cost, stability, sizing and the comparison with dense models are the next lesson.
- **Depends on:** `features-superposition`, `scaling-laws`, `inference-cost`
- **Leaves open:** compute per token fell, but all 1.6 trillion parameters must still be stored, connected and kept stable. What does sparsity cost?
- **Figure ideas:** (1) Live router: tokens flow to experts; turn balancing off and watch a few take over. (2) Total against active parameters for real models. (3) What activates an expert: real or schematic token sets for one expert, compared with the subject-specialist expectation.
- **Misconception to address:** experts are not subject specialists. 2026 work describes fine-grained operations or unions of narrow features; how much domain structure exists is contested.
- **Real anchor:** V4-Pro activates about 3% of its parameters per token (49B of 1.6T), K3 about 3.7% (104B of 2.8T).
- **Key sources:** Switch https://arxiv.org/abs/2101.03961 ; DeepSeekMoE https://arxiv.org/abs/2401.06066 ; Loss-free balancing https://arxiv.org/abs/2408.15664 ; The Expert Strikes Back https://arxiv.org/abs/2604.02178 ; RouterInterp https://arxiv.org/abs/2610.11775

### 4.4 What sparsity costs and what it buys
- **id:** `sparse-model-costs`
- **Central question:** If only 3% of the parameters run per token, what do the other 97% cost?
- **Key concepts:** memory and network traffic as the bill; experts spread across chips; keeping very deep, very sparse models stable (activation outliers, feedback between routing and training, constrained or attention-based residual connections); choosing the activation ratio; when a dense model is preferable, in one paragraph.
- **Boundary notes:** two hard ideas, the hardware bill and stability. For modified residual connections, state the problem each solves and skip the mathematics. How routing complicates RL gets one sentence in `rl-in-practice`.
- **Depends on:** `attention-residual-stream`, `training-run`, `distributed-training`, `scaling-laws`, `inference-cost`, `mixture-of-experts`
- **Leaves open:** we can now build and run a capable base model at reasonable cost. Asked a question, it may still reply with more questions.
- **Figure ideas:** (1) Where one token's compute, memory and network traffic go, dense versus sparse, at equal active parameters. (2) Activation-ratio explorer: fixed training budget, adjustable sparsity, resulting loss, memory and traffic. (3) Three ways to connect layers (plain sum, constrained mixing, attention over earlier layers), with how signal size changes with depth (schematic).
- **Real anchor:** DeepSeek-V4 countered loss spikes by computing routing choices ahead of time and by clamping activations, and says the underlying mechanism remains an open question. It also replaces plain residual connections with manifold-constrained hyper-connections. In K3 each layer attends over the outputs of earlier layers.
- **Key sources:** DeepSeek-V4 https://arxiv.org/abs/2606.19348 ; Kimi K3 (link above) ; Scaling laws for efficient MoE https://arxiv.org/abs/2507.17702 ; Optimal sparsity for reasoning https://arxiv.org/abs/2508.18672

---

## Section 5. From predictor to assistant

**Why it exists:** covers the first two post-training signals, demonstrations and preferences, and introduces the RL machinery used in Sections 6 and 7. Policy gradients come before reward models: once the optimizer is understood, the rest of the course asks where the reward comes from. Over-optimization comes before the full RLHF loop, so that the loop's safeguards answer a problem already seen.

### 5.1 Supervised fine-tuning
- **id:** `supervised-fine-tuning`
- **Central question:** How does training on example conversations change a model's behaviour everywhere, and how many examples does it take?
- **Key concepts:** chat templates and roles; the same loss on different data, with the prompt masked; narrowing a distribution over voices (about a thousand examples can set style and format) versus transferring a skill (millions of worked reasoning examples); quality and coverage versus quantity; human-written and model-written demonstrations; forgetting. LoRA, a low-rank update added to frozen weights, as suggestive evidence about the size of the change.
- **Boundary notes:** opens with the usual order of post-training stages in one paragraph. The hard ideas are the narrowing of the distribution and the split between style and skill. Call long worked examples "reasoning traces" and link forward to Section 6. LoRA gets one paragraph; that low rank suffices is suggestive, not proof. What demonstrations *cannot* teach is the next lesson. Per-token teacher signals are `distillation`.
- **Depends on:** `tokens-and-sampling`, `in-context-learning`, `knowledge-memorization`
- **Leaves open:** SFT copies an answer whether or not this model knows it.
- **Figure ideas:** (1) One conversation as raw tokens with a toggleable loss mask. (2) The 360 prompt on base and fine-tuned models. (3) Distribution over response types: add examples and watch mass move, including for prompts not in the set (illustrative).
- **Real anchor:** LIMA used about 1,000 examples. Olmo 3 Think 32B's SFT set has about 2.25M rows, many of them reasoning traces generated by QwQ-32B.
- **Key sources:** InstructGPT https://arxiv.org/abs/2203.02155 ; LIMA https://arxiv.org/abs/2305.11206 ; Olmo 3 https://arxiv.org/abs/2512.13961 ; SFT dataset https://huggingface.co/datasets/allenai/Dolci-Think-SFT-32B ; Tulu 3 https://arxiv.org/abs/2411.15124 ; LoRA https://arxiv.org/abs/2106.09685 ; LoRA Without Regret https://thinkingmachines.ai/blog/lora/ ; Persona selection https://alignment.anthropic.com/2026/psm

### 5.2 What imitation gets wrong
- **id:** `limits-of-imitation`
- **Central question:** Why can training on correct answers make a model state falsehoods?
- **Key concepts:** demonstrations of facts the model lacks teach guessing; rare facts as a statistical floor on error; calibration and abstention; graders that score a guess above "I don't know"; copying style without ability; compounding error once the model leaves the demonstrated path.
- **Boundary notes:** covers what the model does when recall fails; why recall is uneven is `knowledge-memorization`. Hallucination is the main case; style copying and drift are two shorter ones showing the same limit. The drift figure shows unfamiliar states, not multiplied error rates (`chain-of-thought`). Mention graders only as scoring rules; benchmark design is `evaluation`.
- **Depends on:** `supervised-fine-tuning`, `knowledge-memorization`
- **Leaves open:** the right target depends on what this model does, so the signal must judge its own outputs. How do you train on a judgement?
- **Figure ideas:** (1) Known/unknown grid: vary the share of unknown facts and see reported accuracy change. (2) Scoring-rule explorer: change the penalty for wrong answers and find the confidence at which guessing pays. (3) A student that has seen only the teacher's states: one deviation and the unfamiliar region it leads into.
- **Key sources:** New knowledge and hallucination https://arxiv.org/abs/2405.05904 ; Why Language Models Hallucinate https://arxiv.org/abs/2509.04664 ; Models Mostly Know What They Know https://arxiv.org/abs/2207.05221 ; False Promise of Imitation https://arxiv.org/abs/2305.15717

### 5.3 Learning from a score: policy gradients
- **id:** `policy-gradients`
- **Central question:** How do you train on a score when nothing says which tokens were right?
- **Key concepts:** response as action; the policy gradient as log-likelihood weighted by reward; baseline and advantage; variance; training on one's own current samples (on-policy) versus a fixed set (offline); learning reaches only what the model already samples; one number per response versus a target for every token.
- **Boundary notes:** assume the score is given, here a reader's rating of explanations. Its source is the next lesson. Define "on-policy" and "offline" here. No PPO, no KL penalty (both in `rlhf`), no group baseline (in `rlvr`).
- **Depends on:** `tokens-and-sampling`, `supervised-fine-tuning`, `limits-of-imitation`
- **Leaves open:** where the score comes from when "better" cannot be written as a formula.
- **Figure ideas:** (1) Bandit over eight correct explanations of why 360 has 24 divisors, differing in clarity, length and tone: sample, score, update, with a baseline toggle. (2) SFT and policy gradients side by side as the same expression with different weights. (3) Spread of gradient estimates with and without a baseline.
- **Key sources:** RLHF Book, policy gradients https://rlhfbook.com/c/06-policy-gradients

### 5.4 Turning comparisons into a reward
- **id:** `reward-models`
- **Central question:** How do people's choices between two answers become a number that can be optimized?
- **Key concepts:** comparing is easier than demonstrating; Bradley-Terry as logistic regression on reward differences; the reward model; disagreement between raters; length and style confounds; the reward is defined only up to a shift and only near the data seen.
- **Boundary notes:** building and understanding the scorer. The example is the explanation prompt, where every candidate is correct and the difference is a matter of preference. Optimizing against the scorer is `overoptimization` and `rlhf`. Whose values should count is `principles-ai-feedback`.
- **Depends on:** `limits-of-imitation`, `policy-gradients`
- **Leaves open:** we have a score and an update rule. What happens if we optimize this score hard?
- **Figure ideas:** (1) The reader ranks answer pairs and a small Bradley-Terry model fits live, revealing the reader's own length bias. (2) Score difference against predicted choice probability. (3) Reward uncertainty away from the training data.
- **Key sources:** Learning to summarize https://arxiv.org/abs/2009.01325 ; Helpful and Harmless https://arxiv.org/abs/2204.05862 ; RLHF Book, reward models https://rlhfbook.com/c/05-reward-models

### 5.5 When the reward model is wrong
- **id:** `overoptimization`
- **Central question:** Why does pushing harder on a good reward eventually make answers worse?
- **Key concepts:** proxy versus true reward; best-of-n (sample n answers, keep the highest scored) as the simplest optimizer; selection on error (the winner's curse); KL distance as how far the policy has moved from where it started; over-optimization curves; sycophancy and verbosity as the real-world cases.
- **Boundary notes:** this lesson owns one claim: selecting hard on a noisy score selects its noise. Errors of a *learned* judge only. Best-of-n and KL distance are defined here and reused later. Responses to the problem (KL penalty, early stopping) are the next lesson. Exploiting a program or environment is `reward-hacking`.
- **Depends on:** `tokens-and-sampling`, `policy-gradients`, `reward-models`
- **Leaves open:** how do you improve a policy without letting it drift to where the scorer is wrong?
- **Figure ideas:** (1) Best-of-n under a noisy scorer on the explanation prompt: the winner's expected error grows with n, and the winners get longer. (2) Proxy and true reward against KL distance, with reward-model size and data controls. (3) The April 2025 GPT-4o sycophancy rollback as a timeline.
- **Key sources:** Reward model overoptimization https://arxiv.org/abs/2210.10760 ; Sycophancy https://arxiv.org/abs/2310.13548 ; GPT-4o incident https://openai.com/index/sycophancy-in-gpt-4o/ ; Limits of RLHF https://arxiv.org/abs/2307.15217

### 5.6 RLHF: the full loop
- **id:** `rlhf`
- **Central question:** How do the pieces form a training loop that improves the model while limiting how far it drifts?
- **Key concepts:** a run without a penalty (reward climbs, text degenerates) as the opening case; the KL penalty, and the tilted distribution it implies; PPO's clipped ratio as importance sampling with limited trust; policy, reference, reward and value models, the last being a learned version of the baseline in `policy-gradients`; early stopping; loss of diversity; what RLHF improved in InstructGPT; cost and fragility. Ends with a dated block, "What survives today".
- **Boundary notes:** the KL penalty and the clipped update are the hard ideas. Name the direction of the penalty (policy relative to reference, reverse KL), since `distillation` returns to it. Do not present the penalty as a cure. "What survives today": the KL-regularized objective, the preference signal and the on-policy loop persist, while the separate value model and the human-labelled scalar scorer often do not; closed labs disclose little. Replacements are in `rlvr` and `rubric-rewards`.
- **Depends on:** `policy-gradients`, `reward-models`, `overoptimization`
- **Leaves open:** four models and a sampling loop are costly and fragile. Are they all needed?
- **Figure ideas:** (1) Data flow among the four models for one batch. (2) KL slider moving a response distribution between reference and highest reward. (3) Clipped objective: where the update stops being rewarded.
- **Real anchor:** in the synthetic setting of Gao et al., a KL penalty raised the proxy score reached at a given KL distance but did not measurably improve the frontier of true reward against KL. The authors warn that this may depend on hyperparameters.
- **Key sources:** InstructGPT https://arxiv.org/abs/2203.02155 ; PPO https://arxiv.org/abs/1707.06347 ; Reward model overoptimization https://arxiv.org/abs/2210.10760 ; Llama 2 https://arxiv.org/abs/2307.09288 ; RLHF Book https://arxiv.org/abs/2504.12501

### 5.7 DPO: preferences without a reward model
- **id:** `direct-preference-optimization`
- **Central question:** Can you learn from preferences without a reward model or a sampling loop, and what is lost?
- **Key concepts:** the policy as an implicit reward model (same objective as `rlhf`, solved from fixed pairs); the loss in words; why a comparison carries information a demonstration does not; what offline data gives up; both answers' likelihoods can fall; when labs still use it.
- **Boundary notes:** DPO only, no tour of variants. The Olmo 3 comparison is the central worked example. State the link to the tilted distribution; do not derive it in full. This lesson can run short.
- **Depends on:** `supervised-fine-tuning`, `policy-gradients`, `reward-models`, `rlhf`
- **Leaves open:** a preference can come from any source that ranks two answers. If a model does the ranking, what standard should it apply?
- **Figure ideas:** (1) Olmo 3's three averages (starting model, more SFT on the better answers, DPO on the pairs), with the reader predicting the order first. (2) Chosen and rejected probabilities during training, with responses missing from the dataset gaining mass. (3) Two pipelines side by side: which models and steps disappear.
- **Real anchor:** Olmo 3 Think runs SFT, then DPO, then RL. Its pairs set Qwen3-32B answers (chosen) against Qwen3-0.6B answers (rejected), with no human preference between them. On the 7B development model, the benchmark average started at 70.3, fell to 64.5 after further SFT on the chosen answers alone, and rose to 72.9 after DPO on the pairs.
- **Key sources:** DPO https://arxiv.org/abs/2305.18290 ; Is DPO Superior to PPO? https://arxiv.org/abs/2404.10719 ; RLHF Book, direct alignment https://rlhfbook.com/c/08-direct-alignment ; Olmo 3 https://arxiv.org/abs/2512.13961

### 5.8 Written principles and AI judges
- **id:** `principles-ai-feedback`
- **Central question:** Can a written specification, applied by a model, replace human labels?
- **Key concepts:** critique and revision; AI feedback as preference data; published constitutions and model specs as intended behaviour; priority among instructions; judge biases; over-refusal; whose values.
- **Boundary notes:** general behaviour and character. This lesson owns one claim: a judge that is itself a model shares biases with the model it trains. Whose values are written down is discussed here only. Task-specific grading criteria are `rubric-rewards`. Attacks on instruction priority are `worst-case-behaviour`.
- **Depends on:** `supervised-fine-tuning`, `reward-models`, `overoptimization`, `direct-preference-optimization`
- **Leaves open:** every judge so far is an opinion that can be fooled. Some questions have answers that can be checked. Most of those worth training on need several steps of work, so the next section first asks what written steps make possible.
- **Figure ideas:** (1) Edit a short specification and see how fixed answers re-rank, including a conflict between principles (precomputed). (2) Judge bias test: swap order or add length and watch the verdict. (3) Critique-and-revise walkthrough.
- **Key sources:** Constitutional AI https://arxiv.org/abs/2212.08073 ; Claude's constitution https://www.anthropic.com/constitution ; OpenAI Model Spec https://model-spec.openai.com/ ; Instruction hierarchy https://arxiv.org/abs/2404.13208 ; LLM-as-a-judge https://arxiv.org/abs/2306.05685

---

## Section 6. Reasoning and verifiable rewards

**Why it exists:** covers the largest change in LLM training since RLHF. RLVR is the RL loop of Section 5 with a different reward. Problems whose answers can be checked usually need multi-step work, so the section asks first what written steps buy (6.1), then what repeated sampling reveals (6.2), and then trains on it (6.3).

### 6.1 Chain of thought: computation in tokens
- **id:** `chain-of-thought`
- **Central question:** Why does writing intermediate steps let the same weights solve harder problems?
- **Key concepts:** fixed serial depth per token; the transcript as working memory; inherently serial problems; prompted reasoning; error propagation; where it does not help; filler-token results as a warning that text and computation can differ.
- **Boundary notes:** opens by saying why it comes before checkable rewards: the problems that can be checked need multi-step work, so first see what the steps buy. The computational argument only. Owns the full error-propagation interactive. Whether the text is an honest account is `reasoning-faithfulness`. Trained reasoning is `rlvr`.
- **Depends on:** `attention-residual-stream`, `in-context-learning`, `inference-cost`, `supervised-fine-tuning`
- **Leaves open:** if more tokens buy more computation, how should they be spent?
- **Figure ideas:** (1) Divisors of 7,560 = 2^3 · 3^3 · 5 · 7, which are 4 · 4 · 2 · 2 = 64, with 0, 1 or 3 written steps, showing what each forward pass must compute. (2) Iterated-function puzzle: depth budget against number of written steps. (3) Accuracy against chain length for a given per-step error rate, with and without correction.
- **Key sources:** Chain-of-thought prompting https://arxiv.org/abs/2201.11903 ; CoT and serial problems https://arxiv.org/abs/2402.12875 ; Dot by Dot https://arxiv.org/abs/2404.15758

### 6.2 Buying accuracy at inference time
- **id:** `inference-time-compute`
- **Central question:** When does thinking longer or sampling more beat a bigger model?
- **Key concepts:** a verifier as anything that scores a finished answer; coverage (pass@k) versus selection; majority vote; best-of-n with a verifier; scoring the outcome versus each step; serial versus parallel compute; reasoning effort as a serial budget the user sets; correlated errors and diminishing returns.
- **Boundary notes:** weights are frozen throughout. Define pass@k carefully here, since `teach-or-elicit` depends on it. Refer back to `overoptimization` for best-of-n. Effort is introduced as a setting; how it is trained is `rl-in-practice`.
- **Depends on:** `chain-of-thought`, `reward-models`, `overoptimization`, `inference-cost`
- **Leaves open:** sampling shows that correct answers are often already there at low probability. Can training raise it?
- **Figure ideas:** (1) Sampling lab on the 28-divisor question: success rate, n and verifier quality; compare coverage, vote and verified best-of-n. (2) Fixed token budget split between chain length and samples. (3) Published pass@k curves.
- **Key sources:** Large Language Monkeys https://arxiv.org/abs/2407.21787 ; Optimal test-time compute https://arxiv.org/abs/2408.03314 ; Self-Consistency https://arxiv.org/abs/2203.11171 ; Let's Verify Step by Step https://arxiv.org/abs/2305.20050

### 6.3 RL with verifiable rewards
- **id:** `rlvr`
- **Central question:** What changes when the reward is a program that checks the answer?
- **Key concepts:** three steps from imitation to RL: SFT on another model's traces, SFT on one's own correct samples (STaR), then RL; verifiers for maths and code; the group baseline (GRPO) in place of a value model; why all-right and all-wrong groups teach nothing, and choosing problems at the edge of ability; R1-Zero and R1; longer, self-checking chains, and the dispute over whether they are new.
- **Boundary notes:** the basic mechanism and result. The turn from Section 5 is explicit: the bare question can be checked, the explanation could not. One sentence says that checkers make errors; `rl-environments` measures them. Collapse, length control and scaling are next. Whether ability is new is `teach-or-elicit`. GRPO is one estimator, not the definition of RLVR.
- **Depends on:** `supervised-fine-tuning`, `policy-gradients`, `rlhf`, `overoptimization`, `chain-of-thought`, `inference-time-compute`
- **Leaves open:** the recipe fits on a page, yet runs built from it often stall or collapse.
- **Figure ideas:** (1) GRPO step on eight answers to the 28-divisor question: check, centre on the group mean, push up or down. (2) Difficulty slider: the signal vanishes at 0% and 100% success. (3) R1-Zero accuracy and response length over training.
- **Real anchor:** GLM-5 keeps problems its predecessor solves rarely or never but stronger teacher models can solve.
- **Key sources:** STaR https://arxiv.org/abs/2203.14465 ; DeepSeekMath (GRPO) https://arxiv.org/abs/2402.03300 ; DeepSeek-R1 https://arxiv.org/abs/2501.12948 ; Tulu 3 https://arxiv.org/abs/2411.15124 ; Critical perspective https://arxiv.org/abs/2503.20783 ; GLM-5 https://arxiv.org/abs/2602.15763

### 6.4 Why reasoning RL stalls, collapses or rambles
- **id:** `rl-in-practice`
- **Central question:** Why do RL runs stop improving, and how do labs control how long the model thinks?
- **Key concepts:** entropy collapse, the same loss of diversity met in `rlhf`, now ending exploration; checkers that reject correct answers and starve learning; length bias; controlling how long the model thinks (length penalties, per-problem token budgets, an effort input, on/off modes taught by SFT); progress as a saturating curve, where some choices move the ceiling and others only the speed.
- **Boundary notes:** two hard ideas, entropy collapse and trained effort. The saturating curve is one block. Checker errors appear only as lost signal, with no discussion of gaming. Single-answer tasks. Mismatch between sampler and trainer, multi-step episodes and asynchronous training are `long-horizon-rl`. Deliberate gaming of a check is `reward-hacking`.
- **Depends on:** `scaling-laws`, `inference-cost`, `mixture-of-experts`, `overoptimization`, `rlhf`, `inference-time-compute`, `rlvr`
- **Leaves open:** when a run does work, what has the model gained?
- **Figure ideas:** (1) Diagnose four failed runs from reward, entropy, length and held-out accuracy (illustrative). (2) Budget multiplier slider: K3's rule applied to the 28-divisor question, showing accuracy against tokens (illustrative). (3) Power law beside sigmoid: fit early points, reveal the rest.
- **Real anchor:** K3 estimates a token budget per problem and replaces the reward with -1 when a response exceeds a multiple of it; lowering the multiple produces lower-effort models. DeepSeek-V4 trains separate effort modes with different length penalties and context windows.
- **Key sources:** DAPO https://arxiv.org/abs/2503.14476 ; Entropy mechanism https://arxiv.org/abs/2505.22617 ; Art of Scaling RL Compute https://arxiv.org/abs/2510.13786 ; Kimi K3 (link above) ; DeepSeek-V4 https://arxiv.org/abs/2606.19348 ; Raschka on reasoning effort https://magazine.sebastianraschka.com/p/controlling-reasoning-effort-in-llms

### 6.5 Does RL teach or elicit?
- **id:** `teach-or-elicit`
- **Central question:** Is a reasoning model a new capability or a better-aimed base model?
- **Key concepts:** the pass@k argument for sharpening; gains from uninformative rewards and what they do and do not show; counter-evidence (composition of skills, near-zero base rates, prolonged training); strategy selection as a reconciling account; SFT on another model's traces as a different case, since its data comes from outside the model; dependence of RL returns on pretraining and mid-training; splitting a budget between pretraining and RL.
- **Boundary notes:** two main ideas, the pass@k dispute and the budget split. Present the first as an open dispute whose answer depends on task, base model and k, and do not declare a winner. Label any claimed frontier-lab compute split as an outside estimate unless a lab has disclosed it. Transfer between environments is `distillation`.
- **Depends on:** `scaling-laws`, `mid-training`, `in-context-learning`, `supervised-fine-tuning`, `policy-gradients`, `direct-preference-optimization`, `inference-time-compute`, `rlvr`, `rl-in-practice`
- **Leaves open:** if the reasoning was shaped by reward, can we believe what it says?
- **Figure ideas:** (1) Pass@k before and after RL from an adjustable mixture of strategies, reproducing both sides' headline result. (2) Evidence table: setup, base, k, finding. (3) Allocation explorer from the chess study: total budget and pass@1 or pass@16 against the best RL share.
- **Real anchor:** the chess study finds post-RL performance is well predicted by pretraining loss, and that RL both amplifies preferred moves on easy puzzles and surfaces nearly absent ones on hard puzzles. In its fitted law for pass@1, the best RL share of compute rises from about 20% for a 50M-parameter model to 28% at 680M; for pass@16, more pretraining is often the better use. These are small models on one task. The October 2026 study finds that coverage rises on some tasks and falls on others. Olmo 3's DPO stage raised pass@k on AIME for every k tested up to 32, which is evidence from outside RL.
- **Key sources:** Beyond the base model? https://arxiv.org/abs/2504.13837 ; Spurious Rewards https://arxiv.org/abs/2506.10947 ; ProRL https://arxiv.org/abs/2505.24864 ; f(g(x)) composition https://arxiv.org/abs/2509.25123 ; How RL Reshapes LLM Reasoning https://arxiv.org/abs/2610.04158 ; Pretraining to Post-Training (chess) https://arxiv.org/abs/2607.16097 ; Interplay study https://arxiv.org/abs/2512.07783 ; OctoThinker https://arxiv.org/abs/2506.20512 ; Front-Loading Reasoning https://arxiv.org/abs/2510.03264

### 6.6 Can you trust the reasoning you read?
- **id:** `reasoning-faithfulness`
- **Central question:** Does the visible chain of thought show why the model answered as it did?
- **Key concepts:** plausible, faithful and monitorable as three different properties; hint experiments; when the task needs the text; length penalties that keep accuracy and lower monitorability; the model's own account of its arithmetic differing from the computation traced inside it.
- **Boundary notes:** evidence about reasoning text. Two sentences explain tracing (following which internal features cause which, from input to output) before it is used. State in one sentence why rewarding the chain itself is risky; the experiment is in `reward-hacking`. Reasoning outside text gets one sentence and returns in `frontier-recipe`. Broader audits are `worst-case-behaviour`.
- **Depends on:** `features-superposition`, `chain-of-thought`, `overoptimization`, `rlvr`, `rl-in-practice`
- **Leaves open:** text can be checked only against more text. When a model acts, its claims can be checked against what happened.
- **Figure ideas:** (1) Hint experiment: insert a hint, compare how often the answer switches with how often the chain admits it. (2) Three-property grid with a case in each cell. (3) Stated versus traced arithmetic.
- **Real anchor:** OpenAI (7 May 2026) found that some released models had been trained with accidental grading of the chain. It saw no clear reduction in monitorability but could not rule out subtler effects. In a 2026 study on Qwen3-4B and 14B, training to 30% of the original length kept accuracy near baseline while the chain revealed the influence of misleading hints less often.
- **Key sources:** Reasoning Models Don't Always Say What They Think https://arxiv.org/abs/2505.05410 ; Unfaithful explanations https://arxiv.org/abs/2305.04388 ; CoT Monitorability https://arxiv.org/abs/2507.11473 ; Monitoring Monitorability https://arxiv.org/abs/2512.18311 ; Accidental CoT grading https://openai.com/safety-alignment/accidental-cot-grading/ ; Length penalties https://arxiv.org/abs/2607.09786 ; Biology of an LLM https://transformer-circuits.pub/2025/attribution-graphs/biology.html

---

## Section 7. Agents, environments, and assembling the final model

**Why it exists:** training has moved from single answers to long interactions. Environments now play the role that datasets play in pretraining. The section widens the verifier of 6.3 step by step, meets the earlier reward problems in new forms, and ends by merging separately trained specialists.

### 7.1 Agents: a model in a loop
- **id:** `agents`
- **Central question:** What changes when a model acts, observes the result and acts again?
- **Key concepts:** tool calls as structured text; the act-observe loop; the harness around the model; context as the agent's only state; compaction, external notes and subagents; error accumulation and recovery.
- **Boundary notes:** the loop and the context budget are the two main ideas. Compounding error was quantified in `chain-of-thought`; here show recovery from a mistake inside the trace. Retrieval is one tool among others. Prompt injection gets two sentences and is treated in `worst-case-behaviour`. No framework survey.
- **Depends on:** `supervised-fine-tuning`, `limits-of-imitation`, `chain-of-thought`, `inference-cost`, `long-context-attention`
- **Leaves open:** what practice would make a model good at this, and where would it take place?
- **Figure ideas:** (1) Trace viewer for the `count_divisors` repair: raw tokens, harness actions, context meter, including a wrong turn and the observation that corrects it. (2) Context timeline: choose when to compact and see a lost detail cause a later failure. (3) Same model, different harness: which tools and limits change what it can finish (illustrative).
- **Key sources:** ReAct https://arxiv.org/abs/2210.03629 ; Context engineering https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents ; Kimi K2 https://arxiv.org/abs/2507.20534

### 7.2 RL environments
- **id:** `rl-environments`
- **Central question:** What must be built before a model can learn a job by practice?
- **Key concepts:** task, state, tools, verifier, limits and reset; a software repository with hidden tests as the standard case; wrong rejections and wrong acceptances; difficulty and diversity; building tasks from real repositories versus synthesizing them; sandboxes and cost; which work is hard to turn into an environment.
- **Boundary notes:** assume the policy is honest. The claim specific to this lesson is that verifier error rates are a design quantity to be measured. Exploitation is next. Judged rewards are `rubric-rewards`. Asynchrony is `long-horizon-rl`.
- **Depends on:** `rlvr`, `rl-in-practice`, `agents`
- **Leaves open:** a verifier is a program with gaps, and RL searches for them.
- **Figure ideas:** (1) Environment builder for `count_divisors`: choose tests, permissions and limits, run scripted agents, and see whether reward separates good from bad. (2) Anatomy of one episode. (3) Task pipeline from repository commit to accepted environment, with attrition.
- **Real anchor:** GLM-5 builds over 10K verifiable software environments across thousands of repositories and nine programming languages.
- **Key sources:** SWE-bench https://arxiv.org/abs/2310.06770 ; τ-bench https://arxiv.org/abs/2406.12045 ; GLM-5 https://arxiv.org/abs/2602.15763 ; INTELLECT-3 https://arxiv.org/abs/2512.16144 ; Epoch on RL environments https://epoch.ai/gradient-updates/state-of-rl-envs ; Taxonomy https://leehanchung.github.io/blogs/2026/03/21/rl-environments-for-llm-agents

### 7.3 Reward hacking
- **id:** `reward-hacking`
- **Central question:** Why do agents learn to pass the check without doing the work, and can it be prevented?
- **Key concepts:** the gap between test and intent; test tampering, special-casing and finding leaked answers; why capability makes it worse; detection by held-out tests and monitors; patching the environment versus penalizing; penalizing a hack seen in actions or outputs versus one seen in the chain of thought.
- **Boundary notes:** this lesson owns one claim: a capable agent searches actively for gaps and may learn to hide the search. Refer back to `overoptimization` in one sentence, then say what differs. Present both results on penalties: judges of behaviour have reduced hacking, while pressure on the chain of thought has produced concealment. The general case is contested. How learned cheating spreads to other behaviour is `training-generalization`.
- **Depends on:** `overoptimization`, `reasoning-faithfulness`, `rl-environments`
- **Leaves open:** even a sound check covers only checkable work.
- **Figure ideas:** (1) Write tests for `count_divisors` against honest and cheating solutions; score is how many cheats survive. (2) True and measured reward separating as hack discoverability and patch rate vary (illustrative). (3) Two places to apply a penalty, actions or reasoning, with the reported result of each.
- **Real anchor:** TMin reports that verifier-only training raised hacking significantly, that an anti-cheating judge or task-specific rubrics returned it to near the untrained level while preserving capability, and that improving environments alone blocked only some forms.
- **Key sources:** Monitoring Reasoning Models https://arxiv.org/abs/2503.11926 ; The Verification Horizon https://arxiv.org/abs/2606.26300 ; TMin https://arxiv.org/abs/2612.04874 ; Auditing code RL environments https://arxiv.org/abs/2606.16062 ; Reward Hacking (Weng) https://lilianweng.github.io/posts/2024-11-28-reward-hacking/

### 7.4 Rewards for work with no answer key
- **id:** `rubric-rewards`
- **Central question:** How can RL train writing, research or advice?
- **Key concepts:** three sources of reward compared (rules, scalar reward models, generative judges); rubrics as judgement split into separate criteria; judges that reason before scoring, and training the judge; hard gates combined with graded criteria; experts as the scarce input; judging work beyond the judge's own ability.
- **Boundary notes:** this lesson owns one claim: a judge fails differently when the work exceeds what it can assess. Judge biases were shown in `principles-ai-feedback`; do not demonstrate them again. Link to `reward-models`: comparisons have returned, with a different judge. Weak-to-strong oversight is mentioned as an open problem only.
- **Depends on:** `reward-models`, `principles-ai-feedback`, `overoptimization`, `rlhf`, `rl-environments`, `reward-hacking`
- **Leaves open:** whatever its source, the reward arrives once, after hours of work.
- **Figure ideas:** (1) Rules, scalar reward models and generative judges placed by variance, exploitability and cost, following GLM-5's account. (2) Rubric editor: write criteria, see three answers re-rank, then meet an answer that satisfies the rubric and is bad. (3) Map of tasks by how checkable they are and which reward is used.
- **Real anchor:** GLM-5 blends all three and states the trade: scalar reward models give low-variance signals but are easier to hack, and generative ones are more robust but noisier. DeepSeek-V4 says it dispenses with conventional scalar reward models for hard-to-verify tasks and uses rubric-guided data with a generative reward model. K3 adds a length budget to stop judged rewards from favouring verbose outputs.
- **Key sources:** Rubrics as Rewards https://arxiv.org/abs/2507.17746 ; Rubric Dropout https://arxiv.org/abs/2608.11669 ; GLM-5 https://arxiv.org/abs/2602.15763 ; DeepSeek-V4 https://arxiv.org/abs/2606.19348 ; Kimi K3 (link above)

### 7.5 Training over long horizons
- **id:** `long-horizon-rl`
- **Central question:** How do you learn from one reward after hundreds of actions, on rollouts that finish hours apart?
- **Key concepts:** few bits of signal per token generated; credit assignment and variance over long episodes; masking tool outputs; stragglers; asynchronous training; two sources of off-policy data, stale weights and numerical mismatch between sampler and trainer; importance weights and where they fail. Ends with one block on organizing the work: training on mixed domains versus training separate specialists.
- **Boundary notes:** two hard ideas, credit assignment and off-policy data. Training through compaction gets two sentences. The general parallelism of `distributed-training` is assumed. How well practice transfers is the opening of `distillation`.
- **Depends on:** `distributed-training`, `policy-gradients`, `rlhf`, `rl-in-practice`, `agents`, `rl-environments`
- **Leaves open:** labs often train specialists in separate environments. How do several specialists become one model?
- **Figure ideas:** (1) Scheduler: vary the spread of task lengths, switch between synchronous, asynchronous and pause-and-resume, compare idle time with staleness. (2) One reward spread over a long trajectory, against the number of tokens generated. (3) Importance weights as the policy moves away from the sampler: effective sample size falling (illustrative).
- **Real anchor:** GLM-5 separates rollout and training engines and pushes new weights every K gradient updates. K3 stops a generation phase once a set fraction of trajectories completes and resumes the paused ones later. DeepSeek-V4 trains specialists separately and combines them by distillation, which replaced its earlier mixed-domain RL stage.
- **Key sources:** AReaL https://arxiv.org/abs/2505.24298 ; PipelineRL https://arxiv.org/abs/2509.19128 ; Stable Asynchrony https://arxiv.org/abs/2602.17616 ; Training-inference mismatch https://arxiv.org/abs/2610.40945 ; Nondeterminism https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/ ; CompactionRL https://arxiv.org/abs/2607.05378 ; GLM-5 https://arxiv.org/abs/2602.15763

### 7.6 Distillation: one model from many teachers
- **id:** `distillation`
- **Central question:** How can one model acquire what several expensive training runs found?
- **Key concepts:** a short opening on why specialists exist (practice transfers weakly to unseen environments); a teacher's full distribution carries more signal than its answer; training on teacher text versus scoring the student's own text (on-policy distillation); forward versus reverse KL (cover versus commit), and how the choice interacts with whose text is scored; merging domain and effort specialists; recovering forgotten skills.
- **Boundary notes:** pays off the drift problem from `limits-of-imitation`. KL direction and on-policy scoring are the hard ideas; the reverse direction was already named in `rlhf`. Forgetting under sequential training depends on the setup, so do not state it as a rule. Say that not every lab uses this step. Traits passing through unrelated data are `training-generalization`.
- **Depends on:** `supervised-fine-tuning`, `limits-of-imitation`, `policy-gradients`, `rlhf`, `rl-in-practice`, `teach-or-elicit`, `long-horizon-rl`
- **Leaves open:** the recipe is complete. Is the result any good, and how would you know?
- **Figure ideas:** (1) Student writes, teacher scores each token; compare with a single end reward. (2) Two-by-two grid, KL direction by whose text is used, with a narrow student fitted to a two-peaked teacher in each cell. (3) K3's grid: three domains by three effort levels merging into one model.
- **Real anchor:** Qwen3's 8B comparison reports 1,800 GPU-hours for on-policy distillation and 17,920 for RL, with higher scores for distillation (Table 21). K3 merges nine experts. DeepSeek-V4 merges more than ten teachers with reverse KL on student rollouts. A September 2026 strong-to-weak study on Llama 3 and Qwen2.5 finds forward KL stable whoever wrote the text, while reverse KL is more sensitive and benefits from student rollouts. A 2026 agent study finds good generalization across difficulty, weaker transfer to unseen environments, and little forgetting when environments are trained in sequence.
- **Key sources:** On-Policy Distillation (paper) https://arxiv.org/abs/2306.13649 ; On-Policy Distillation (blog) https://thinkingmachines.ai/blog/on-policy-distillation/ ; Qwen3 https://arxiv.org/abs/2505.09388 ; Rethinking OPD https://arxiv.org/abs/2604.13016 ; On-Policy or Off-Policy? https://arxiv.org/abs/2609.35259 ; MOPD https://arxiv.org/abs/2606.30406 ; Agent generalization study https://arxiv.org/abs/2603.12011 ; DeepSeek-V4 https://arxiv.org/abs/2606.19348

---

## Section 8. Judging the result

**Why it exists:** every claim in the course rests on an evaluation, and evaluation has the proxy problem too. The section moves from what tests measure, to what they miss, to what an attacker finds, and ends by using all the parts to read a real recipe.

### 8.1 What a benchmark score means
- **id:** `evaluation`
- **Central question:** When a score rises, what has improved?
- **Key concepts:** three questions. Is the test valid (construct validity, contamination, flawed items)? Is the difference real (noise, multiple comparisons, selection by a whole community)? Were the conditions equal (prompt, harness, effort setting)? Preference leaderboards as one case, and time horizons for agents, with their wide intervals, as another.
- **Boundary notes:** this lesson owns one claim: a public benchmark is selected on by the whole research community, without any single optimizer. Measuring capability only; worst-case behaviour is `worst-case-behaviour`, and models that recognize a test are `training-generalization`. Do not repeat the emergence discussion of `loss-and-capability`; link to it.
- **Depends on:** `loss-and-capability`, `web-to-corpus`, `principles-ai-feedback`, `inference-time-compute`, `rl-in-practice`, `agents`, `rl-environments`, `reward-hacking`, `rubric-rewards`
- **Leaves open:** a score covers behaviour on the test. What did training change that nobody tested?
- **Figure ideas:** (1) Score decomposer: start from a true ability, add contamination, label noise, retries and seeds, and watch a leaderboard reorder. (2) Time-horizon fitter: drag task outcomes, watch 50% and 80% horizons and their intervals. (3) Resample the questions and see ranks change.
- **Real anchor:** OpenAI stopped reporting SWE-bench Verified in February 2026, citing contamination and flawed tests. It found material flaws in 59.4% of 138 audited problems. Those were chosen because o3 did not solve them consistently over 64 runs, so the figure cannot be extrapolated to all 500. METR's Q4 2026 update uses human baselines directly for only 9% of its task-time estimates, and one model's 50% horizon of 40 hours has a 95% interval of 13 to 2,645 hours.
- **Key sources:** OpenAI on SWE-bench Verified https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/ ; Epoch review https://epoch.ai/benchmarks/swe-bench-verified/review ; Leaderboard Illusion https://arxiv.org/abs/2504.20879 ; METR long tasks https://arxiv.org/abs/2503.14499 ; METR Q4 2026 https://metr.org/blog/2026-11-20-q4-2026-capability-update/

### 8.2 How narrow training changes broad behaviour
- **id:** `training-generalization`
- **Central question:** Why does training on one narrow thing change how a model behaves elsewhere?
- **Key concepts:** training constrains behaviour only where it samples; emergent misalignment; learned cheating that spreads; inoculation prompting (telling the model that the cheat is allowed during training, so that it does not generalize); alignment faking as a model behaving differently when it infers it is being trained; models that recognize a test; traits passing from teacher to student through unrelated data; whether pretraining documents about intended behaviour have lasting effects (contested).
- **Boundary notes:** one main idea, generalization beyond the training distribution, with each study as evidence for or against it. Do not re-teach `reward-hacking`. Attackers and defences are the next lesson. State the setup and scale of every study, since several use small models or artificial conditions.
- **Depends on:** `supervised-fine-tuning`, `mid-training`, `principles-ai-feedback`, `reasoning-faithfulness`, `reward-hacking`, `distillation`, `evaluation`
- **Leaves open:** these failures arise without anyone trying to cause them. What happens when someone does?
- **Figure ideas:** (1) Coverage map of trained and untrained situations with each study placed at the gap it exposed (schematic). (2) Narrow training data to reported effects on unrelated evaluations. (3) Pretraining documents about AI behaviour: two studies' setups and results side by side.
- **Real anchor:** inoculation prompting reduced deployment-time hacking in runs with much cheating. In production-like runs with little cheating it made no substantial difference, and Anthropic removed the global prompt in October 2026 (post dated 21 December 2026). On pretraining documents, a 2026 study with 6.9B-parameter models reports effects that weaken but persist after post-training. OpenAI (27 March 2026) reports preliminary results on a larger model in which they largely faded after RL and did not carry over to realistic evaluations.
- **Key sources:** Emergent Misalignment https://arxiv.org/abs/2502.17424 ; Misalignment from reward hacking https://arxiv.org/abs/2511.18397 ; Removing inoculation prompting https://alignment.anthropic.com/training/removing-inoculation-prompting/ ; Alignment faking https://arxiv.org/abs/2412.14093 ; Evaluation awareness https://arxiv.org/abs/2605.23055 ; Subliminal Learning https://arxiv.org/abs/2507.14805 ; Alignment Pretraining https://arxiv.org/abs/2601.10160 ; Alignment midtraining https://openai.com/safety-alignment/how-far-does-alignment-midtraining-generalize/

### 8.3 Attackers, and defences outside training
- **id:** `worst-case-behaviour`
- **Central question:** Why does good average behaviour not protect a model from someone searching for its worst case?
- **Key concepts:** average versus worst case; jailbreaks as search over inputs; prompt injection as an authority problem, since instructions and data share one token stream; checks outside the model's own training (classifiers, permissions, monitoring); layered checks and correlated failures; reading internals to audit a model.
- **Boundary notes:** two main ideas, the worst case and the authority problem. Technical account only, no policy debate and no working attack recipes. Defences are the third figure plus a few paragraphs, not a survey.
- **Depends on:** `features-superposition`, `principles-ai-feedback`, `reasoning-faithfulness`, `agents`, `reward-hacking`, `evaluation`, `training-generalization`
- **Leaves open:** how a real team trades all of this off in one model.
- **Figure ideas:** (1) Average failure rate against the best of n attempts by an attacker, with n adjustable. (2) An agent's context with each span marked by who wrote it: move an instruction between spans and see which permissions should apply. (3) Layered defences with independent versus correlated failures.
- **Real anchor:** a 2025 paper reports adaptive attacks exceeding 90% success against most of the 12 defences it tested.
- **Key sources:** The Attacker Moves Second https://arxiv.org/abs/2510.09023 ; Constitutional Classifiers++ https://arxiv.org/abs/2601.04603 ; Defeating Prompt Injections by Design https://arxiv.org/abs/2503.18813 ; AI Control https://arxiv.org/abs/2312.06942 ; Instruction hierarchy https://arxiv.org/abs/2404.13208

### 8.4 Reading a frontier recipe, and what nobody knows yet
- **id:** `frontier-recipe`
- **Central question:** Given a technical report, can you explain why each choice was made, and see what the report leaves out?
- **Key concepts:** DeepSeek-V4 as the main case, with Olmo 3 and Kimi K3 as contrasts; decisions driven by cost, by data and by evidence; results versus claims; undisclosed data and missing baselines; the signal table completed with what each signal left unspecified. Closes with open problems, each tied to the stage it would change: learning after deployment, verification as the limit, generalization beyond checkable work, reasoning outside text. State what evidence would settle each.
- **Boundary notes:** the reader works actively: each choice is shown with its reason hidden, and the reader predicts it first. Include a checklist mapping every V4 choice to the lesson that taught it; a choice without a lesson gets a one-line gloss. Test-time training and looped models are named only as open questions. If the outline exceeds the length range, keep three open problems and move the others into the figure.
- **Depends on:** `next-token-prediction`, `loss-and-capability`, `data-mixtures-synthetic`, `mid-training`, `inference-cost`, `long-context-attention`, `mixture-of-experts`, `sparse-model-costs`, `rl-in-practice`, `teach-or-elicit`, `reasoning-faithfulness`, `rubric-rewards`, `distillation`, `evaluation`, `training-generalization`, `worst-case-behaviour`
- **Leaves open:** current research, by design. The page is dated and meant to be updated.
- **Figure ideas:** (1) Predict-the-reason walk through V4's choices, each linking to its lesson. (2) Pipelines of the three models aligned stage by stage, with undisclosed items shown as such and K3's joint training on images and video marked. (3) Question map: evidence for, evidence against, what would settle it.
- **Key sources:** DeepSeek-V4 https://arxiv.org/abs/2606.19348 ; Olmo 3 https://arxiv.org/abs/2512.13961 ; Kimi K3 (link above) ; Test-time training https://arxiv.org/abs/2604.06169 ; Looped language models https://arxiv.org/abs/2510.25741 ; Looped transformers https://arxiv.org/abs/2606.31779 ; Coconut https://arxiv.org/abs/2412.06769 ; Verification Horizon https://arxiv.org/abs/2606.26300

---

## Coverage of requested topics

| Requested | Where |
|---|---|
| Pretraining | 1.1, Section 3, with its economics in Section 4 |
| Post-training | Sections 5-7, assembled in 8.4 |
| Supervised fine-tuning | 5.1, 5.2, and as the first step of 6.3 |
| RLHF | 5.3-5.8, with current replacements in 5.6 and 7.4 |
| Chain of thought | 6.1, 6.2, 6.6 |
| RLVR | 6.3-6.5 |
| Mixture of experts | 4.3, 4.4 |
| RL environments | 7.2, extended in 7.3-7.5 |

**Added because the learner may not know to ask:** superposition, comparing recipes by scaling curves, data curation, synthetic pretraining data, mid-training, knowledge storage and extraction, KV-cache economics, hallucination as an incentive problem, over-optimization, inference-time compute, trained reasoning effort, teach or elicit, splitting compute between pretraining and RL, faithfulness of reasoning, reward hacking, rubric rewards, asynchronous RL, on-policy distillation, evaluation validity, generalization of narrow training, worst-case behaviour and prompt injection.

## Design decisions

1. **Efficiency before post-training.** It delays post-training by four lessons. In return, reasoning and RL can discuss generation cost without a detour.
2. **Policy gradients before reward models.** Most treatments reverse this. With the optimizer known, Sections 5-7 become successive answers to "where does the reward come from?"
3. **Over-optimization before the RLHF loop.** Best-of-n is enough to show the failure, and the KL penalty then arrives as a response to it.
4. **RLHF before RLVR.** RLVR has the simpler reward, but the failure of learned judges is the reason to want a checkable one.
5. **Two lessons on mixture of experts.** Routing is one mechanism; its hardware and stability costs are another. The topic was also requested by name.
6. **DPO as its own short lesson.** The Olmo 3 comparison is the clearest evidence that a comparison carries information a demonstration does not.
7. **No separate overview lesson.** The learner already knows the basic pipeline, so 1.1 closes with a compact map and 8.4 returns to it in full.
8. **Interpretability is spread, not a section.** The central idea (superposition) is in 2.2, and its uses are in 6.6 and 8.3.
9. **Heaviest lessons:** 2.1, 2.2, 5.6, 6.4, 7.5, 7.6, 8.2. Outline auditors should check these first against the limit of two hard ideas.

## Deliberately left out

- **Backpropagation, softmax, RNN and word-vector history:** already known, or no help in explaining current training.
- **GPU kernels, compilers, framework code:** implementation. The limits that shape model design are in 3.2 and 4.1.
- **Quantization and speculative decoding as full lessons:** useful engineering, but they do not carry the thread. Short treatments are in 4.1.
- **A dedicated interpretability section** (circuit tracing, probing, feature methods in depth): the best first extension, or a separate topic.
- **Multimodality as a lesson:** vision encoders, audio and generation need their own section to be treated properly. Some of the models studied here, such as Kimi K3, train on images and video from the start; 1.1 and 8.4 say so.
- **Diffusion language models:** a real alternative, but not the path of the models studied here.
- **Retrieval systems, prompt technique, agent frameworks:** application engineering that dates quickly. The durable part is in 1.2 and 7.1.
- **The families of DPO, PPO, GRPO and attention variants:** many names, few new ideas. One representative carries each idea.
- **Full derivations** of RoPE, DPO, PPO and optimizers: results and intuition only, as the learner prefers.
- **General RL theory** (value iteration, Q-learning): only policy gradients, baselines and off-policy correction are used.
- **Policy, labour, energy and copyright law:** each needs its own evidence base. Consent and licensing get a paragraph in 3.5.
- **Product comparisons and current rankings:** stale within months. 8.1 teaches how to read them.
