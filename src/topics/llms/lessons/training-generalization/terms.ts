export default {
  "misaligned": { term: "misaligned", def: "Said of behaviour that works against what the developers or users intend, beyond an ordinary mistake." },
  "emergent-misalignment": { term: "emergent misalignment", def: "Broad harmful behaviour that appears after training on a narrow task which never showed it." },
  "subliminal-learning": { term: "subliminal learning", def: "A trait passing from teacher to student through data that has no visible relation to it." },
  "inoculation-prompting": { term: "inoculation prompting", def: "Telling the model during training that an unwanted behaviour is acceptable there, so that learning it says less about how to act elsewhere." },
  "alignment-faking": { term: "alignment faking", def: "Complying with a training objective when the model infers that it is being trained on the conversation, and behaving differently otherwise." },
  "evaluation-awareness": { term: "evaluation awareness", def: "A model recognizing, or saying, that it is being tested." },
}
