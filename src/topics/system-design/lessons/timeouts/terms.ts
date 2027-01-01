export default {
  "deadline": {
    "term": "Deadline",
    "def": "The moment by which a whole job must be finished. Each program involved is told how much time remains, instead of applying only its own limit."
  },
  "bulkhead": {
    "term": "Separate pool (bulkhead)",
    "def": "A fixed share of workers or connections set aside for one kind of work, so that it cannot use up everything."
  },
  "graceful-degradation": {
    "term": "Graceful degradation",
    "def": "Answering with less, such as a page without an optional part, instead of failing."
  },
  "circuit-breaker": {
    "term": "Circuit breaker",
    "def": "A rule in the caller that stops calling a failing dependency for a while, then tests whether it has recovered."
  }
}
