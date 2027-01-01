export default {
  "fan-out-on-write": {
    "term": "Fan-out on write",
    "def": "Doing the delivery work when an item is published: it is added to every recipient's stored list."
  },
  "fan-out-on-read": {
    "term": "Fan-out on read",
    "def": "Assembling the result when somebody looks, by asking every source for its latest items."
  },
  "prepared-feed": {
    "term": "Prepared feed",
    "def": "A stored list of references to posts for one reader, kept ready for when they look. It can be thrown away and rebuilt."
  },
  "lossy-fan-out": {
    "term": "Dropped updates",
    "def": "Skipping some deliveries on purpose, where the reader is unlikely to notice."
  },
  "ranking-step": {
    "term": "Ranking",
    "def": "Scoring a few hundred candidate items for one reader at one moment and showing the best first."
  }
}
