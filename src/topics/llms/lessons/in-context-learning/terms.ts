export default {
  "in-context-learning": { term: "In-context learning", def: "Improvement in a model's predictions that comes from earlier tokens in its input, with no change to the weights." },
  "induction-head": { term: "Induction head", def: "An attention head that finds an earlier occurrence of the current token and copies what followed it. It relies on an earlier head that marks each position with the token before it." },
  "task-recognition": { term: "Task recognition", def: "Using examples to identify a task the model can already do. The information about how to do it comes mostly from training." },
  "task-learning": { term: "Task learning (in context)", def: "Using examples to pick up an input-output mapping that the model did not already have. The information comes mostly from the prompt." },
}
