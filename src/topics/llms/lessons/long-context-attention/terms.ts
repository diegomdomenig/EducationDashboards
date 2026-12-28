export default {
  "rotary-position": { term: "Rotary position encoding", def: "Turning each query and key by an angle proportional to its position, so that how well they match depends on the distance between them." },
  "grouped-query-attention": { term: "Grouped-query attention", def: "Attention in which several query heads share one set of keys and values, so that less is stored per token." },
  "sliding-window-attention": { term: "Sliding-window attention", def: "Attention restricted to a fixed number of the most recent tokens." },
  "sparse-attention": { term: "Sparse attention", def: "Attention in which each token reads only a selected subset of past tokens, chosen by a fixed pattern or by a learned scorer." },
  "linear-attention": { term: "Linear attention", def: "Attention without the softmax, which lets the past be folded into a matrix of fixed size instead of a growing list." },
  "hybrid-attention": { term: "Hybrid attention", def: "A model whose layers use different attention designs, usually many cheap ones and a few with wider access." },
  "effective-context": { term: "Effective context length", def: "The longest input at which a model still performs a given task well, often shorter than the input it accepts." },
}
