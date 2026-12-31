export default {
  "processor-time": {
    "term": "Processor time",
    "def": "The time a request actually keeps a processor core working, without the time it spends waiting."
  },
  "busy-cores": {
    "term": "Busy cores",
    "def": "Processor work arriving per second, expressed as the number of cores it keeps fully occupied: requests per second × processor time each."
  },
  "peak-load": {
    "term": "Peak load",
    "def": "The highest rate a system is expected to face, often written as a multiple of the average."
  },
  "read-write-ratio": {
    "term": "Read/write ratio",
    "def": "How many requests only look at data for each one that changes it."
  },
  "bandwidth": {
    "term": "Bandwidth",
    "def": "How much data a network link can carry per second, usually given in bits. Eight bits are one byte."
  }
}
