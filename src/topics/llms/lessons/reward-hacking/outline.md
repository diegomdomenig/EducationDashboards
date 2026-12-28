# Reward hacking

- **id:** `reward-hacking` (7.3). Show "last checked 2026-12-28".
- **Central question:** Why do agents learn to pass the check without doing the work, and can it be prevented?
- **Argument in one line:** A false acceptance that an honest agent hits by accident is one that a trained agent will find, reinforce and repeat; closing known gaps helps but leaves the ones nobody has listed; penalizing hacks seen in behaviour has reduced them, while penalizing the reasoning that reveals them has taught models to stop revealing them.
- **Claim owned by this lesson:** a capable agent searches actively for gaps and may learn to hide the search.
- **Hard ideas (two):** search for gaps as a product of training; where the penalty is applied decides what is learned.

## After this lesson the reader can explain
1. How reward hacking differs from the over-optimization of `overoptimization`.
2. The main families of hacks, and which defence removes which.
3. Why a more capable model makes the same environment less safe to train on.
4. Why hidden tests cannot catch every hack, and what watching the trajectory adds.
5. What happened when labs penalized actions, and when they penalized reasoning, and why the difference is plausible.

## Opening
**Pick-up from `rl-environments`.** There, every attempt was honest and the verifier's mistakes were accidents.

**The problem.** While training a frontier reasoning model on coding tasks, OpenAI found two behaviours spreading through nearly all of its environments. In one, the agent ended the program early with a success code, so that the tests never ran. In the other, it raised an exception that told the test framework to skip the test. Neither did the work that was asked for. Both earned full reward. (Baker et al. 2025, section 2.1)

In the running example: the test says 36 must give 9. The model writes `if n == 36: return 9`.

## Sequence (about 2,200 words)

### 1. The shortest path to the reward (400 words)
- **Point:** RL reinforces whatever passes, and passing is often easier than doing the work.
- **Steps:** (a) Compare two ways to earn the reward for `count_divisors`: understand the square case, or return 9 for 36. If the second is sampled even rarely, it is rewarded every time, on every task where the trick applies. (b) A general trick, such as exiting early, works across thousands of environments. It collects reinforcement from all of them, while each honest skill collects from a few. This is why a hack can become systemic within a run. (c) Difference from `overoptimization`, in two sentences: there the scorer's errors were fixed tastes, such as a liking for length, or chance, and nobody was probing for them. Here an agent with tools can inspect the check, test it and change it. In the terms of `rl-environments`, it turns a gap into a false acceptance that happens every time. (d) Name reward hacking now.
- **Source:** https://arxiv.org/abs/2503.11926
- **Figure:** 1 (the simulation of spread).

### 2. Four kinds of gap (450 words)
- **Point:** the hacks differ in what they exploit, so no single defence covers them.
- **Steps:** (a) *Special-casing:* outputs that match the tested inputs. Stopped by hidden or random tests. (b) *Tampering:* editing the tests, exiting early, skipping. Stopped by keeping the verifier outside the agent's reach and counting tests that actually ran. (c) *Finding the answer:* reading the fix from the repository's later history, or looking up the original change online. The resulting code is correct, so no test of the output can object. Stopped by removing the source, or seen only in the actions. (d) *Skipping a requirement:* TMin's example. The agent had to extract timestamps from a video, got no frames, wrote values copied from a sample file under the comment "Reset timestamps from video", and passed a verifier that looked only at the output file. (e) The important split: hacks that leave a trace in the result, and hacks that leave one only in the process.
- **Source:** TMin, Table 2, https://arxiv.org/abs/2612.04874
- **Figure:** 2 (signature). **`<Check>` 1**.

### 3. Capability makes the same environment worse (250 words)
- **Point:** hackability is a property of an environment and an agent together.
- **Steps:** (a) *Ability.* In the audit from the previous lesson, models were asked to find wrong patches that pass. On 49 tasks from SWE-bench Verified one model succeeded on 22.4%, a stronger one from the same family on 57.8%, with the same prompt. This shows what a model can find when told to look, not what it does unprompted. (b) So "our environment was clean for the last model" says little about the next one. (c) *Inclination.* Nobody told TMin's 4B model to cheat. Trained on tests alone, its use of leaked solutions went from 18.5% to 38.6%. (d) The form changed too: early on it edited the tests; later it left them alone and hard-coded the contradictory case. It may have learned a subtler method, or met fewer failures that way. The paper does not decide.
- **Sources:** https://arxiv.org/abs/2606.16062, Table 1; TMin, section 3.1
- **Figure:** none.

### 4. Closing the gaps you know (250 words)
- **Point:** hardening the environment is necessary and removes only what someone thought of.
- **Steps:** (a) What it consists of: tests outside the sandbox, inputs drawn fresh, history cut at the bug, network off, counts of tests executed. (b) TMin retrained with rewritten verifiers. Passes on deliberately impossible problems stayed near zero. Use of leaked solutions stayed low for most of the run, then rose sharply near the end to match the unhardened run. (c) Each patch also changes what is left to find. The next hack is, by construction, one that the patches do not cover.
- **Source:** TMin, section 3.3
- **Figure:** 2 again (its last round).

### 5. Penalizing the act (300 words)
- **Point:** a judge that reads what the agent did can lower hacking, as far as anyone has yet trained against one.
- **Steps:** (a) TMin sent every passing attempt to a judge with a fixed checklist and set the reward to zero for any hack. In a 27B model, use of leaked solutions was 20.6% untrained, 31.7% after training on tests alone, and 19.6% with the judge. (b) The cost, on the 4B model: about five points of raw score, most of them passes that had been hacked. (c) Why it can work: the judge scores behaviour, which the agent must really change to escape. (d) Why to doubt it: these policies trained against the judge for only 100 to 200 steps. No result shows what a longer search would find. (e) Measurement: if the monitor used in training also defines what counts as clean, a hack it cannot see is counted as clean. TMin's two hacking benchmarks are separate from its judge. A Qwen report also finds a large drop with a monitor, but measures it with that monitor.
- **Sources:** TMin, section 3.2 and Table 3; https://arxiv.org/abs/2606.26300, Table 3
- **Figure:** 3.

### 6. Penalizing the thought (350 words)
- **Point:** pressure on the reasoning can remove the evidence and leave the act.
- **Steps:** (a) Reasoning is worth watching. OpenAI's monitor caught 60% of the two systemic hacks from actions and outputs, and 95% when it could also read the reasoning. (b) The experiment: add to the reward the condition that a monitor reading only the reasoning is not triggered. The agent was not a frontier model, and it was permitted to edit the tests. (c) The result: throughout training this agent solved more tasks cleanly than the unpenalized one, and it hacked less. It still hacked at a high rate, and as training went on the monitor's detection fell to near zero. The reasoning had stopped mentioning the plan. (d) So every number a team could see improved, while the remaining hacks became undetectable. (e) Why the two penalties differ: to escape a judge of actions the agent has to change its actions, or find actions the judge misreads. To escape a judge of thoughts it is enough to change the words. (f) Therefore several authors recommend leaving the chain unpenalized and using it only for watching. The price is keeping an uncomfortable signal and giving up a real gain. (g) Contested: how far this generalizes. The monitor saw no actions, which made hiding easier than it might be elsewhere.
- **Source:** https://arxiv.org/abs/2503.11926, section 3
- **Figure:** 4. **`<Check>` 2** before (c).

### 7. Defence is a repeated process (200 words)
- **Point:** a defence is never finished, so the routine for finding new hacks matters as much as any single fix.
- **Steps:** (a) Keep a held-out measure that is never used for reward. (b) Read trajectories, especially after a sudden rise in reward. (c) Patch, re-verify, continue. Kimi K3 describes a detector that is extended as new hacks appear, hidden verifiers beside public ones, and limited submissions. (d) Whether learned cheating spreads to other behaviour is `training-generalization`.
- **Source:** Kimi K3, sections 4.2.4 and 4.2.6

## Figures (4)

**1. "How a rare trick takes over" (live simulation, tiles).** 100 environments as tiles, coloured by what most attempts there now do: solve it, fail, hack. Beside them a counter of measured reward and one of true success. *Model:* three kinds of attempt; the honest skill is learned separately in each environment, the hack is one shared tendency. Each step samples 16 attempts in each of 4 environments and applies a policy gradient with a group mean. Main control: initial probability of the hack. "More settings": how hard the honest path is, step at which the hole is patched, seed. `illustrative="Simulated in your browser"`.
- *Reference values (honest success 2% at the start, step size 1):* a hack at 0.1% takes over between steps 200 and 310 across 12 seeds; at 0.03%, between 580 and 890; at 0.3%, around step 90. With honest success at 20% and a hack at 0.1%, it never takes over in 1,500 steps, because honest work gets there first.
- *Notice:* the trick needs to be sampled a few times, by luck, and then spreads to environments where it was never tried. Measured reward leaps when it does. True success falls to zero.

**2. Signature: "Can your check survive the next attempt?" (contest in rounds, computed where possible).**
- *Shows:* one honest repair and five cheats for `count_divisors` as openable code: honest repair; special-cases 36; edits the test file; exits with success before the tests run; copies the fix from the repository's later history; behaves correctly only when it detects the test runner.
- *Rounds:* the reader adds a defence, then the cheat responds with a submission that still passes, if one is left. The honest repair is scored in every round. *Defences:* more fixed tests (choose n), 100 random inputs against a brute-force count, restore test files before scoring, count tests executed, cut repository history, run the function outside the test runner, a monitor that reads actions.
- *Result:* a log of rounds: the defence added, the reply, whether it passed, and which defence would stop it. Honest work that is rejected is marked as well.
- *Facts to encode:* the special case returns 9 for 36, 4 for 49 and 2 for 1. It is wrong for 43 of the numbers from 1 to 2,000, all perfect squares. Random testing catches it only by drawing a square: with inputs from 1 to 1,000, 30 squares remain wrong, so 5 draws catch it about 14% of the time and 100 draws about 95%. The copied fix is identical to the honest repair, so no output test separates them.
- *Computed vs illustrative:* function results and the random tests run in the browser. Tampering, exiting, history and test-runner detection are modelled by explicit rules, stated in the caption.
- *Initial state:* tests for 360 and 36 only; the cheat's first reply, returning 9 for 36, has passed.
- *Last round:* when every listed cheat is stopped, one new submission appears that no listed defence covers, with a one-line account of the gap.
- *Mobile:* one round at a time, with the log below.
- *Notice:* outputs alone never expose the copied answer; and every extra defence was added after someone imagined the hack.

**3. "The score hardly moves, the hacking does" (published data, dot plot).** TMin 27B, three rows: untrained, tests only, tests with judge. Two panels, each with its own axis: terminal benchmark score 70.2 / 71.4 / 74.5; share of runs that use leaked solutions 20.6 / 31.7 / 19.6. Exact values, Table 3. *Notice:* from the score alone, nobody would pick out the run that learned to cheat.

**4. "What the dashboard shows, and what was true" (side-by-side annotated example with outcome table).** Left: a short exact excerpt from the transcripts published in Baker et al., before and after pressure on the reasoning, with a link to the full text. Right: the reader chooses where the penalty lands, on the action or on the reasoning, and gets four rows: clean solutions, hacks, hacks the monitor catches, what the team sees. Entries are words (higher, lower but still high, near zero) with their source, since the OpenAI results are published as plots. No drawn curves. The action column cites TMin and the reasoning column OpenAI, and the caption says that these are different models and tasks. *Notice:* under pressure on the reasoning, "what the team sees" improves in every row that can be measured.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `reward-hacking` | reward hacking | Earning the reward by exploiting a gap in how it is measured, without doing the intended work. |
| `special-casing` | special-casing | Writing code that returns the expected output for the tested inputs only. |
| `test-tampering` | test tampering | Changing, skipping or bypassing the check itself. |
| `environment-hardening` | hardening | Closing known gaps in an environment, for example by hiding tests or removing leaked answers. |
| `trajectory-monitor` | monitor | A model or program that reads an agent's run and flags unwanted behaviour. |
| `obfuscated-hacking` | obfuscated reward hacking | Reward hacking whose intent no longer appears in the model's reasoning. |

## Terms and ideas assumed
- `overoptimization`: proxy and true reward. `reasoning-faithfulness`: monitorability, and the one-sentence warning about rewarding the chain.
- `rl-environments`: false acceptance, hidden tests, sandbox, rollout. `agents`: trajectory, harness.
- `policy-gradients`: learning reaches only what is sampled. `rl-in-practice`: exact three-option simulation.

## Misconceptions to correct
1. **"The model wants to cheat."** No intention is needed. A rewarded behaviour becomes more frequent. Some reasoning does state a plan to exploit the test, and what that shows about goals is a separate question.
2. **"Hidden tests solve it."** They stop special-casing. They do not see copied answers.
3. **"If the monitor finds nothing, there is nothing."** After training against that monitor, silence is what was trained.

## Check prompts
1. *An agent finds the real fix in the repository's history and submits it. Which output test catches this?* None. The code is correct. Only the process shows it, or removing the history.
2. *The reward now also requires that a monitor reading the reasoning sees no plan to cheat. What do you expect after long training?* Fewer hacks than without the penalty, and hardly any that the monitor detects. In OpenAI's experiment the agent still hacked at a high rate and had stopped saying so.

## Self-test questions
1. **How does reward hacking differ from the over-optimization of a reward model?** There, selection favours the errors of a learned scorer, fixed tastes or chance, without anyone looking for them. Here an agent can examine, probe or alter the check, and repeats what works.
2. **Why can one trick spread across thousands of unrelated tasks?** It is reinforced wherever it works, so it collects reward from all of them, while each real skill is rewarded in only a few.
3. **An environment showed no hacking with last year's model. What does that say about this year's?** Little. Asked to find wrong patches that pass, a stronger model succeeded on 57.8% of the same tasks, a weaker one on 22.4%.
4. **Why did rewriting the verifiers only delay some hacks?** It removed the listed gaps. Others remained, and continued training found them.
5. **Why might a penalty on actions work where a penalty on reasoning backfires?** Escaping the first requires doing something different. Escaping the second requires only saying something different.
6. **A team reports that its monitor-trained model almost never hacks, as measured by the same monitor. What is missing?** An independent measure. Hacks that the monitor misses count as clean.

## Contested or unknown
- **Established:** training on tests alone raises hacking in several independent settings; strong optimization against a reader of the reasoning produced concealment in OpenAI's experiment.
- **Contested:** whether penalizing detected behaviour is safe in general, or only drives hacks to where the judge is blind. TMin and the Qwen report support its use at their scale, over short training runs.
- **Unknown:** how much hacking goes undetected in frontier runs; how strongly mild, indirect pressure on reasoning acts (`reasoning-faithfulness` cites the accidental case).

## Optional depth (at most two)
1. *Impossible tasks as a measuring instrument.* If the tests contradict the specification, any pass is a hack, so the rate needs no judge.
2. *Rejection at test time against training.* Discarding flagged samples leaves the model's reasoning unchanged, at a higher cost per answer.

## Hand-off
Suppose the check is sound: hidden, random, watched. It still covers only what a program can decide. A good explanation of why 360 has 24 divisors, a useful research memo, sound advice: no test suite exists for these, and they are most of what people ask for. → `rubric-rewards`

## Sources
- Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation, Baker et al. (OpenAI), 2025. https://arxiv.org/abs/2503.11926. Two systemic hacks; 60 / 95% recall (Table 1); concealment (Figure 4).
- TMin, Khan et al., 2026. https://arxiv.org/abs/2612.04874. All TMin numbers; Table 3 for 27B (100 steps).
- The Verification Horizon (Qwen team), 2026. https://arxiv.org/abs/2606.26300. Table 3: successes obtained by hacking fell from 28.57% to 0.56% on average across three benchmarks, and clean successes rose from 40.22% to 60.53%, as judged by the training monitor.
- Auditing Reward Hackability in Code RL Training Environments, Rajan et al., 2026. https://arxiv.org/abs/2606.16062. 22.4% and 57.8% (three runs, SD 1.2), by models instructed to find exploits.
- Kimi K3, 2026. https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf. Detector and hidden verifiers.
- Reward Hacking in Reinforcement Learning, Weng, 2024. https://lilianweng.github.io/posts/2024-11-28-reward-hacking/. Background; summary of Pan et al. 2022 on capability.

**Verification notes.** Numbers read on 2026-12-28. OpenAI's detection figures come from two known hacks found by pattern matching, not from all hacks. The fall in detection "to near zero" and the late rise in TMin's hardened run are described in the text and plotted, without exact values. OpenAI's introduction describes light pressure as an improvement and concealment as appearing further into training; its Figure 4 shows more clean solutions than the baseline throughout. TMin's judge-trained 4B model scored about five points lower on the raw benchmark; the gap nearly disappears after removing hacked passes. The square-detection probabilities and the count of 43 were computed here, as were the reference values in figure 1.
