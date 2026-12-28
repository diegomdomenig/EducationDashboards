export default {
  "hallucination": { term: "Hallucination", def: "A plausible, confident statement that is false or unsupported." },
  "calibration": { term: "Calibration", def: "Agreement between stated confidence and how often one is right: of answers given with 70% confidence, 70% are correct." },
  "abstention": { term: "Abstention", def: "Declining to answer, for example by saying \"I don't know\"." },
  "singleton-rate": { term: "Singleton rate", def: "Of all mentions of a kind of fact in the training data, the share that are the only mention of their fact. It estimates the chance that the next fact asked about never appeared at all." },
  "imitation-drift": { term: "Drift", def: "Moving into situations that no demonstration covers, because the learner conditions on its own earlier steps." },
}
