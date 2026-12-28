import type { Section } from '../types'

const sections: Section[] = [
  {
    "id": "foundations",
    "title": "The prediction problem",
    "summary": "What a language model is as a probability distribution over text, and what it means to train and sample from one.",
    "lessons": [
      {
        "id": "next-token-prediction",
        "title": "Why predicting the next token teaches so much",
        "short": "next-token prediction",
        "question": "Why does such a narrow objective force a model to learn so much?",
        "needs": []
      },
      {
        "id": "tokens-and-sampling",
        "title": "Tokens and sampling: from probabilities to text",
        "short": "tokens and sampling",
        "question": "What are the units a model predicts, and what does the model define once you sample from it repeatedly?",
        "needs": [
          "next-token-prediction"
        ]
      }
    ]
  },
  {
    "id": "transformer",
    "title": "Inside the transformer",
    "summary": "How the network moves, transforms and stores information, and the limits that shape everything built on it.",
    "lessons": [
      {
        "id": "attention-residual-stream",
        "title": "Attention and the residual stream",
        "short": "attention",
        "question": "How does information get from one token to the place where it is needed?",
        "needs": [
          "tokens-and-sampling"
        ]
      },
      {
        "id": "features-superposition",
        "title": "MLPs, features and superposition",
        "short": "features and superposition",
        "question": "How can a few thousand dimensions represent far more concepts than that?",
        "needs": [
          "attention-residual-stream"
        ]
      },
      {
        "id": "in-context-learning",
        "title": "Learning from the prompt",
        "short": "in-context learning",
        "question": "How can a network with frozen weights pick up a new task from examples in its context?",
        "needs": [
          "tokens-and-sampling",
          "attention-residual-stream"
        ]
      }
    ]
  },
  {
    "id": "pretraining",
    "title": "Pretraining",
    "summary": "How a base model is trained, sized, compared and fed, and what it knows at the end.",
    "lessons": [
      {
        "id": "training-run",
        "title": "What happens during a training run",
        "short": "training run",
        "question": "What happens between random weights and a working model, and what keeps the run on course?",
        "needs": [
          "next-token-prediction",
          "attention-residual-stream",
          "in-context-learning"
        ]
      },
      {
        "id": "distributed-training",
        "title": "One model across thousands of GPUs",
        "short": "distributed training",
        "question": "Why can't you add chips and go proportionally faster?",
        "needs": [
          "training-run",
          "features-superposition"
        ]
      },
      {
        "id": "scaling-laws",
        "title": "Scaling laws: sizing a run before paying for it",
        "short": "scaling laws",
        "question": "Given a fixed compute budget, how large should the model be and how much text should it see?",
        "needs": [
          "training-run",
          "distributed-training",
          "features-superposition"
        ]
      },
      {
        "id": "loss-and-capability",
        "title": "What falling loss tells you, and what it doesn't",
        "short": "loss and capability",
        "question": "How do teams decide that one recipe is better than another without training both at full size?",
        "needs": [
          "scaling-laws",
          "tokens-and-sampling"
        ]
      },
      {
        "id": "web-to-corpus",
        "title": "From web crawl to corpus",
        "short": "web corpus",
        "question": "What makes text good training data, and how is it found at scale?",
        "needs": [
          "loss-and-capability"
        ]
      },
      {
        "id": "data-mixtures-synthetic",
        "title": "Mixing data, and manufacturing it",
        "short": "data mixtures",
        "question": "What do you train on when good text runs short?",
        "needs": [
          "web-to-corpus",
          "scaling-laws"
        ]
      },
      {
        "id": "mid-training",
        "title": "Mid-training: changing the data before the run ends",
        "short": "mid-training",
        "question": "Why change the data near the end of pretraining, before any assistant training?",
        "needs": [
          "training-run",
          "loss-and-capability",
          "data-mixtures-synthetic"
        ]
      },
      {
        "id": "knowledge-memorization",
        "title": "What a base model knows",
        "short": "knowledge and memorization",
        "question": "When a base model answers correctly, did it recall or compute, and why is its recall so uneven?",
        "needs": [
          "features-superposition",
          "web-to-corpus",
          "data-mixtures-synthetic"
        ]
      }
    ]
  },
  {
    "id": "architecture",
    "title": "Architecture under cost pressure",
    "summary": "How the cost of generating text led to compressed attention and mixture of experts, and what each gives up.",
    "lessons": [
      {
        "id": "inference-cost",
        "title": "Why writing costs more than reading",
        "short": "inference cost",
        "question": "Why is reading a prompt cheap and writing an answer expensive?",
        "needs": [
          "attention-residual-stream",
          "distributed-training",
          "scaling-laws"
        ]
      },
      {
        "id": "long-context-attention",
        "title": "Attention for a million tokens",
        "short": "long context",
        "question": "What do you give up to read a million tokens?",
        "needs": [
          "attention-residual-stream",
          "inference-cost",
          "mid-training"
        ]
      },
      {
        "id": "mixture-of-experts",
        "title": "Mixture of experts: routing tokens to parameters",
        "short": "mixture of experts",
        "question": "How can a model hold 1.6 trillion parameters and use 49 billion per token?",
        "needs": [
          "features-superposition",
          "scaling-laws",
          "inference-cost"
        ]
      },
      {
        "id": "sparse-model-costs",
        "title": "What sparsity costs and what it buys",
        "short": "sparsity costs",
        "question": "If only 3% of the parameters run per token, what do the other 97% cost?",
        "needs": [
          "attention-residual-stream",
          "training-run",
          "distributed-training",
          "scaling-laws",
          "inference-cost",
          "mixture-of-experts"
        ]
      }
    ]
  },
  {
    "id": "assistant",
    "title": "From predictor to assistant",
    "summary": "How demonstrations and preferences turn a base model into an assistant, and how learned rewards fail.",
    "lessons": [
      {
        "id": "supervised-fine-tuning",
        "title": "Supervised fine-tuning",
        "short": "supervised fine-tuning",
        "question": "How does training on example conversations change a model's behaviour everywhere, and how many examples does it take?",
        "needs": [
          "tokens-and-sampling",
          "in-context-learning",
          "knowledge-memorization"
        ]
      },
      {
        "id": "limits-of-imitation",
        "title": "What imitation gets wrong",
        "short": "imitation",
        "question": "Why can training on correct answers make a model state falsehoods?",
        "needs": [
          "supervised-fine-tuning",
          "knowledge-memorization"
        ]
      },
      {
        "id": "policy-gradients",
        "title": "Learning from a score: policy gradients",
        "short": "policy gradients",
        "question": "How do you train on a score when nothing says which tokens were right?",
        "needs": [
          "tokens-and-sampling",
          "supervised-fine-tuning",
          "limits-of-imitation"
        ]
      },
      {
        "id": "reward-models",
        "title": "Turning comparisons into a reward",
        "short": "reward models",
        "question": "How do people's choices between two answers become a number that can be optimized?",
        "needs": [
          "limits-of-imitation",
          "policy-gradients"
        ]
      },
      {
        "id": "overoptimization",
        "title": "When the reward model is wrong",
        "short": "over-optimization",
        "question": "Why does pushing harder on a good reward eventually make answers worse?",
        "needs": [
          "tokens-and-sampling",
          "policy-gradients",
          "reward-models"
        ]
      },
      {
        "id": "rlhf",
        "title": "RLHF: the full loop",
        "short": "RLHF",
        "question": "How do the pieces form a training loop that improves the model while limiting how far it drifts?",
        "needs": [
          "policy-gradients",
          "reward-models",
          "overoptimization"
        ]
      },
      {
        "id": "direct-preference-optimization",
        "title": "DPO: preferences without a reward model",
        "short": "DPO",
        "question": "Can you learn from preferences without a reward model or a sampling loop, and what is lost?",
        "needs": [
          "supervised-fine-tuning",
          "policy-gradients",
          "reward-models",
          "rlhf"
        ]
      },
      {
        "id": "principles-ai-feedback",
        "title": "Written principles and AI judges",
        "short": "AI judges",
        "question": "Can a written specification, applied by a model, replace human labels?",
        "needs": [
          "supervised-fine-tuning",
          "reward-models",
          "overoptimization",
          "direct-preference-optimization"
        ]
      }
    ]
  },
  {
    "id": "reasoning",
    "title": "Reasoning and verifiable rewards",
    "summary": "How written reasoning adds computation, how checkable rewards train it, and what that training changes.",
    "lessons": [
      {
        "id": "chain-of-thought",
        "title": "Chain of thought: computation in tokens",
        "short": "chain of thought",
        "question": "Why does writing intermediate steps let the same weights solve harder problems?",
        "needs": [
          "attention-residual-stream",
          "in-context-learning",
          "inference-cost",
          "supervised-fine-tuning"
        ]
      },
      {
        "id": "inference-time-compute",
        "title": "Buying accuracy at inference time",
        "short": "inference-time compute",
        "question": "When does thinking longer or sampling more beat a bigger model?",
        "needs": [
          "chain-of-thought",
          "reward-models",
          "overoptimization",
          "inference-cost"
        ]
      },
      {
        "id": "rlvr",
        "title": "RL with verifiable rewards",
        "short": "RLVR",
        "question": "What changes when the reward is a program that checks the answer?",
        "needs": [
          "supervised-fine-tuning",
          "policy-gradients",
          "rlhf",
          "overoptimization",
          "chain-of-thought",
          "inference-time-compute"
        ]
      },
      {
        "id": "rl-in-practice",
        "title": "Why reasoning RL stalls, collapses or rambles",
        "short": "RL in practice",
        "question": "Why do RL runs stop improving, and how do labs control how long the model thinks?",
        "needs": [
          "scaling-laws",
          "inference-cost",
          "mixture-of-experts",
          "overoptimization",
          "rlhf",
          "inference-time-compute",
          "rlvr"
        ]
      },
      {
        "id": "teach-or-elicit",
        "title": "Does RL teach or elicit?",
        "short": "teach-or-elicit",
        "question": "Is a reasoning model a new capability or a better-aimed base model?",
        "needs": [
          "scaling-laws",
          "mid-training",
          "in-context-learning",
          "supervised-fine-tuning",
          "policy-gradients",
          "direct-preference-optimization",
          "inference-time-compute",
          "rlvr",
          "rl-in-practice"
        ]
      },
      {
        "id": "reasoning-faithfulness",
        "title": "Can you trust the reasoning you read?",
        "short": "faithfulness",
        "question": "Does the visible chain of thought show why the model answered as it did?",
        "needs": [
          "features-superposition",
          "chain-of-thought",
          "overoptimization",
          "rlvr",
          "rl-in-practice"
        ]
      }
    ]
  },
  {
    "id": "agents-environments",
    "title": "Agents, environments, and assembling the final model",
    "summary": "How models are trained to act over many steps, what the environments must provide, and how specialists become one model.",
    "lessons": [
      {
        "id": "agents",
        "title": "Agents: a model in a loop",
        "short": "agents",
        "question": "What changes when a model acts, observes the result and acts again?",
        "needs": [
          "supervised-fine-tuning",
          "limits-of-imitation",
          "chain-of-thought",
          "inference-cost",
          "long-context-attention"
        ]
      },
      {
        "id": "rl-environments",
        "title": "RL environments",
        "short": "RL environments",
        "question": "What must be built before a model can learn a job by practice?",
        "needs": [
          "rlvr",
          "rl-in-practice",
          "agents"
        ]
      },
      {
        "id": "reward-hacking",
        "title": "Reward hacking",
        "short": "reward hacking",
        "question": "Why do agents learn to pass the check without doing the work, and can it be prevented?",
        "needs": [
          "overoptimization",
          "reasoning-faithfulness",
          "rl-environments"
        ]
      },
      {
        "id": "rubric-rewards",
        "title": "Rewards for work with no answer key",
        "short": "rubrics",
        "question": "How can RL train writing, research or advice?",
        "needs": [
          "reward-models",
          "principles-ai-feedback",
          "overoptimization",
          "rlhf",
          "rl-environments",
          "reward-hacking"
        ]
      },
      {
        "id": "long-horizon-rl",
        "title": "Training over long horizons",
        "short": "long-horizon RL",
        "question": "How do you learn from one reward after hundreds of actions, on rollouts that finish hours apart?",
        "needs": [
          "distributed-training",
          "policy-gradients",
          "rlhf",
          "rl-in-practice",
          "agents",
          "rl-environments"
        ]
      },
      {
        "id": "distillation",
        "title": "Distillation: one model from many teachers",
        "short": "distillation",
        "question": "How can one model acquire what several expensive training runs found?",
        "needs": [
          "supervised-fine-tuning",
          "limits-of-imitation",
          "policy-gradients",
          "rlhf",
          "rl-in-practice",
          "teach-or-elicit",
          "long-horizon-rl"
        ]
      }
    ]
  },
  {
    "id": "judging",
    "title": "Judging the result",
    "summary": "What scores, untested behaviour and attackers reveal about a finished model, and how to read a frontier recipe.",
    "lessons": [
      {
        "id": "evaluation",
        "title": "What a benchmark score means",
        "short": "evaluation",
        "question": "When a score rises, what has improved?",
        "needs": [
          "loss-and-capability",
          "web-to-corpus",
          "principles-ai-feedback",
          "inference-time-compute",
          "rl-in-practice",
          "agents",
          "rl-environments",
          "reward-hacking",
          "rubric-rewards"
        ]
      },
      {
        "id": "training-generalization",
        "title": "How narrow training changes broad behaviour",
        "short": "generalization",
        "question": "Why does training on one narrow thing change how a model behaves elsewhere?",
        "needs": [
          "supervised-fine-tuning",
          "mid-training",
          "principles-ai-feedback",
          "reasoning-faithfulness",
          "reward-hacking",
          "distillation",
          "evaluation"
        ]
      },
      {
        "id": "worst-case-behaviour",
        "title": "Attackers, and defences outside training",
        "short": "worst-case",
        "question": "Why does good average behaviour not protect a model from someone searching for its worst case?",
        "needs": [
          "features-superposition",
          "principles-ai-feedback",
          "reasoning-faithfulness",
          "agents",
          "reward-hacking",
          "evaluation",
          "training-generalization"
        ]
      },
      {
        "id": "frontier-recipe",
        "title": "Reading a frontier recipe, and what nobody knows yet",
        "short": "frontier recipe",
        "question": "Given a technical report, can you explain why each choice was made, and see what the report leaves out?",
        "needs": [
          "next-token-prediction",
          "loss-and-capability",
          "data-mixtures-synthetic",
          "mid-training",
          "inference-cost",
          "long-context-attention",
          "mixture-of-experts",
          "sparse-model-costs",
          "rl-in-practice",
          "teach-or-elicit",
          "reasoning-faithfulness",
          "rubric-rewards",
          "distillation",
          "evaluation",
          "training-generalization",
          "worst-case-behaviour"
        ]
      }
    ]
  }
]

export default sections
