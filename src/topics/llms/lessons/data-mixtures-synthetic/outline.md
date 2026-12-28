# Outline: Mixing data, and manufacturing it (`data-mixtures-synthetic`)

**Central question:** What do you train on when good text runs short?
**Two hard ideas:** what repeated and rewritten text is worth; why a model's own output cannot replace real data. Sources opened 2026-12-28.

## After this lesson the reader can explain
1. How much a second, fifth or fortieth pass over the same text adds.
2. Why rewriting a real document can beat repeating it, though it adds no facts.
3. Where information enters in rephrasing and in generating from nothing.
4. How labs set proportions between web, code, maths and languages.
5. When model-written data leads to collapse, and why keeping real data changes the outcome.

## Opening
Lesson 3.5 ended with a small pool of good text. Lesson 3.3 says a bigger budget wants more tokens. DCLM's best web filter keeps one document in ten. A lab has four options: accept worse text, repeat the good text, rewrite it, or have a model write new text. Each has a measured price. Take them in that order.

## Sequence (about 2,100 words)

### 1. The second reading is nearly free, the fortieth nearly worthless (380 words, first hard idea)
- **Point:** repetition decays smoothly, so it has a usable range.
- **Reasoning:** Muennighoff et al. trained about 400 models and extended the law of 3.3: replace D by effective tokens $U\,(1 + R^*(1 - e^{-R/R^*}))$, with U unique tokens, R repeats and $R^* \approx 15.4$. In words: each further pass is worth a fixed fraction of the one before. Computed: 4 passes are worth 3.7 fresh corpora, 10 worth 7.8, 40 worth 15.2; the ceiling is 16.4. Their headline: up to 4 passes is almost as good as new data, and at about 40 more repeating is worthless.
- **Caveats:** fitted on models up to about 9B parameters and corpora far smaller than today's; larger models memorize faster. Bridge to 3.5: this allows repeating the best data by a small factor. Olmo 3 caps web upsampling at 7.
- **Source:** https://arxiv.org/abs/2305.16264
- **Figure 2** here.

### 2. Say it again differently (580 words)
- **Point:** rewriting keeps the facts and changes the form, and form is part of what a model learns from.
- **Reasoning:**
  1. Have an existing model rewrite a page as question-and-answer, a table, a tutorial or a worked problem. (This requires a model that follows instructions; link forward to `supervised-fine-tuning`.)
  2. K2's controlled test, on an early checkpoint and the same source facts: 10 passes of the raw text gave 23.76% on SimpleQA, a test of short factual questions; one rewrite, 10 passes, 27.39; ten rewrites, one pass each, 28.94. Rewriting beats repetition at equal volume. In the production run each corpus was rewritten at most twice, so ten is a test condition and not the recipe. Why form affects later recall is 3.8's subject.
  3. A 2026 study generated over a trillion tokens to compare choices. Its unit: a 1.2B model trained on 21B tokens, half rewritten and half real text, scored from 0 to 100 as an average over 12 small benchmarks in six groups. All scores are low, and the differences are what matters. A strong filtered web corpus (DCLM) scores 13.77. Rewriting as maths problems gives 15.31, table 14.83, FAQ 14.45, tutorial 14.30; encyclopaedia-style restatement 13.14, *below* plain web text. A writer model larger than about 1B parameters added little; a separate study found the same flattening above 3B.
  4. The average hides a trade. For the maths format, SQuAD v2 (find the answer in a passage) rose from 42.6 to 53.8 and ARC (school science) from 15.3 to 20.7, while HellaSwag (everyday scenes) fell from 9.3 to 7.7 and PIQA (physical common sense) from 7.4 to 6.1. The formats that gain look like the tests that reward them, which is 3.5's circle again. The authors make the same distinction.
  5. Rewriting improves weak pages without making them the best choice: good web text half and half with rewritten low-quality text scored 12.99, against 11.82 for that good text alone and 8.83 for the raw low-quality text, but DCLM's plain text is still ahead at 13.77.
- **Costs:** every format did worse without real text mixed in, mostly on the commonsense tests. A rewriter can also introduce errors: K2 checks each rewrite against its source.
- **Sources:** K2 Table 1 https://arxiv.org/abs/2507.20534 ; systematic study https://arxiv.org/abs/2604.13977 ; BeyondWeb https://arxiv.org/abs/2508.10975
- **Figure 1** (signature) here. **Check prompt 1** before it.

### 3. Writing from nothing (260 words)
- **Point:** a generator can only pass on what its weights hold.
- **Reasoning:** asked for a textbook chapter from a topic name, the model supplies content, style and mistakes. This moves knowledge between models, compactly, but the source of new facts is the generator's own training. In BeyondWeb's comparison, short summaries of web pages nearly matched an elaborate generated-textbook set, at far lower cost. In the 2026 study two generated sets, evaluated as published, scored 10.33 and 10.03, below every filtered web corpus tested except the deliberately low-quality one. Generation makes sense where content can be *checked or computed*: programs, arithmetic, templated legal questions. There the new information comes from the checker. Point to 6.3 without naming it.
- Say plainly: neither route adds facts about the world beyond the source or the writer.

### 4. Proportions are chosen by experiment (330 words)
- **Point:** the mixture is a set of dials, each buying some abilities at the expense of others.
- **Reasoning:** Olmo 3 trains a swarm of small models on random mixtures, fits a regression from proportions to each task's bits per byte, and optimizes under caps on repetition. K3 sets sampling rates by ablations on small models. Nemotron 3 Ultra discloses its first-phase mixture: 14.0% code, 6.4% maths, 5.0% other languages, about a third rewritten web text (22.4% + 10.3%), about 15% instruction-style data. Why not the natural proportions? The web is short of code and maths relative to what users want. Every share given to one domain is taken from another; and a small language fills its share only by repeating (section 1).
- **Sources:** Olmo 3 section 3.4.4; K3 section 3.1; Nemotron Figure 4a
- **Figure 3** here.

### 5. When models feed on models (430 words, second hard idea)
- **Point:** collapse begins with rare things, which a finite sample can miss and a chain of samples cannot recover.
- **Reasoning:** each generation is a finite sample from the last. A pattern with probability 1 in 5,000 may miss the sample; if the next model sees only that sample, it is gone for good. Repeat, and the tails vanish first. This is drift, and needs no bias in the model; imperfect fitting adds to it. The simulation: 100 kinds, 1,000 draws per generation. When each generation replaces the data, about 96 kinds survive the first draw, 72 the fifth, 39 the twentieth.
- **How little real data is enough?** Mix fresh real text into every generation. With 1% about 48 kinds are present at the twentieth generation, with 5% about 68, with 20% about 88, with all real text 96. A small share stops the slide, because a lost kind can return; the rarest kinds need more.
- **Keeping the old data** is the other remedy. In this toy, nothing already present can be lost if the first sample stays in every training set. That follows from the set-up and is not a finding. The finding comes from studies with trained models: replacing data degrades them, while accumulating keeps error bounded, in theory and in experiments on small models.
- **The dispute:** a later theoretical study finds that even 1% synthetic data can stop larger training sets from helping, in a simplified setting. It is not evidence that a filtered web with some machine-written text ruins a model. What labs do: keep real data, filter, use sources as anchors. DeepSeek-V4 removes mass-produced templated pages, citing collapse risk.
- **Sources:** https://arxiv.org/abs/2305.17493 ; https://arxiv.org/abs/2404.01413 ; https://arxiv.org/abs/2410.04840 ; V4 section 4.1 https://arxiv.org/abs/2606.19348
- **Figure 4** here. **Check prompt 2** before it.

### 6. What is not disclosed (120 words)
- V4 states over 32T tokens and categories, not shares. K3 names four domains and no proportions. Open models are where the numbers in this lesson come from; frontier recipes may differ.

## Figures
1. **SIGNATURE. "One page, four ways to use it"** (annotated text with linked chart).
   - Left: a constructed 90-word page on number theory containing the running fact (360 = 2^3 · 3^2 · 5, 24 divisors) and one error-prone detail. Each fact is a coloured underline with an id.
   - Centre: the reader selects *repeat*, *restate*, *question and answer*, *worked problem*, *from a topic name only*. The text changes; underlines follow facts across. Lost facts are listed as "missing", unsupported ones flagged "came from the writer".
   - Right, first: an information ledger (facts kept, facts lost, facts added, distinct wordings).
   - Right, second: what the matching strategy did in the 2026 study, as a small dot chart of three groups with the DCLM web text marked in each: knowledge, reading, everyday common sense. Group means of the printed tests (derived): DCLM 14.0, 29.6, 6.9; encyclopaedia-style 16.5, 28.6, 5.6; FAQ 17.9, 33.3, 5.5; maths 17.6, 34.9, 5.6; generated set (Cosmopedia) 10.4, 25.6, 4.4. Print the study's overall average in words beneath (13.77; 13.14; 14.45; 15.31; 10.33). Repeat has no entry in that study: show K2's three-bar comparison in its place.
   - *Status:* texts constructed (label), ledger computed from the ids, scores sourced from Tables 11-13 with Gemma 3 1B as the writer. State the scale: a 1.2B model, 21B tokens. Rewrites were mixed half and half with real text, the generated set is shown as published. Do not imply that the scores belong to this page.
   - *Controls:* strategy (primary); number of rewrites 1-10 (adds wordings, not facts). *Initial state:* question and answer.
   - *Notice:* rewrites never add a fact. All of them raise the knowledge score and lower common sense; reading rises for questions and problems and falls slightly for restatement.
   - Mobile: three parts stack, ledger as a row of numbers.
2. **"What is the next pass worth?"** (computed curve). Effective corpora against passes, 1 to 100 (log), with the equal-value diagonal. *Changes:* passes; the decay constant (5 to 50) to see sensitivity. Marks at 4 and 40. *Notice:* 16 is a ceiling whatever the compute.
3. **"Filling the tanks"** (spatial allocation, illustrative). Each domain (general web, code, maths, other languages, reference works) is a tank whose size is its supply of unique text. The reader pours a fixed token budget by setting shares; a tank fills once, then overflows into further layers, each paler by the pass-value formula of section 1. A line under each tank gives its effective tokens. *Changes:* shares; total budget. Supply sizes are invented and labelled. Beside it, Nemotron's disclosed mixture as a sourced stacked bar. *Notice:* a small domain takes a rising share gladly until its layers turn pale.
4. **"Twenty generations"** (live simulation, raster). Generations down, 100 kinds across, ordered from common to rare with probabilities proportional to 1/rank; 1,000 draws per generation. A cell is dark once its kind is absent, and stays dark unless fresh real text brings it back. *Primary control:* share of fresh real data in each generation (0 to 100%). *More settings:* sample size; keep all earlier data (labelled "cannot lose anything, by construction"); step or play. Check values, mean over many runs, share 0: 95.7, 88.9, 72.2 (gen 5), 55.4 (gen 10), 39.3 (gen 20). At generation 20: 1%, 48; 2%, 55; 5%, 68; 10%, 79; 20%, 88; 50%, 94; 100%, 96. *Status:* simulated, labelled. *Reader task:* find the smallest share that keeps 80 kinds alive. *Notice:* the common kinds on the left look healthy throughout.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `synthetic-data` | Synthetic data | Training text written by a model and not by a person. |
| `rephrasing` | Rephrasing | Having a model rewrite a real document in another form while keeping its content. |
| `epoch` | Epoch | One full pass over a set of training data. |
| `data-mixture` | Data mixture | The proportions in which kinds of text are sampled during training. |
| `model-collapse` | Model collapse | The loss of rare patterns, then of quality, when models are trained repeatedly on the output of earlier models. |

## Terms and ideas assumed
Quality filter, deduplication (`web-to-corpus`); the data term of the loss (`scaling-laws`); ablation, bits per byte, the names ARC and HellaSwag (`loss-and-capability`).

## Misconceptions
- "Synthetic data adds knowledge." It re-presents what the source or the writer already had, unless a checker or program supplies it.
- "Synthetic data ruins models." That result concerns replacing real data repeatedly.
- "A higher average means better text." The average can rise on reading tests while common sense falls.
- "Data runs out at one pass." A few passes are nearly as good as new text.

## Check prompts
1. Before Figure 1: *Same facts, same number of training tokens: ten passes of one text or one pass of ten rewrites?* The rewrites, 28.94 to 23.76 in K2's test.
2. Before Figure 4: *Which part of a distribution disappears first when each model trains only on the last one's output?* The rare part, because a finite sample misses it.

## Self-test questions
1. Why is the value of repetition bounded? Each pass is worth a constant fraction of the last, a geometric sum.
2. How can a rewrite help without new facts? It changes what the fact must be predicted from, and makes structure explicit.
3. Why might a 1B-parameter writer be good enough? The content comes from the page; the writer only changes the form.
4. Why do generated textbooks risk narrow coverage? Everything comes from one model's distribution.
5. Why does a small share of fresh real text in each generation slow collapse so much? A kind lost from one sample can return in the next.
6. A rewriting format raises a 12-test average by 1.5 points. What do you check before adopting it? Which tests moved, whether they resemble the format, and what fell.
7. Why does real text remain in every successful mixture? Synthetic-only training did worse on all formats tested.

## Contested or unknown
- How serious collapse is for a web filling with machine text. Positions are given in section 5.
- Whether findings from 1-8B models hold at frontier scale.
- Shares of synthetic text in closed models.

## Optional depth
1. *Deeper:* drift as a genetics model: the chance that a rare kind is never lost when data is replaced.

## Hand-off
Throughout, one mixture was used from start to finish. The learning rate of 3.1 is not constant, so the last tokens may count differently from the first. Does order matter?

## Sources
- Scaling Data-Constrained Language Models, Muennighoff et al., 2023, https://arxiv.org/abs/2305.16264
- Kimi K2, 2025, https://arxiv.org/abs/2507.20534
- How Can We Synthesize High-Quality Pretraining Data? A Systematic Study of Prompt Design, Generator Model, and Source Data, Niklaus et al., COLM 2026, https://arxiv.org/abs/2604.13977
- BeyondWeb, DatologyAI, 2025, https://arxiv.org/abs/2508.10975 (company selling data curation; note the interest)
- Rephrasing the Web (WRAP), Maini et al., 2024, https://arxiv.org/abs/2401.16380
- The Curse of Recursion, Shumailov et al., 2023, https://arxiv.org/abs/2305.17493
- Is Model Collapse Inevitable?, Gerstgrasser et al., 2024, https://arxiv.org/abs/2404.01413
- Strong Model Collapse, Dohmatob et al., 2024, https://arxiv.org/abs/2410.04840 (abstract read)
- Olmo 3; Nemotron 3 Ultra https://arxiv.org/abs/2606.15007 ; Kimi K3 https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf ; DeepSeek-V4
