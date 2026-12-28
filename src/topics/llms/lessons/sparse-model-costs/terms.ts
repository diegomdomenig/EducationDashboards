export default {
  "expert-parallelism": { term: "Expert parallelism", def: "Spreading the experts of a layer over many chips, so that tokens are sent to the chips holding their experts and the results are sent back." },
  "activation-ratio": { term: "Activation ratio", def: "The share of a layer's experts that run for each token. Lower means sparser." },
  "activation-outlier": { term: "Activation outlier", def: "A value inside the network far larger than the rest, which can overflow low-precision formats and set off a loss spike." },
  "anticipatory-routing": { term: "Anticipatory routing", def: "Choosing the experts for a training step with slightly older weights, so that routes and features do not change at the same moment." },
  "hyper-connections": { term: "Hyper-connections", def: "Several parallel residual streams with learned mixing between layers, in place of a single running sum." },
  "attention-residuals": { term: "Attention residuals", def: "Letting a layer take a learned weighted average of earlier layers' outputs, in place of their plain sum." },
}
