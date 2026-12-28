export default {
  "policy-entropy": { term: "policy entropy", def: "How spread out the model's next-token probabilities are, averaged over its own samples. High means varied output, near zero means almost fixed output." },
  "entropy-collapse": { term: "entropy collapse", def: "The rapid fall of policy entropy during RL, after which attempts look alike and carry no signal." },
  "false-rejection": { term: "false rejection", def: "A checker marking a correct answer as wrong. Its rate is the chance that a right answer is rejected." },
  "length-penalty": { term: "length penalty", def: "A term in the reward that makes longer responses worth less." },
  "token-budget": { term: "per-problem token budget", def: "An estimate of the tokens a given problem needs, used as a limit in training." },
  "rl-ceiling": { term: "performance ceiling", def: "The level at which a given RL recipe flattens out however much compute it gets." },
}
