export default {
  "rlvr": { term: "RL with verifiable rewards (RLVR)", def: "Reinforcement learning in which the reward comes from a program that checks the response, such as an answer comparison or a set of tests." },
  "star": { term: "training on one's own correct samples (STaR)", def: "Letting a model attempt problems, keeping the attempts whose answers check out, fine-tuning on them, and repeating." },
  "group-baseline": { term: "group baseline", def: "The average reward of several attempts at the same problem, used as the reference that each attempt is compared with." },
  "grpo": { term: "GRPO", def: "A policy-gradient method that samples a group of attempts per problem and uses the group baseline in place of a value model." },
  "reasoning-model": { term: "reasoning model", def: "A model trained to write a long chain of thought before answering, usually with RLVR as one stage." },
  "difficulty-filtering": { term: "difficulty filtering", def: "Choosing training problems by how often the current model solves them, so that attempts disagree." },
}
