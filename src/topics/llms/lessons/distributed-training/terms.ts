export default {
  "flop": { term: "FLOP", def: "One floating-point operation. FLOPs count the arithmetic of a run; FLOP/s is a chip's speed." },
  "memory-bandwidth": { term: "Memory bandwidth", def: "How fast a chip can read its own memory, as opposed to how much it can hold or compute." },
  "optimizer-state": { term: "Optimizer state", def: "The running statistics and high-precision copies an optimizer keeps for every weight." },
  "data-parallelism": { term: "Data parallelism", def: "Giving each chip different text for the same model and averaging the gradients." },
  "tensor-parallelism": { term: "Tensor parallelism", def: "Splitting each weight matrix across chips, which exchange partial results in every layer." },
  "pipeline-parallelism": { term: "Pipeline parallelism", def: "Giving each chip a consecutive block of layers and passing activations along." },
  "gradient-noise-scale": { term: "Gradient noise scale", def: "The batch size at which gradient noise is about as large as the gradient. Far beyond it, extra examples per step hardly reduce the number of steps." },
  "bf16": { term: "BF16", def: "A 16-bit number format with the range of FP32 but only about two to three decimal digits of precision." },
  "utilization": { term: "Utilization", def: "The share of a chip's peak arithmetic that a job uses." },
}
