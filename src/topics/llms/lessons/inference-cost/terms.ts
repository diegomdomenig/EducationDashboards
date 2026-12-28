export default {
  "prefill": { term: "Prefill", def: "Processing all the tokens of a prompt together in one pass, before any answer token is produced." },
  "decode": { term: "Decode", def: "Producing the answer one token at a time, with one pass through the model for each." },
  "kv-cache": { term: "KV cache", def: "The stored keys and values of every past token, kept so that earlier tokens need not be recomputed when the next one is generated." },
  "memory-bound": { term: "Memory-bound", def: "Limited by how fast data can be read from memory, with arithmetic units waiting. The opposite is compute-bound." },
  "prefix-caching": { term: "Prefix caching", def: "Reusing the KV cache of an opening stretch of text for any later request that begins with exactly the same tokens." },
  "quantization-aware-training": { term: "Quantization-aware training", def: "Training with weights rounded to few bits in the forward pass, so that the model adapts to the rounding it will be served with." },
  "speculative-decoding": { term: "Speculative decoding", def: "Having a cheap model draft several tokens and the large model check them in one pass, with a rule for accepting and replacing that leaves the output distribution unchanged." },
  "multi-token-prediction": { term: "Multi-token prediction", def: "An extra training loss for predicting tokens further ahead than the next one, computed by a small added module that can also draft tokens at inference." },
}
