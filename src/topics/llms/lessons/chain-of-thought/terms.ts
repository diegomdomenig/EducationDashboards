export default {
  "chain-of-thought": { term: "chain of thought", def: "Intermediate steps a model writes out before its answer. Each written step can be read by every later pass." },
  "serial-depth": { term: "serial depth", def: "The length of the longest chain of operations in which each needs the result of the one before. Within one pass it is bounded by the number of layers." },
  "inherently-serial": { term: "inherently serial problem", def: "A problem believed to have no fast parallel shortcut, so its steps must be done one after another." },
  "filler-tokens": { term: "filler tokens", def: "Meaningless tokens, such as dots, written before an answer. They give a model more positions to compute at without recording any result as text." },
  "error-propagation": { term: "error propagation", def: "The way an uncorrected mistake in one step spoils every later step that depends on it." },
}
