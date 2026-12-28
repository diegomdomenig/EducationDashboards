export default {
  "pass-at-k": { term: "pass@k", def: "The probability that at least one of k independent attempts at a problem is right, averaged over problems. It assumes a perfect way of recognizing a right attempt. Also called coverage at k samples." },
  "verifier": { term: "verifier", def: "Anything that scores a finished attempt: a test suite, a proof checker, a comparison with a known answer, or a learned model." },
  "majority-vote": { term: "majority vote", def: "Sampling several answers and keeping the most common one. Also called self-consistency." },
  "process-reward-model": { term: "process reward model", def: "A learned scorer that rates each step of a solution, in contrast to one that rates only the outcome." },
  "reasoning-effort": { term: "reasoning effort", def: "A setting that tells a model how much to think before answering. It mostly governs how long one chain runs." },
}
