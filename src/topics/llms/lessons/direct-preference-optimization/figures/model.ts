import { EXPLANATIONS, byId, type ExplanationId } from '../../policy-gradients/figures/explanations'
export type Pair = { chosen: ExplanationId; rejected: ExplanationId; outside: ExplanationId }
export type Freedom = 'length' | 'separate'
/** Training on one pair with the DPO loss (β = 1) until the chosen answer has gained `gap` more log-probability than the rejected one.
 *  length: gradient descent moves one weight, a taste per 50 words. separate: it moves the two logits by equal and opposite amounts.
 *  Both walk the same sequence of gaps, so both see the same loss. */
export function trained({ chosen, rejected }: Pair, how: Freedom, gap: number) {
  const perWord = gap / (byId[rejected].words - byId[chosen].words)
  const u = EXPLANATIONS.map(e => e.p0 * Math.exp(how === 'length' ? -perWord * e.words : e.id === chosen ? gap / 2 : e.id === rejected ? -gap / 2 : 0))
  const Z = u.reduce((a, b) => a + b, 0)
  return Object.fromEntries(EXPLANATIONS.map((e, i) => [e.id, u[i] / Z])) as Record<ExplanationId, number>
}
export const gain = (p: Record<ExplanationId, number>, id: ExplanationId) => Math.log(p[id] / byId[id].p0)
export const loss = (gap: number) => Math.log(1 + Math.exp(-gap))
export const signed = (v: number, d = 1) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${Math.abs(v).toFixed(d)}`

/** Olmo 3 report, Table 21: a 7B development model, before and after each treatment. */
export const BENCH: { name: string; what: string; start: number; sft: number; dpo: number }[] = [
  { name: 'AIME 2025', what: 'competition maths', start: 58.8, sft: 52.8, dpo: 66.3 },
  { name: 'LiveCodeBench', what: 'programming problems', start: 67.0, sft: 55.1, dpo: 72.6 },
  { name: 'AIME 2024', what: 'competition maths', start: 71.0, sft: 61.0, dpo: 75.7 },
  { name: 'ZebraLogic', what: 'logic puzzles', start: 56.5, sft: 49.8, dpo: 60.9 },
  { name: 'HumanEval+', what: 'short programs', start: 88.1, sft: 83.4, dpo: 91.5 },
  { name: 'GPQA', what: 'graduate-level science', start: 45.1, sft: 40.2, dpo: 48.4 },
  { name: 'AGI Eval', what: 'exam questions', start: 76.4, sft: 73.9, dpo: 79.7 },
  { name: 'MMLU', what: 'broad exam knowledge', start: 76.1, sft: 72.6, dpo: 75.5 },
  { name: 'BBH', what: 'mixed reasoning', start: 83.9, sft: 80.2, dpo: 82.8 },
  { name: 'IFEval', what: 'following exact instructions', start: 79.7, sft: 76.0, dpo: 75.2 },
]
export const SOURCE = { label: 'Olmo 3 report, Table 21', url: 'https://arxiv.org/abs/2512.13961' }
