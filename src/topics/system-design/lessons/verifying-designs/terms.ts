export default {
  "invariant-check": {
    "term": "Running check",
    "def": "A query that looks continuously for evidence that a promise has been broken."
  },
  "fault-injection": {
    "term": "Fault injection",
    "def": "Causing a crash, delay, loss or duplicate on purpose to see whether the promises still hold."
  },
  "load-test": {
    "term": "Load test",
    "def": "Sending artificial traffic to find where delay rises and what fills first."
  },
  "open-closed-load": {
    "term": "Fixed-rate and waiting load",
    "def": "Fixed-rate (open) load arrives whether or not earlier requests were answered. Waiting (closed) load sends the next request only after a reply."
  },
  "coordinated-omission": {
    "term": "Coordinated omission",
    "def": "The requests missing from a load test because its simulated users were waiting for a slow system and sent nothing."
  },
  "model-checking": {
    "term": "Model checking",
    "def": "Having a program explore every order of steps allowed by a small model of the design."
  }
}
