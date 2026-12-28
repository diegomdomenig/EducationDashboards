export default {
  "credit-assignment": { term: "credit assignment", def: "Working out which of many earlier actions caused a later outcome." },
  "long-horizon": { term: "long-horizon task", def: "A task in which many actions come before the result that is scored." },
  "straggler": { term: "straggler", def: "An episode that finishes much later than the others in its batch." },
  "asynchronous-rl": { term: "asynchronous RL", def: "Generating episodes and updating the model at the same time on separate hardware, without either waiting for the other." },
  "staleness": { term: "staleness", def: "How many updates the model has received since the version that generated a piece of data." },
  "off-policy": { term: "off-policy", def: "Learning from data that was produced by a different distribution than the current model's." },
  "sampler-trainer-mismatch": { term: "sampler-trainer mismatch", def: "A difference between the token probabilities computed by the generating software and by the training software, present even when both hold the same weights." },
  "effective-sample-size": { term: "effective sample size", def: "The number of equally weighted samples that would give an estimate about as precise as a set of unequally weighted ones: $(\\sum w)^2 / \\sum w^2$." },
}
