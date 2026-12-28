export default {
  "held-out-loss": { term: "Held-out loss", def: "Average loss on text kept out of training, comparable only between models scored on the same text in the same way." },
  "benchmark": { term: "Benchmark", def: "A fixed set of tasks with a scoring rule, used to compare models." },
  "likelihood-scoring": { term: "Likelihood scoring", def: "Testing a model by which candidate answer it gives the highest probability, without generating text." },
  "exact-match": { term: "Exact match", def: "A score that counts an answer only if all of it is right." },
  "emergence": { term: "Emergence", def: "An ability that appears abruptly as models grow, being absent in smaller ones. How much is due to the metric is disputed." },
  "ablation": { term: "Ablation", def: "An experiment that changes or removes one part of a recipe to measure its effect." },
  "scaling-efficiency": { term: "Scaling efficiency", def: "How much less compute one recipe needs than another to reach the same loss." },
}
