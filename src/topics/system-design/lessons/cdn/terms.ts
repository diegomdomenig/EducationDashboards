export default {
  "cdn": {
    "term": "CDN (content delivery network)",
    "def": "A provider's network of caches in many places, which answer visitors from nearby."
  },
  "edge-location": {
    "term": "Edge location (edge)",
    "def": "One of the places where a CDN keeps copies, close to users."
  },
  "origin": {
    "term": "Origin",
    "def": "The system that holds the original and is asked when the edge has no usable copy."
  },
  "versioned-name": {
    "term": "Versioned file name",
    "def": "A name that contains a fingerprint of the contents, so changed contents always get a new name."
  },
  "stale-while-revalidate": {
    "term": "Stale-while-revalidate",
    "def": "Answering at once with a slightly old copy while fetching a new one in the background."
  },
  "cache-key": {
    "term": "Cache key",
    "def": "What a cache compares to decide that two requests may share an answer: at least the address and the kind of request, plus anything else that changes the answer."
  }
}
