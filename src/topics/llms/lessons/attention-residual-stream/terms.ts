export default {
  "embedding": { term: "Embedding", def: "The learned vector that stands for a token when it enters the network." },
  "residual-stream": { term: "Residual stream", def: "The running vector at each token position. Every layer reads from it and adds its output to it." },
  "attention": { term: "Attention", def: "The operation by which one position reads from others: it scores them, turns the scores into weights, and takes a weighted average of what they send." },
  "query-key-value": { term: "Query, key, value", def: "Three linear functions of a position's vector: what it is looking for, what it can be found by, and what it sends if read." },
  "attention-head": { term: "Attention head", def: "One attention unit with its own query, key, value and output matrices. A layer runs many in parallel." },
  "causal-mask": { term: "Causal mask", def: "The rule that a position may read only itself and earlier positions, enforced by giving later positions zero weight." },
  "unembedding": { term: "Output step (unembedding)", def: "The final comparison of a position's vector with a learned vector for every vocabulary token, which gives the logits." },
}
