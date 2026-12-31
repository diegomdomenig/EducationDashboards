export default {
  "text-token": {
    "term": "Token (of text)",
    "def": "A short piece of text, often part of a word: the unit in which a language model reads, writes and is billed."
  },
  "prompt": {
    "term": "Prompt",
    "def": "All the text sent to a model for one answer, including instructions, documents and earlier messages."
  },
  "time-to-first-token": {
    "term": "Time to first token",
    "def": "The delay between sending a prompt and receiving the first piece of the answer."
  },
  "streaming-answer": {
    "term": "Streaming (an answer)",
    "def": "Showing an answer piece by piece while it is being written."
  },
  "prompt-caching": {
    "term": "Prompt caching",
    "def": "Reusing the work of reading a prompt's beginning when a later prompt begins with exactly the same text."
  },
  "rag": {
    "term": "Retrieval-augmented generation (RAG)",
    "def": "Searching for relevant passages and adding them to the prompt, so that the model answers from them."
  },
  "search-by-meaning": {
    "term": "Search by meaning",
    "def": "Finding passages whose stored numerical descriptions are close to that of the question, even with no word in common."
  },
  "test-set-quality": {
    "term": "Fixed test set",
    "def": "Questions with known good answers, run before each release to compare versions."
  }
}
