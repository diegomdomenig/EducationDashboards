export default {
  "learning-rate-schedule": { term: "Learning-rate schedule", def: "How the step size changes over a run, usually a short rise, a long high stretch and a fall." },
  "adamw": { term: "AdamW", def: "An optimizer that scales each weight's step by the typical size of that weight's gradient, so that all weights move at similar rates, and shrinks weights slightly each step." },
  "muon": { term: "Muon", def: "An optimizer that reshapes the update to a whole weight matrix so that all its directions have about the same size." },
  "gradient-clipping": { term: "Gradient clipping", def: "Shrinking a gradient whose overall size exceeds a set limit, so that one extreme step cannot throw the weights far." },
  "gradient-noise": { term: "Gradient noise", def: "The difference between the gradient of one batch and the gradient over all the data." },
  "warmup-stable-decay": { term: "Warmup-stable-decay (WSD)", def: "A schedule with a rise, a constant stretch of any length and a short final decay." },
  "checkpoint": { term: "Checkpoint", def: "A saved copy of the weights and optimizer state from which training can resume." },
  "divergence": { term: "Divergence", def: "A sustained rise in training loss from which the run does not recover by itself." },
}
