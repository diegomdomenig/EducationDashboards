# Agents: a model in a loop

- **id:** `agents` (7.1)
- **Central question:** What changes when a model acts, observes the result and acts again?
- **Argument in one line:** A tool call is text that a program obeys, so the model's next input now contains facts it did not write; that makes mistakes visible and repairable, but the only place to keep everything is a context that fills up, so an agent is limited by what it can keep as much as by what it can work out.
- **Hard ideas (two):** the act-observe loop; the context as the agent's only state.

## After this lesson the reader can explain
1. How a model that only emits tokens can run a program, and which part of the system does the running.
2. Why an observation from outside changes the error problem that a long chain of thought has.
3. Why the same model finishes a task under one harness and fails under another.
4. What compaction, notes and subagents each keep, and what each can lose.
5. Why a long run costs far more input than its transcript length suggests.

## Opening
**Pick-up from `reasoning-faithfulness`.** Reasoning text can be compared only with more text. The claim "the tests pass" can be compared with a test run.

**The problem.** A user reports: "`count_divisors(36)` returns 10. It should be 9." The repository has one test, which checks that 360 gives 24, and it passes. The function loops i up to √n and adds 2 for each divisor found. A model could answer with a patch written from memory and hope. Give it a way to run code and it can find out. What has to be added to a next-token predictor for that, and what new limits come with it?

Code used throughout (show once, in full):

    def count_divisors(n):
        count, i = 0, 1
        while i * i <= n:
            if n % i == 0:
                count += 2
            i += 1
        return count

## Sequence (about 2,200 words)

### 1. A tool call is text that something else obeys (350 words)
- **Point:** the model does not act. It writes a request, and an ordinary program carries it out.
- **Steps:** (a) From `supervised-fine-tuning`: a chat template marks turns with reserved tokens. Tools add two more kinds of span: a request in a fixed format and a result. (b) The tool descriptions sit in the context as text, so which tools exist is conditioning like any other. (c) The model writes a structured request, for example the name `run` and the argument `python -c "print(count_divisors(36))"`, and stops. (d) A surrounding program, the harness, parses it, executes it, appends the output (`10`) and calls the model again. (e) The format matters because it is generated token by token: DeepSeek-V4 moved to an XML-style schema with a special token and reports fewer escaping failures and tool-call errors. (f) Where the skill comes from: demonstrations first. Kimi K2's pipeline used more than 3,000 real tools and over 20,000 synthetic ones to generate tool-use trajectories for fine-tuning.
- **Sources:** DeepSeek-V4, section 5.1.1; Kimi K2, section 3.1.1
- **Figure:** 1 begins (raw tokens view).

### 2. The loop: act, observe, act again (500 words)
- **Point:** each observation is information the model did not generate, so the next step is conditioned on the world and not only on its own guesses.
- **Steps:** (a) Walk the trace (figure 1). The model reads the file, reproduces 10, and tries a fix: change `<=` to `<`. (b) It runs the function again and sees 8. The attempt dropped the square root altogether, where it should be counted once. (c) It now writes `count += 1 if i * i == n else 2`, sees 9, 24 and 1 for 36, 360 and 1, adds a test for 36, and stops. (d) Contrast with `chain-of-thought`: there, an uncorrected error spoiled every later step, and repair depended on the model noticing it by thought alone. Here the number 8 arrives whether or not the model suspected anything. State this in two sentences and link; do not repeat the curves. (e) Contrast with `limits-of-imitation`: after the wrong edit the agent is in a state that a clean demonstration never shows. Recovery has to be learned from trajectories that contain mistakes. (f) What observations change, measured early (2022). PaLM-540B answered multi-step questions (HotpotQA) either by written reasoning alone or by alternating reasoning with Wikipedia lookups. In a hand-labelled sample, invented facts caused 56% of the failures of reasoning alone and none of the failures with lookups. Accuracy did not improve (29.4 against 27.4): new failures took their place, such as searches that returned nothing useful (23%). (g) Limits. An observation helps only if it bears on the error. The repository's own test passes before and after the wrong edit, so running only that test would have confirmed a bad fix. And some actions cannot be undone (an email, a deleted table).
- **Source:** ReAct, Tables 1 and 2, https://arxiv.org/abs/2210.03629
- **Figure:** 1 (signature). **`<Check>` 1** before the observation "8" is revealed.

### 3. The program around the model (350 words)
- **Point:** what an agent can do is a property of the model and the harness together.
- **Steps:** (a) List what the harness decides: which tools exist, what each returns and how much of it, how many turns and how much time, what needs permission, when to stop. (b) Take the running task. Without an execute tool, the wrong edit is never exposed. With output cut to three lines, the file is cut off before the faulty line. With a limit of four turns, the run ends on the wrong edit. The weights are the same in all three. (c) Consequence: a score for "a model" on an agent task is a score for a pair (`evaluation` returns to this). (d) Consequence for training: a model trained in one harness can adapt to its habits. Kimi K3 gives this as its reason for varying tools, system prompts and context rules between task groups in RL. (e) Retrieval, such as web search or a document lookup, is one more tool.
- **Source:** Kimi K3, section 4.2.1
- **Figure:** back to 1, with the harness switches.

### 4. Everything the agent knows is in its context (450 words)
- **Point:** the weights are frozen during a run, so the context is the only place where progress is recorded, and it is limited in two ways.
- **Steps:** (a) Between two model calls nothing persists except the token sequence and whatever was written to files. Some models, DeepSeek-V4 among them, also keep their reasoning from earlier turns in the context when tools are used: the plan survives, at a cost in tokens. (b) First limit, size and price. Each call reads the whole history. With 1,000 new tokens per turn, 100 turns leave a transcript of 100,000 tokens, but the calls together have read 1,000 × (1 + 2 + … + 100) = 5.05 million. Prefix caching (`inference-cost`) avoids recomputing most of it as long as the beginning does not change. (c) Second limit, use. From `long-context-attention`: the usable length is shorter than the accepted length. (d) A clean example: GLM-5's search agent, scored on BrowseComp, went from 55.3% to 62.0% when old tool results beyond the last five rounds were replaced by a one-line placeholder. The model had less information and did better. State that this is one benchmark, one model and the vendor's own report. (e) Clearing conflicts with prefix caching. Replacing the result from five rounds ago changes the text near the end of the prefix, so everything after that point must be processed again, on every turn. Clearing in occasional large batches keeps the cache valid most of the time; a rolling window does not. (f) Much of a transcript is tool output that was needed once.
- **Source:** GLM-5, section 4.2.4, https://arxiv.org/abs/2602.15763
- **Figure:** 2 and 3.

### 5. Three ways to make room (400 words)
- **Point:** every remedy discards something before anyone knows whether it will be needed.
- **Steps:** (a) *Compaction:* when the context is nearly full, summarize it and continue from the summary. What the summary omits is gone. (b) Worked failure: at turn 2 the user wrote "inputs go up to 10^12, keep it fast". The summary at turn 40 says "fixed square handling in `count_divisors`". Later the agent simplifies the function to a loop over all numbers up to n. It is correct and unusably slow. (c) Measured: with the acting model fixed, changing only the model that writes the summaries moved the score on SWE-bench Verified (500 real repository bug reports, checked by people for solvability) from 49.0% to 55.5%. (d) *Notes:* write progress to a file and read it back. The loss is now in deciding what to write and remembering to look. (e) *Subagents:* give a subtask to a fresh context, and receive a short report. Anthropic describes subagents that use tens of thousands of tokens and return 1,000 to 2,000. The main context stays clean, and the parent cannot see what was left out. (f) The three combine. Which is best is an engineering question with little public controlled evidence.
- **Sources:** CompactionRL, Table 1, https://arxiv.org/abs/2607.05378 ; Anthropic on context engineering
- **Figure:** 4. **`<Check>` 2** before it.

### 6. What reading the world exposes (150 words)
- **Point:** the loop lets in text written by others.
- **Steps:** two sentences on prompt injection: a web page or a file can contain instructions, and they arrive in the same token stream as the user's. Link to `worst-case-behaviour`. Then the hand-off.
- **Figure:** none.

## Figures (4)

**1. Signature: "Repairing `count_divisors`, one turn at a time" (trace viewer, annotated real tokens).**
- *Shows:* three aligned parts. Left, the token stream as the model sees it, with spans tinted by author: system and tool descriptions, user, model, tool result. Right, what the harness is doing: waiting, parsing, executing, appending. Bottom, a context meter that grows with each turn, stacked by author. Tool results are realistic in length: the whole file, a directory listing, a full test log.
- *Turns:* 0 system, tools, user report. 1 `read divisors.py`, file text. 2 `run tests`, a log ending in "1 passed". 3 `run` count_divisors(36), "10". 4 `edit`, `<=` to `<`. 5 `run` 36, "8". 6 `edit`, count a square root once. 7 `run` 36, 360, 1, "9 24 1". 8 `edit` adds a test for 36 and one for 1, `run tests`, "3 passed". 9 final message to the user.
- *Reader changes:* step or scrub with `Player`; toggle "raw tokens / readable". Three harness switches make the same trace end differently: no execute tool (it stops after the first edit and reports success), tool output cut to three lines (the faulty line is never seen), a limit of four turns (it ends on the wrong edit). The primary control is the turn; the switches sit under "change the harness" and are introduced in section 3.
- *Computed vs illustrative:* function outputs are computed in the browser from small JavaScript versions of the three functions (10, 8, 9 for n = 36 were checked). The model's words, the logs and the three alternative endings are written by hand and labelled illustrative. Token counts come from the displayed text at about 4 characters per token, labelled approximate.
- *Mobile:* the harness strip collapses to a one-line status above the stream; the meter stays fixed at the bottom of the figure.
- *Notice:* the correction comes from text the model did not write. With the switches, the model is the same and the outcome is not.

**2. "A long run, seen whole" (minimap of one trajectory).** One strip per turn, height proportional to tokens, coloured by author. Moving the cursor to a turn shades everything the model reads again at that turn; a reading pane shows the text under the cursor. Use one published software-agent trajectory of 40 turns or more, if its licence allows and after checking it for personal data. Otherwise a synthetic strip, labelled illustrative. *Notice:* which author fills the context, and how much of what is read at turn 40 was last useful many turns earlier.

**3. "What the transcript costs" (area chart, computed).** x: turn, up to 200. Two small panels, not two axes: current context, and total tokens read, split into newly processed and reused from the cache. Main control: keep everything, clear on a rolling window, clear in batches. Tokens per turn and the share that is tool output are under "more settings". All arithmetic. *Reference values (100 turns of 1,000 tokens, 80% tool output, last five results kept):* keeping everything reads 5.05M tokens, 0.10M newly processed; rolling window 1.48M and 0.50M; clearing 20 results at a time 2.17M and 0.13M. *Notice:* the rolling window reads least and reprocesses most.

**4. "Which line will matter later?" (timeline with a choice).** A 60-turn run as a horizontal strip. The reader sets when to compact and picks 4 of 9 facts to carry over (file path, the 10^12 requirement, a failed approach, a test command, and so on). Playing the rest shows which later step fails for want of which fact. A second mode adds a notes file that can be re-read at the cost of a turn. Hand-written scenario, labelled illustrative. *Notice:* the requirement that decides the outcome did not look important at the time of compaction.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `agent` | agent | A model run in a loop: it requests an action, receives the result as new text, and continues until it stops or is stopped. |
| `tool-call` | tool call | A request in a fixed text format that names an operation and its arguments, written by the model and executed by another program. |
| `observation` | observation | The text returned to the model after an action, such as a program's output. |
| `harness` | harness | The program around a model that offers tools, executes requests, manages the context and enforces limits. |
| `trajectory` | trajectory | The full record of one run: every model output, action and observation in order. |
| `compaction` | compaction | Replacing a long history with a summary so that a run can continue in a limited context. |
| `subagent` | subagent | A separate run with its own empty context, given one subtask, that returns only a short report. |

## Terms and ideas assumed
- `supervised-fine-tuning`: chat template, roles, demonstrations. `limits-of-imitation`: drift into unfamiliar states.
- `chain-of-thought`: error propagation, written text as working memory. `reasoning-faithfulness`: text can be checked only against text.
- `inference-cost`: prefill, prefix caching. `long-context-attention`: effective context length.

## Misconceptions to correct
1. **"The model runs the code."** It writes a request. Permissions, limits and execution all belong to the harness.
2. **"The agent remembers what it did."** It re-reads what is still in its context. What was summarized away is unavailable.
3. **"A bigger context window removes the problem."** It postpones it, at a price, and models use long contexts less reliably than short ones.

## Check prompts
1. *The agent changed `<=` to `<`. What will `count_divisors(36)` return now, and what does the existing test say?* 8, because the root 6 is no longer counted at all. The existing test (360) still passes.
2. *The context is nearly full. You may keep four facts. What makes this hard?* The value of a fact depends on steps that have not happened yet.

## Self-test questions
1. **Why can an agent recover from a mistake that would ruin a pure chain of thought?** The result of acting on the mistake comes back as text that the model did not produce. It can contradict the plan even when the model had no doubt.
2. **When does running code not help an agent notice an error?** When the observation does not depend on the error, as with a test that passes for both the right and the wrong version.
3. **Two teams test the same weights on the same tasks and get different scores. Name three possible causes in the harness.** Different tools, different limits on turns or time, and different handling of long outputs or full contexts.
4. **A run has 100 turns of 1,000 tokens each. Roughly how many tokens did the model read in total, and what makes this affordable?** About 5 million, since each call reads the whole history. Prefix caching reuses the work for the unchanged beginning.
5. **Removing old tool results improved a search agent. How can less information help?** Models retrieve less reliably from longer contexts, and most old results are no longer needed. The gain from a shorter context outweighed the loss.
6. **What does a subagent protect, and what does it risk?** It keeps exploratory text out of the main context. The parent sees only the report and cannot tell what was omitted.

## Contested or unknown
- **Established:** results depend on the harness; long transcripts degrade use of context.
- **Contested:** how much structure to build around a model as models improve; when several agents beat one.
- **Unknown:** no public controlled comparison across labs of compaction, notes and subagents. Vendors' numbers come from their own harnesses.

## Optional depth (at most two)
1. *How a harness stops malformed calls.* Constrained decoding allows only tokens that keep the request valid. It guarantees form, not sense.
2. *Keep-recent plus reset.* GLM-5 combined the five-round rule with discarding the entire tool history when the context passed 32k tokens, and reports 75.9 on BrowseComp.

## Hand-off
The repair shows habits worth having: reproduce first, check after editing, do not trust one passing test. Demonstrations show them only along paths that someone else took. To practise, a model needs a place to act, something that resets it, and something that says whether it succeeded. → `rl-environments`

## Sources
- ReAct: Synergizing Reasoning and Acting in Language Models, Yao et al., 2022. https://arxiv.org/abs/2210.03629. HotpotQA accuracy and failure analysis (Tables 1 and 2).
- Effective context engineering for AI agents, Rajasekaran et al. (Anthropic), 2025. https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents. Compaction, notes, subagents; 1,000 to 2,000-token reports. A practitioner's account.
- Kimi K2, Kimi Team, 2025. https://arxiv.org/abs/2507.20534. 3,000+ real and 20,000+ synthetic tools.
- Kimi K3, Kimi Team, 2026. https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf. Varying harnesses in training (section 4.2.1).
- GLM-5, 2026. https://arxiv.org/abs/2602.15763. 55.3 to 62.0 with recent results only; 75.9 with resets (section 4.2.4).
- DeepSeek-V4, 2026. https://arxiv.org/abs/2606.19348. Tool-call schema.
- CompactionRL, Li et al., 2026. https://arxiv.org/abs/2607.05378. Summary writer changes the score, 49.0 to 55.5 (Table 1).

**Verification notes.** All cited numbers were read in the sources on 2026-12-28. ReAct's failure shares come from a small hand-labelled sample. The Anthropic post is dated 29 September 2025. The outputs 10, 8 and 9 for the three versions of the function were computed, as were the reference values in figure 3. Token counts, turn numbers and the compaction scenario are invented.
