export default {
  "api-contract": {
    "term": "Contract (of an API)",
    "def": "What an interface promises its callers: the requests, replies, errors, limits and guarantees it will keep."
  },
  "compatible-change": {
    "term": "Compatible change",
    "def": "A change that keeps every promise in the contract, so a caller relying only on those promises needs no change."
  },
  "breaking-change": {
    "term": "Breaking change",
    "def": "A change that withdraws or alters something the contract promised."
  },
  "hyrums-law": {
    "term": "Hyrum's law",
    "def": "With enough users, every observable behaviour of an interface is relied on by somebody, whatever was promised."
  },
  "cursor": {
    "term": "Cursor",
    "def": "A marker for a place in a list, usually the last item received, used to ask for what comes after it."
  },
  "api-version": {
    "term": "API version",
    "def": "A named form of an interface that is kept available so that existing callers need not change."
  },
  "webhook": {
    "term": "Webhook (callback)",
    "def": "A request that your system sends to an address the caller registered, to report that something has happened."
  }
}
