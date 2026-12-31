export default {
  "batch-job": {
    "term": "Batch job",
    "def": "A computation over an input that no longer changes, which ends with a complete result and can be run again."
  },
  "stream-processing": {
    "term": "Stream processing",
    "def": "A computation that updates its result with each arriving event and never ends."
  },
  "time-window": {
    "term": "Window",
    "def": "A stretch of time over which events are grouped into one total."
  },
  "event-time": {
    "term": "Event time",
    "def": "When something happened."
  },
  "arrival-time": {
    "term": "Arrival time",
    "def": "When the system heard of it. Called processing time in much of the literature."
  },
  "watermark": {
    "term": "Watermark",
    "def": "A running estimate of the time up to which all events have probably arrived."
  }
}
