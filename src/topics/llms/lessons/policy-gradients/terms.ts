export default {
  "reinforcement-learning": { term: "Reinforcement learning (RL)", def: "Learning from scores on one's own outputs or actions, without being shown the right ones." },
  "policy": { term: "Policy", def: "The model viewed as a rule for choosing outputs: its probability distribution over responses to a prompt." },
  "reward": { term: "Reward", def: "A number saying how good a finished response was." },
  "policy-gradient": { term: "Policy gradient", def: "An update that raises the log-probability of each sampled response in proportion to its reward." },
  "baseline": { term: "Baseline", def: "A reference value subtracted from the reward so that only better-than-expected responses are reinforced." },
  "advantage": { term: "Advantage", def: "Reward minus baseline: how much better a response was than expected." },
  "on-policy": { term: "On-policy", def: "Learning from samples drawn from the current version of the model." },
  "offline-training": { term: "Offline training", def: "Learning from a fixed dataset that the current model did not generate." },
}
