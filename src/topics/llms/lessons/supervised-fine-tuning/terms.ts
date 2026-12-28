export default {
  "post-training": { term: "Post-training", def: "Everything done to a model's weights after pretraining to make it useful: demonstrations, preferences and reinforcement learning." },
  "sft": { term: "Supervised fine-tuning (SFT)", def: "Continuing next-token training on example conversations, so the model imitates the replies in them." },
  "demonstration": { term: "Demonstration", def: "A prompt paired with a reply that the model should imitate." },
  "chat-template": { term: "Chat template", def: "The fixed format, using reserved tokens, that writes speakers and turns into one token stream." },
  "loss-mask": { term: "Loss mask", def: "A per-token switch that decides which tokens count in the loss. Masked tokens are still read." },
  "reasoning-trace": { term: "Reasoning trace", def: "A long worked solution, written step by step before the final answer." },
  "lora": { term: "LoRA", def: "Fine-tuning that freezes the weights and trains a small low-rank update added to them." },
}
