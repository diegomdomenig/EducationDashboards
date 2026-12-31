export default {
  "consistency": {
    "term": "Consistency (of copies)",
    "def": "Which out-of-date or mismatched answers a system with several copies is allowed to give."
  },
  "read-your-writes": {
    "term": "Read your own writes",
    "def": "The promise that after you change something, your later reads include that change."
  },
  "monotonic-reads": {
    "term": "Monotonic reads",
    "def": "The promise that once you have seen a state, you are never shown an earlier one."
  },
  "linearizability": {
    "term": "Linearizable",
    "def": "Behaving as if all operations were done one at a time on a single copy, in an order that respects real time. Once anyone has seen a new value, nobody later sees the old one."
  },
  "eventual-consistency": {
    "term": "Eventual consistency",
    "def": "The promise that all copies will agree if writes stop, with no limit on how long that takes."
  },
  "causal-consistency": {
    "term": "Causal consistency",
    "def": "The promise that nobody sees an effect before the thing it depends on."
  }
}
