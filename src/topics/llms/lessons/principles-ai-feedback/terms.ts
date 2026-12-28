export default {
  "constitution": { term: "Constitution / model spec", def: "A published document describing how a model is meant to behave and which considerations take priority." },
  "critique-revision": { term: "Critique and revision", def: "Having a model criticize its own answer against a principle and rewrite it, then training on the rewrite." },
  "ai-feedback": { term: "AI feedback (RLAIF)", def: "Preference judgements made by a model in place of people." },
  "llm-judge": { term: "LLM judge", def: "A language model asked to score or compare answers." },
  "correlated-errors": { term: "Correlated errors", def: "Mistakes that several judges, or several attempts, tend to make on the same cases, so that agreement or averaging does not remove them." },
  "over-refusal": { term: "Over-refusal", def: "Declining or hedging on requests that were reasonable to answer." },
  "instruction-priority": { term: "Instruction priority", def: "The rule for whose instructions win when they conflict, such as platform, developer and user." },
}
