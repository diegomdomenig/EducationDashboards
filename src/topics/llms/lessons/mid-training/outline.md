# Outline: Mid-training: changing the data before the run ends (`mid-training`)

**Central question:** Why change the data near the end of pretraining, before any assistant training?
**Two hard ideas:** late data counts for more; a short last stage is a fixed budget, so what one ability gains another gives up. Sources opened 2026-12-28.

## After this lesson the reader can explain
1. Why 1.8% more tokens can move a maths score by 17 to 18 points, and why that number needs care.
2. How to tell the effect of new data from the effect of a falling learning rate.
3. What goes into a mid-training mixture, and how teams test candidates cheaply.
4. What a mixture gives up when it leans one way, and how to tell a smaller gain from a lost ability.
5. Why averaging the weights of two runs can beat both, and when it did not.

## Opening
Olmo 3 32B had read 5.5T tokens and scored 48.4 on its team's maths average. After 100B more tokens, 1.8% extra, chosen differently, it scored 66.8. A second run from the same checkpoint reached 65.4, and averaging the weights of the two gave 69.7. So one run bought 17 to 18 points, and a second run plus averaging about 3 more. Lesson 3.6 treated the mixture as fixed. Here a small change at the end does what trillions of tokens had not. Something about *when* must matter.

## Sequence (about 2,000 words)

### 1. What the last tokens have that the first did not (380 words, first hard idea)
- **Point:** text seen while the learning rate falls to zero leaves the clearest mark.
- **Reasoning:** three effects, kept apart.
  1. *No later overwriting.* Early updates are followed by trillions of others.
  2. *Settling.* As in 3.1, a falling rate removes jitter, and the weights settle where the current data puts them.
  3. *A trained reader.* A model that knows notation and grammar can learn from a proof; an untrained one cannot.
  The first two follow from the optimizer; the third is plausible and harder to isolate.
- **One caution about the size of the jump:** much of this late text consists of worked maths problems, which resemble the maths tests (3.5's circle), so the 17 points overstate the general gain.
- **Evidence:** MiniCPM decayed one 2.4B model on ordinary data and again with curated and instruction data mixed in; both then received the *same* later training. GSM8K (school word problems): 27.7 against 42.3. MMLU: 44.6 against 50.9. For a 1.2B version, doubling the later training instead (6B to 12B tokens) changed almost nothing (GSM8K 34.2 to 34.4), while mixing curated data into the decay raised six of its seven scores and lowered GSM8K to 31.8. Report the exception.
- **Source:** https://arxiv.org/abs/2404.06395 , Table 1
- **Figure 2** here.

### 2. Separating the data from the schedule (300 words)
- **Point:** any annealing raises scores, so the right baseline is annealing on ordinary web text.
- **Reasoning:** Olmo's "microanneal": continue from a checkpoint for 10B tokens, half candidate data and half web, and compare with 10B of web only. In one such test at 5B, adding worked-reasoning data moved GSM8K from 18.4 to 26.8 and HumanEval (short programs) from 7.9 to 19.5. MMLU went from 55.2 to 53.7. So the data does it, and it has a price. Promising sources then go into full 100B-token trials.
- **Detail for accuracy:** Olmo 3 32B's pretraining ended at a rate of 6.0e-5. Mid-training restarted at 2.07e-4 and fell linearly to zero. The rate was raised first. "Late data at a decaying rate" is right; "the rate only ever falls" is not.
- **Source:** Olmo 3 sections 3.5.1, 3.5.4, Tables 9 and 35. https://arxiv.org/abs/2512.13961
- **Check prompt 1** here.

### 3. What goes into the last stretch (320 words)
- **Point:** dense, structured, often model-written text, still mixed with ordinary pages.
- **Reasoning:** Olmo 3's 100B: about 19% maths, 20% code, 14% question answering, 8% worked solutions, 6% instruction data, and the remaining 32% filtered web and scientific papers, kept to prevent too large a shift from pretraining. Most of the first groups are synthetic. DeepSeek-V4 adds logs of programs and tools being called. Nemotron 3 Ultra makes a gentler switch: 15T tokens biased to diversity, 5T biased to quality, with its decay starting at the same point. (Its team started the decay there after a divergence, 3.1, so the decay came earlier than planned; whether the data switch also moved is not stated.)
- A small finding with a lesson: adding reserved chat tokens to this stage made the base model emit them, and its GSM8K score fell from 49.43 to 0, mostly because answers could no longer be read off. Late data is imitated closely, including its formatting.
- One sentence: base models are also chosen for how well later training works on them (`teach-or-elicit`). One sentence: whether to insert documents about intended behaviour is disputed (`training-generalization`).
- **Sources:** Olmo 3 Table 5; V4 section 4.1 https://arxiv.org/abs/2606.19348 ; Nemotron sections 2.3.6, 2.4 https://arxiv.org/abs/2606.15007
- **Figure 1** (signature) here.

### 4. What the last stretch gives up (430 words, second hard idea)
- **Point:** 100B tokens spent on one thing are not spent on another, and training on new text can also undo what older text taught. These are two different costs.
- **A trade within a fixed budget.** Olmo ran 100B tokens with skewed mixtures. More maths, code and worked solutions, with question answering and instruction data removed but ordinary web text kept: maths 60.8, code 35.6, general questions 65.9. More web and question answering, no maths or code: 27.5, 11.9 and 72.5. The chosen mixture: 57.3, 31.2, 73.1. The trade is lopsided. Extra general data did not raise general scores above the chosen mixture, so the balance costs a few points of maths and code and almost nothing else.
- **What this does not show.** The table has no score from before the stage. A 65.9 beside a 73.1 means less gain than the alternative. It does not show that the model lost something it could do.
- **Forgetting needs a before and an after.** The next stage supplies one. To extend reading range from 8K to 65K tokens, Olmo 3 trained on long documents, for 100B tokens in the 32B model and 50B in the 7B. Maths fell from 69.7 to 61.4 in the 32B and from 59.8 to 54.4 in the 7B, although 66% of the text was still the earlier mixture. General scores held. The mechanism is that gradients from new text do not protect what they never test. The evidence has limits: the stage changed the sequence length as well as the text, and the final 32B model is an average of three checkpoints.
- **Remedies:** keep old data in the mix, limit the length and the rate. Nemotron's long-document stage was 33B tokens at a tiny constant rate, 54% earlier mixture. How position ranges stretch is Section 4.
- **Sources:** Olmo 3 section 3.5.4, Tables 7, 11, 13; Nemotron section 2.5
- **Figure 3** here. **Check prompt 2** after the first bullet.

### 5. Averaging two runs (330 words)
- **Point:** runs that share a long history land in nearby places, and the point between can be better than either.
- **Reasoning:** averaging weights of unrelated networks gives nonsense, since their features are arranged differently. Two runs from one checkpoint differ only in late noise and data order; averaging cancels some of that, similar to what a lower rate does. Olmo 3 32B: maths 66.8 and 65.4, average 69.7; MMLU 75.9, 76.3 and 76.9; code 38.4, 39.3 and 39.7. Its 7B model did not benefit, and the team kept a single run. Nemotron uses averages of checkpoints along one run, over windows of 125B to 1T tokens, and picks a 500B-token window by its balance of knowledge, maths and code.
- **Caution:** choosing among many averages by score is also selection.
- **Figure 4** here.

### 6. Choosing when to stop choosing (150 words)
- Few-shot scores guided every choice here. Olmo found whole test sets inside popular instruction data and removed them; some scores dropped, others did not. Pretraining is finished. What has it put in the weights?

## Figures
1. **SIGNATURE. "The end of a run"** (aligned timeline with predictions, sourced; Olmo 3 32B and Nemotron 3 Ultra selectable).
   - Four lanes on one token axis: learning rate; data mixture as a stacked band; cost in tokens; scores as dots at stage ends. The final 5% can be magnified with a brush, since at true scale it is a sliver. True scale is the initial state, because the sliver is the message.
   - The scores after the first stage start hidden. At each stage end the reader sees the rate and the mixture, drags a marker to the maths score they expect, then reveals it. A "show all" button skips this.
   - Olmo 3 32B values. Rate: warmup 2,000 steps, peak 6e-4, 6.0e-5 at 5.5T; 2.07e-4 to 0 over 100B; same peak to 0 over 100B with 200 warmup steps. Maths 48.4, then two runs at 66.8 and 65.4 and their average 69.7, then 61.4. Code 29.8, 39.7, 39.7. MMLU 71.7, 76.9, 76.2. General generation 76.1, 79.4, 79.7. Mixture shares from Table 5.
   - Nemotron 3 Ultra: warmup 200B to 2.5e-4, plateau to 15T, decay over 5T to 2.5e-6, then 33B at constant 2.5e-6; its two mixtures from Figure 4. No stage scores: show "not reported", and no predictions.
   - *Changes:* model, zoom, which score. *Notice:* the steepest score change sits on the thinnest strip, and the next strip takes part of it back.
   - *Status:* sourced; the text of section 3.5 states one gain (1.6 on maths) that disagrees with Table 13 (4.3). Use the table and mention nothing in the lesson.
   - Mobile: lanes stack, zoom becomes a two-state toggle.
2. **"Same later training, different last tenth"** (paired dot chart, sourced). MiniCPM A-1 and A-2, and B-1, B-2, B-3, seven benchmarks. *Changes:* 2.4B or 1.2B. *Notice:* doubling later training barely moves the dots; changing the last tenth does, with one score going down.
3. **"Three ways to spend 100 billion tokens"** (plane, sourced). Maths score across, general-question score up, one labelled dot for each of Olmo's three mixtures (27.5, 72.5; 60.8, 65.9; 57.3, 73.1), with the contents of each mixture beside its dot. *Changes:* maths or code on the horizontal axis; "place the chosen mixture yourself" before revealing it. Caption: these are development runs and have no score from before the stage, so the plane compares alternatives and cannot show forgetting. *Notice:* the chosen mixture is close to the best on both axes at once.
4. **"Turning late, and the point between"** (one contour map, live simulation, illustrative). A constructed loss map with a general optimum and a targeted optimum apart. A run heads for the general one, then turns when the data switches while its rate falls to zero. A second run from the same checkpoint, with different noise, lands nearby. A movable point shows their average and its loss under each objective. *Primary control:* switch point. *Then:* share of old data kept; position of the average (0 to 1). *Status:* simulated on a simple quadratic; the shape of the trade-off is a property of the toy. Olmo's real scores for run 1, run 2 and average stand below as text. *Notice:* keeping old data moves the end point back toward the general optimum, and averaging cancels part of the scatter between the two ends.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `mid-training` | Mid-training | A short last stage of pretraining on a more selective mixture, usually while the learning rate falls to zero. |
| `annealing` | Annealing | Lowering the learning rate to near zero so that the weights settle. |
| `catastrophic-forgetting` | Forgetting | Losing an ability because later training on other data overwrites it. |
| `checkpoint-averaging` | Checkpoint averaging | Averaging the weights of several checkpoints or runs that share a starting point. |

## Terms and ideas assumed
Learning-rate schedule, gradient noise, checkpoint, divergence (`training-run`); few-shot scoring, ablation, benchmark (`loss-and-capability`); synthetic data, data mixture (`data-mixtures-synthetic`); contamination, benchmarks that resemble a filter (`web-to-corpus`).

## Misconceptions
- "Mid-training is early assistant training." It is next-token training on documents; the result still continues text.
- "Save the best data for last." Late data counts for more, and a finish that leans to specialist text gains less elsewhere.
- "The jump is caused by the lower learning rate." Annealing contributes, which is why the control is annealed too; the gap above that control is due to the data.

## Check prompts
1. Section 2: *Scores rise after 10B tokens of new data at a falling rate. What must you compare with?* The same 10B tokens of ordinary web text at the same falling rate.
2. Section 4: *After a maths-and-code-heavy last stage a model scores 65.9 on general questions; after a balanced one, 73.1. Did the first model forget?* The numbers cannot say. That needs its score from before the stage.

## Self-test questions
1. Name two reasons late tokens weigh more than early ones. Nothing overwrites them, and the falling rate lets weights settle on them.
2. Why does a microanneal mix candidate data half and half with web text? To measure the addition against a web-only control and limit forgetting.
3. Two last-stage mixtures give different general scores. What extra measurement separates forgetting from a smaller gain? The score of the shared starting checkpoint.
4. Why can two runs be averaged but not two independently trained models? A shared start leaves them in the same region with matching features.
5. What does the chat-token result show about late data? Its surface format is copied, even where harmful.
6. Why did doubling later training not replace better late data? The gain came from where in the run the data was seen.
7. What trade does the long-document stage make? Longer range for some loss on short tasks such as maths.

## Contested or unknown
- How much is owed to timing and how much to total exposure: late curated data is also repeated, scarce data. Few public studies fix exposure and vary only timing.
- How much of the drop after a long-document stage is forgetting and how much comes from the longer sequences.
- When averaging helps is empirical; it did for 32B and not for 7B.
- Closed labs' switch points are undisclosed.

## Optional depth
1. *Deeper:* learning rate squared over batch size as a "temperature", as Olmo reports it (4.3e-14 at pretraining peak, 1.0e-14 in mid-training for 32B).

## Hand-off
The pretrained model is complete. Ask it how many divisors 360 has and it may well continue with 24. Did it work that out, or has it seen it?

## Sources
- Olmo 3, Olmo Team, 2025, https://arxiv.org/abs/2512.13961 . Main case.
- Nemotron 3 Ultra, NVIDIA, 2026, https://arxiv.org/abs/2606.15007 . Two phases, long-context stage, averaging.
- MiniCPM, Hu et al., 2024, https://arxiv.org/abs/2404.06395 . Late-data ablation.
- DeepSeek-V4, 2026, https://arxiv.org/abs/2606.19348 . Agentic data in mid-training.
- Model soups, Wortsman et al., 2022, https://arxiv.org/abs/2203.05482 . Background for averaging; title confirmed, contents not read for this outline.
