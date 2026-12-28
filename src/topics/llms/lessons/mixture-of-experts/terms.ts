export default {
  "mixture-of-experts": { term: "Mixture of experts (MoE)", def: "A layer that replaces one large MLP with many smaller ones and runs only a few of them for each token." },
  "expert": { term: "Expert", def: "One of the small MLPs in a mixture-of-experts layer. The name does not mean that it covers a subject." },
  "router": { term: "Router", def: "The small learned layer that scores the experts for a token and selects which ones run." },
  "active-parameters": { term: "Active parameters", def: "The parameters used to process one token, as opposed to all those the model holds." },
  "sparse-model": { term: "Sparse model", def: "A model that uses only part of its parameters for each token, usually because it is built from mixture-of-experts layers. In a dense model every token uses all of them." },
  "routing-collapse": { term: "Routing collapse", def: "A failure in which the router sends most tokens to a few experts, which improve while the rest stay untrained." },
  "load-balancing": { term: "Load balancing", def: "Any method that keeps the number of tokens sent to each expert roughly equal." },
  "shared-expert": { term: "Shared expert", def: "An expert that runs for every token, so that common work need not be learned separately by many others." },
}
