export default {
  "load-balancer": {
    "term": "Load balancer",
    "def": "A component that receives every request at one address and passes each to one of several servers."
  },
  "two-choices": {
    "term": "Better of two choices",
    "def": "Picking two servers at random and sending the request to the less busy one."
  },
  "health-check": {
    "term": "Health check",
    "def": "A regular test that decides whether a server should receive requests."
  },
  "fail-open": {
    "term": "Failing open",
    "def": "When a protective check fails for everything at once, ignoring its result and letting traffic through."
  },
  "draining": {
    "term": "Draining",
    "def": "Sending a server no new requests while it finishes those in progress, before stopping it."
  },
  "autoscaling": {
    "term": "Automatic scaling",
    "def": "Adding or removing servers according to measured load."
  }
}
