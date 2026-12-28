export default {
  "mid-training": { term: "Mid-training", def: "A short last stage of pretraining on a more selective mixture, usually while the learning rate falls to zero." },
  "annealing": { term: "Annealing", def: "Lowering the learning rate to near zero so that the weights settle." },
  "catastrophic-forgetting": { term: "Forgetting", def: "Losing an ability because later training on other data overwrites it." },
  "checkpoint-averaging": { term: "Checkpoint averaging", def: "Averaging the weights of several checkpoints or runs that share a starting point." },
}
