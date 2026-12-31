export default {
  "retry-amplification": {
    "term": "Retry amplification",
    "def": "The multiplication of load when failed calls are repeated, especially by several layers at once."
  },
  "backoff": {
    "term": "Backoff",
    "def": "Waiting longer before each further attempt."
  },
  "jitter": {
    "term": "Jitter",
    "def": "A random part added to a wait so that many callers do not act at the same moment."
  },
  "retry-budget": {
    "term": "Retry budget",
    "def": "A cap that ties the number of retries to the number of successes, such as one retry for every ten."
  },
  "goodput": {
    "term": "Goodput",
    "def": "Results that still have someone waiting for them, as opposed to all work done."
  },
  "metastable-failure": {
    "term": "Metastable failure",
    "def": "A failure that a temporary trigger starts and a loop inside the system sustains after the trigger is gone."
  }
}
