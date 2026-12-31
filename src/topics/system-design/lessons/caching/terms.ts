export default {
  "cache": {
    "term": "Cache",
    "def": "A store of copies of answers, kept to avoid fetching or computing them again."
  },
  "hit-rate": {
    "term": "Hit rate",
    "def": "The share of lookups answered from the cache. The rest are misses."
  },
  "ttl": {
    "term": "Expiry (time to live)",
    "def": "How long a stored answer may be used before it must be fetched again."
  },
  "invalidation": {
    "term": "Invalidation",
    "def": "Removing or marking a stored answer because the original has changed."
  },
  "eviction": {
    "term": "Eviction",
    "def": "Throwing out stored answers to make room."
  },
  "shared-memory-store": {
    "term": "Shared in-memory store",
    "def": "A separate service that keeps values in memory by key, used by all servers."
  },
  "request-coalescing": {
    "term": "Request merging (coalescing)",
    "def": "Letting one request fetch an answer and giving the result to all who asked meanwhile."
  }
}
