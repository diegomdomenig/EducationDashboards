export default {
  "rlhf": { term: "RLHF", def: "Reinforcement learning from human feedback: optimizing a model against a reward learned from human preferences." },
  "reference-model": { term: "Reference model", def: "The frozen starting model from which distance is measured." },
  "kl-penalty": { term: "KL penalty", def: "A charge, subtracted from the reward, for making answers more likely than the reference model does." },
  "tilted-distribution": { term: "Tilted distribution", def: "The starting distribution with each answer reweighted by the exponential of its reward." },
  "reverse-kl": { term: "Reverse KL", def: "KL averaged over the trained model's own samples. It punishes writing what the reference would not, more than dropping what it would." },
  "ppo": { term: "PPO", def: "Proximal policy optimization: a policy-gradient method that reuses samples while capping the reward for moving far from the policy that produced them." },
  "importance-weight": { term: "Importance weight", def: "The ratio of new to old probability, used to correct for samples drawn from an older policy." },
  "value-model": { term: "Value model", def: "A network that predicts the expected reward from a given point, used as a learned baseline." },
}
