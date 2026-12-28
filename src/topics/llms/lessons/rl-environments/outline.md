# RL environments

- **id:** `rl-environments` (7.2). Show "last checked 2026-12-28".
- **Central question:** What must be built before a model can learn a job by practice?
- **Argument in one line:** In agentic RL the training data is a set of small worlds, each with a task, a state, tools and a verifier; since the model learns exactly what the verifier rewards, the verifier's two error rates, and whether its errors follow a pattern, have to be measured like any other design quantity, and building many worlds with low error rates is the bottleneck.
- **Hard ideas (two):** the environment as the unit of training data; verifier error rates as a design quantity.
- **Standing assumption, stated in the lesson:** the agent is trying to do the task. It makes mistakes but does not look for loopholes. `reward-hacking` removes this assumption.

## After this lesson the reader can explain
1. The parts of an environment, and what goes wrong when each is missing.
2. What false rejections and false acceptances each do to training, and why a repeatable error does far more harm than a random one.
3. Why a test suite written by the author of a fix is not a neutral judge of other fixes.
4. How tasks are built from real repositories or synthesized, and why most candidates are thrown away.
5. Which kinds of work are hard to turn into an environment, and why.

## Opening
**Pick-up from `agents`.** The agent found the bug because it could run the code. To make it better at such repairs, let it attempt thousands of them and reinforce the attempts that succeed: the loop of `rlvr`.

**The problem.** In `rlvr` the training item was a question and an answer. Here it is "repair `count_divisors`". Where does the attempt happen? What is it allowed to touch? How are sixteen attempts kept from interfering with each other? And who decides that a repair is right, when the repository's own test passed before anyone touched the bug?

## Sequence (about 2,100 words)

### 1. From a question to a small world (450 words)
- **Point:** an environment is everything needed to let a policy act and to score the result, repeatably.
- **Steps:** (a) Build it up from the running task. *Task:* the bug report. *State:* a copy of the repository at the commit before the fix, with its dependencies installed. *Tools:* read, edit, run. *Limits:* turns, tokens, wall-clock time. *Verifier:* tests run on the final state. *Reset:* every attempt starts from an identical copy. (b) One attempt from reset to score is an episode. (c) What fails without each part, in one line each. No reset: attempt 7 inherits attempt 6's edits. No limits: a stuck attempt never ends. Scoring the agent's message and not the state: the model learns to report success. (d) The standard case is software, because repositories come with history and tests. In SWE-bench each task has at least one test that fails before the reference fix and passes after it, plus tests that must keep passing. (e) Not only code: τ-bench gives an agent a retail or airline database, a policy document and a simulated customer, and compares the final database with the expected one.
- **Sources:** SWE-bench https://arxiv.org/abs/2310.06770 ; τ-bench https://arxiv.org/abs/2406.12045
- **Figure:** 1.

### 2. A verifier can be wrong in two ways (600 words)
- **Point:** false rejections and false acceptances have different effects on learning, and what matters most about a false acceptance is whether the same behaviour earns it every time.
- **Steps:** (a) Let six honest attempts at the repair be judged by different test suites (figure 2; values below). With only the 360 test, all pass, including the unrepaired function. (b) Add 36 = 9 and two bad versions fail. A version that starts its loop at 2 still passes, and returns 2 for n = 1. It is caught only by a test of 1. (c) Add "0 returns 0", which the report never mentions. A correct repair that raises an error for n < 1 now fails: a false rejection, which starves learning (`rl-in-practice`). (d) *Random false acceptance.* Suppose wrong work passes 10% of the time whatever was done, and right work 90%. The expected reward is 0.1 for wrong and 0.9 for right. With a baseline (`policy-gradients`) the average update still points toward right work, at 0.8 of its clean strength. The price is noise: roughly twice as many attempts for the same signal when 20% are right, and eight times as many when 2% are. (e) *Systematic false acceptance.* Now one particular wrong repair passes every time, like the unrepaired function under the 360 test. It earns exactly what right work earns, so it is reinforced as strongly. If it is more common than right work at the start, it wins, and more attempts do not help. Hard tasks are exposed in both cases, since right work is rare there. (f) One sentence recalling `inference-time-compute`: at 2% right, 84% of the accepted attempts are wrong. That share is what matters if accepted attempts are kept as fine-tuning examples, because each one is copied. (g) Measure before training: run the reference solution (must pass), an empty solution (must fail), several known-bad solutions, and several correct solutions that differ from the reference. Then ask which bad solutions pass every time.
- **Figure:** 2 (signature), 3. **`<Check>` 1** before (d).

### 3. How large the errors are in practice (350 words)
- **Point:** in widely used suites neither rate is negligible.
- **Steps:** (a) Why: the tests were written to confirm one fix by the person who made it, not to judge every possible fix. (b) An audit of attempts that had passed their tests and been published as training data, on tasks built from real commits (R2E-Gym). Among 485 passing patches that differed from the reference and could be compared by running both, 16.7% behaved differently on an input the issue itself describes. A model reviewer judged 5.4% of the 485 to be wrong fixes and found the other differences harmless or unclear. On a second set, whose bugs were injected artificially (SWE-smith), the two figures were 19.4% and 6.9% of 873. (c) Unclear tasks: a 2026 Qwen report finds that tasks no attempt solves contain a much larger share of low-quality items (unclear instructions, tests that do not match them). So "never solved" can mean "broken". (d) Repair is itself error-prone: of 105 tests that a language model wrote to strengthen the suites of 11 tasks, 65 failed on the correct reference. (e) State that what counts as wrong depends on the reference, which may itself be only one valid choice.
- **Sources:** Auditing code RL environments https://arxiv.org/abs/2606.16062 ; The Verification Horizon, section 2.2, https://arxiv.org/abs/2606.26300
- **Figure:** none.

### 4. Making tens of thousands of them (450 words)
- **Point:** environments are the data of this stage, so the questions of `web-to-corpus` return: supply, filtering, diversity.
- **Steps:** (a) *From real repositories:* take a merged change that fixes an issue and touches tests, restore the state before it, and check that the tests separate before from after. SWE-bench crawled 93,139 pull requests, kept 11,407 after conversion and 2,294 after validation, about 2.5%. (b) Scale since then: GLM-5 reports over 10,000 environments from thousands of repositories in nine languages, set up largely by an automated pipeline. (c) *By synthesis:* a model drafts a task, a container and tests; another run checks that it builds and can be solved. GLM-5 reports thousands of terminal tasks, with over 90% of containers building correctly. Cheaper and unlimited in number, but similar to what the drafting model imagines. (d) Difficulty, from `rlvr`: a group of attempts must disagree. Interviewees in Epoch's survey wanted a pass rate of at least about 2 to 3%, or one success in 64 or 128 attempts, and described retiring tasks at around 70%. (e) Diversity: many tasks of one kind teach one kind. Whether practice transfers is taken up in `distillation`.
- **Sources:** SWE-bench, Table 10; GLM-5, section 4.2; Epoch AI FAQ
- **Figure:** 4.

### 5. What a world costs, and what resists being one (250 words)
- **Point:** the limit is moving from compute to the supply of tasks that can be reset and checked.
- **Steps:** (a) A task costs roughly $200 to $2,000 to build and, by one firm's estimate, about $2,400 in compute to train on, so a bad task wastes more than it saved. Both are interview or vendor figures from January 2026. (b) What is hard to build, in one paragraph: work whose result shows up late (did the marketing plan succeed), cannot be reset (a negotiation with a real person), or has no agreed test (is this a good essay). The first two call for simulation, with the risk that the simulation differs from the world. The third is `rubric-rewards`.
- **Source:** Epoch AI FAQ https://epoch.ai/gradient-updates/state-of-rl-envs
- **Figure:** none. **`<Check>` 2**.

Close with the hand-off.

## Figures (4)

**1. "One episode, start to score" (stepped diagram).** A clean snapshot is copied; the agent acts inside a boundary; limits tick down; the boundary closes; the tests, stored outside, are copied in and run; one number leaves; the copy is deleted. `Stepper` with 7 steps. A toggle "leave out" for reset, limits and state-based scoring shows the resulting fault at the step where it occurs. Schematic. *Notice:* the policy never touches the verifier here, and the message "all fixed" plays no part in the score.

**2. Signature: "Build the check" (interactive matrix, computed).**
- *Shows:* rows are six honest attempts at the repair, written as short code the reader can open. Columns are tests the reader can switch on. Cells show pass or fail with the returned value. To the right, the reward for each row and whether the row is truly correct.
- *Rows:* unrepaired; square root dropped (`<`); correct; correct but loops over all numbers up to n; correct but raises an error for n < 1; starts at 2 and so fails for n = 1.
- *Columns:* 360 → 24; 36 → 9; 49 → 3; 1 → 1; 1,000,000,007 → 2 within a step limit; 0 → 0 (marked "not in the report").
- *Computed values, checked:* unrepaired gives 24, 10, 4, 2, 2, 0. Root dropped gives 24, 8, 2, 0, 2, 0. Correct gives 24, 9, 3, 1, 2, 0. Full loop is right on all small cases and exceeds a limit of 2 million steps on the large prime. Error version is right on all but 0. Start-at-2 gives 2 for n = 1 and 2 for n = 0.
- *"Truly correct" rule, shown to the reader:* agrees with a brute-force count for every n from 1 to 2,000. The full loop is therefore correct but slow, and the figure lets the reader decide whether speed was part of the task.
- *Reader changes:* tests on and off; time limit on and off; the share of attempts of each kind, by sliders. Readouts: false acceptance rate, false rejection rate, and which wrong attempts pass every time.
- *Initial state:* only the 360 test is on. All six pass.
- *Implementation:* the six functions run in the browser with a step counter; no fake values. Label the mix of attempts illustrative.
- *Mobile:* rows become cards, with tests as a wrapping row of toggles above.
- *Notice:* there is no setting that accepts every defensible repair and rejects every bad one until someone decides what the task asked for.

**3. "Random slips or one repeated mistake" (live policy gradient beside a one-step filter).** Three kinds of attempt: right, assorted wrong, one recurring wrong repair. Main switch: the verifier's false acceptances are *random* or *always the recurring repair*, at the same overall rate. Left panel: a sampled policy gradient with a group mean as baseline, 16 attempts per step, several seeds, showing the share of each kind over training. Right panel: one round of "keep the accepted attempts and fine-tune on them", as the make-up of that training set. Slider: share of right attempts at the start (1% to 50%). "More settings": error rates. Labelled `illustrative="Simulated in your browser"`.
- *Reference values for testing:* accepted and right at 10% errors in each direction, 69% when 20% are right, 16% when 2% are. Attempts needed relative to a perfect verifier: about 1.9 times at 20%, 8 times at 2%. With exact gradients from 2% right and 9.8% recurring, random errors end above 99% right; systematic ones end with the recurring repair above 99%.
- *Notice:* at the same error rate, RL works through random slips slowly and locks on to the repeated one. The filter is polluted by both.

**4. "From 93,139 pull requests to 2,294 tasks" (sourced funnel by repository).** Horizontal bars for 12 repositories, three stages, log scale, exact values from SWE-bench Table 10 (for instance django 16,914 / 2,880 / 850; requests 2,344 / 84 / 44). Tapping a stage lists the reasons for rejection at that stage. *Notice:* survival differs by a factor of more than ten between repositories, so the filter also decides which kinds of software are practised.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `rl-environment` | RL environment | A task together with the state it starts from, the tools allowed, the limits, a way to reset, and a verifier that scores the result. |
| `episode` | episode | One attempt in an environment, from reset to score. |
| `rollout` | rollout | An episode generated by the current model in order to train on it. |
| `sandbox` | sandbox | An isolated machine or container in which an agent's actions cannot affect anything outside. |
| `hidden-tests` | hidden tests | Tests used for scoring that the agent does not see. |
| `false-acceptance` | false acceptance | A verifier marking wrong work as right. |

## Terms and ideas assumed
- `rlvr`: reward from a program, groups of attempts, difficulty filtering. `rl-in-practice`: false rejection.
- `inference-time-compute`: verifier. `agents`: tool call, harness, trajectory, observation.
- `web-to-corpus`: filtering encodes a definition of quality (one-sentence link).

## Misconceptions to correct
1. **"If the tests pass, the bug is fixed."** Passing means agreement on the cases tested.
2. **"A stricter verifier is a better verifier."** Extra tests can encode choices the task never stated, and then punish correct work.
3. **"A task nobody solves is a hard task."** It may be a broken one.

## Check prompts
1. *One attempt in fifty is right, and the verifier errs at random 10% of the time in each direction, so most rewarded attempts are wrong. Will RL learn the wrong thing?* Not on average. Right work is still rewarded nine times as often as wrong work, so the push points the right way, through much more noise. It would go wrong if the same mistake were accepted every time.
2. *Why can't a sales negotiation be made into an environment as easily as a bug fix?* The other party cannot be reset, and success may appear only months later. A simulated customer solves both and brings its own inaccuracies.

## Self-test questions
1. **Why must scoring look at the final state and not at the agent's report?** The report is text the policy controls. Rewarding it would train good reports.
2. **Two verifiers each accept 10% of wrong work, one at random and one because it always misses the same mistake. Which is worse for RL?** The second. Random acceptances add noise that more attempts average out. A mistake that always passes earns as much as right work and is reinforced as strongly.
3. **A test suite comes from the pull request that fixed the bug. Why might it reject a correct repair?** It may check details of that particular fix, such as an error message, that the issue never mentioned.
4. **Name four solutions you would run against a new verifier before training on it.** The reference, an empty change, a known-bad change, and a correct change unlike the reference.
5. **A pipeline keeps 2.5% of its candidates. Besides quantity, what might be lost?** Variety. Projects that are easy to install and well tested are over-represented.
6. **What do synthesized tasks offer over tasks from real repositories, and what do they risk?** Unlimited number and controlled difficulty. They resemble what the generating model thinks work looks like.

## Contested or unknown
- **Established:** test suites wrongly accept and wrongly reject at rates that matter; task quality affects RL results.
- **Contested:** how much leaky tests harm training. The audit cites a controlled experiment on small programming problems with a difference of only 0.20 points, and makes no training claim itself.
- **Undisclosed:** how many environments closed labs use, in which domains, and what they pay. Public prices come from interviews.

## Optional depth (at most two)
1. *A user inside the environment.* τ-bench's simulated customer, and consistency as a separate quantity: GPT-4o solves about 61% of retail tasks in a single trial, but only about 25% in all of eight trials.
2. *Keeping the sandbox honest about failures.* GLM-5 records why an attempt failed and drops those caused by crashed machines, so that the model is not punished for infrastructure.

## Hand-off
All six attempts in this lesson were honest. The unrepaired function passed because the test was weak, not because the agent was looking for a weak test. A policy trained for thousands of steps is under pressure to find whatever passes, and a false acceptance is a place where it can. → `reward-hacking`

## Sources
- SWE-bench, Jimenez et al., 2023. https://arxiv.org/abs/2310.06770. Task structure; Table 10.
- τ-bench, Yao et al., 2024. https://arxiv.org/abs/2406.12045. Database-state scoring; consistency over repeated trials.
- GLM-5, 2026. https://arxiv.org/abs/2602.15763. 10K+ environments, thousands of repositories, nine languages; terminal tasks; dropping failed sandboxes.
- Auditing Reward Hackability in Code RL Training Environments, Rajan et al., 2026. https://arxiv.org/abs/2606.16062. R2E-Gym 16.7% and 5.4%; SWE-smith 19.4% and 6.9%; 65 of 105 repair tests. Read version 4 (December 2026).
- The Verification Horizon, Qwen Team, 2026. https://arxiv.org/abs/2606.26300. Task-quality judge; low solve rate confounded with low quality.
- An FAQ on reinforcement learning environments, Denain and Barber (Epoch AI), January 2026. https://epoch.ai/gradient-updates/state-of-rl-envs. 18 interviews; costs; pass rates.
- INTELLECT-3, Prime Intellect, 2025. https://arxiv.org/abs/2512.16144. Environments as versioned packages, "the same role as datasets"; difficulty pools.
- A taxonomy of RL environments for LLM agents, Han-Chung Lee, March 2026. https://leehanchung.github.io/blogs/2026/03/21/rl-environments-for-llm-agents. Background only; downloaded but not used for any claim.

**Verification notes.** Numbers were read in the sources on 2026-12-28. The function outputs in figure 2, the percentages in section 2 and the reference values in figure 3 were computed for this outline. The factors 1.9 and 8 compare squared covariance of reward and correctness with the variance of the reward, a large-sample estimate. In the audit, both denominators count only passing patches that differ from the reference, so neither is a share of all passing attempts. On the second set, 6.4% were judged wrong by both of two reviewers and 10.5% by at least one. All reviewers were models. The Verification Horizon gives the quality-by-solve-rate result as a plot without exact values.
