export default {
  "autoregressive": { term: "Autoregressive model", def: "A model that gives a sequence its probability one token at a time, each conditioned on everything before it: $q(x)=\\prod_t q(x_t \\mid x_{<t})$." },
  "next-token-loss": { term: "Next-token loss", def: "The average of $-\\log q$ over the tokens that actually came next. Also called cross-entropy loss. Lower means the text was better predicted. Measured in bits (log base 2) or nats (natural log); 1 nat = 1.44 bits." },
  "surprisal": { term: "Surprisal", def: "The cost of an outcome to which the model gave probability $q$: $-\\log_2 q$ bits. A token given probability 1/8 costs 3 bits." },
  "entropy-floor": { term: "Entropy floor", def: "The part of the loss that comes from real uncertainty in the text's source. Even a perfect predictor pays it on new text." },
  "model-error": { term: "Model error", def: "The part of the loss above the entropy floor, caused by the model's probabilities differing from the true ones. On new text, training can reduce only this part." },
  "perplexity": { term: "Perplexity", def: "The loss exponentiated, $2^{\\text{bits per token}}$: the number of equally likely options that would be as hard to predict." },
  "pretraining": { term: "Pretraining", def: "The first and usually longest training stage, in which the model learns to predict the next token of a very large body of existing text." },
}
