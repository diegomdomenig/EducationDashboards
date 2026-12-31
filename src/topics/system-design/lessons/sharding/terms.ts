export default {
  "shard": {
    "term": "Shard",
    "def": "One of the pieces into which data is divided, holding its own rows and having its own leader and followers."
  },
  "sharding": {
    "term": "Sharding",
    "def": "Dividing one set of data over several databases so that each holds and writes only a part."
  },
  "shard-key": {
    "term": "Shard key",
    "def": "The value in each record that decides which shard it belongs to."
  },
  "range-hash-placement": {
    "term": "Range and hash placement",
    "def": "Two ways of assigning keys: in sorted stretches, which keeps neighbours together, or by a scrambled value, which spreads them evenly."
  },
  "scatter-gather": {
    "term": "Asking every shard",
    "def": "Sending a question to all shards and combining the replies. Also called scatter-gather."
  },
  "two-phase-commit": {
    "term": "Two-phase commit",
    "def": "A way to commit on several databases together: all promise first, then all are told to commit."
  }
}
