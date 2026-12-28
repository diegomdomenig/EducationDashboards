export default {
  "distillation": { term: "distillation", def: "Training one model, the student, to reproduce the output probabilities of another, the teacher." },
  "specialist-model": { term: "specialist", def: "A copy of a model trained further on one domain or setting." },
  "on-policy-distillation": { term: "on-policy distillation", def: "Distillation on text that the student writes itself, with the teacher scoring each token." },
  "forward-kl": { term: "forward KL", def: "A measure of disagreement averaged over what the teacher would write. It penalizes the student for leaving out what the teacher does." },
  "mode-covering": { term: "covering", def: "Spreading probability over everything the target distribution does, even at the cost of filling the gaps between." },
  "mode-seeking": { term: "committing (mode-seeking)", def: "Concentrating probability on some of what the target distribution does and avoiding what it does not." },
}
