export default {
  "latency": {
    "term": "Latency",
    "def": "The time one request takes, from asking to receiving the answer. Measured at the server, it leaves out the trip over the network."
  },
  "throughput": {
    "term": "Throughput",
    "def": "How many requests a system finishes per unit of time."
  },
  "percentile": {
    "term": "Percentile (p50, p99)",
    "def": "The value that a given share of measurements do not exceed. The 99th percentile (p99) is exceeded by about 1 in 100; the 50th is the median."
  },
  "tail-latency": {
    "term": "Tail latency",
    "def": "The times of the slowest few requests, such as the slowest 1 in 100."
  },
  "fan-out": {
    "term": "Fan-out",
    "def": "One request causing many calls to other parts, usually at the same time."
  },
  "requests-in-progress": {
    "term": "Requests in progress",
    "def": "Requests started and not yet finished. On average, arrival rate × time each one takes (Little's law)."
  },
  "bottleneck": {
    "term": "Bottleneck",
    "def": "The part that reaches its limit first and so caps the throughput of the whole."
  }
}
