export default {
  "dpo": { term: "DPO", def: "Direct preference optimization: training a policy on preference pairs so that its own probability changes, relative to a reference model, act as the reward." },
  "implicit-reward": { term: "Implicit reward", def: "The reward a policy behaves as if it were optimizing: how much it has raised an answer's log-probability above the reference." },
  "likelihood-displacement": { term: "Likelihood displacement", def: "The preferred answer losing probability during preference training, while answers outside the pair gain it." },
}
