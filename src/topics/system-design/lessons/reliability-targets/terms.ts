export default {
  "sli": {
    "term": "Service level indicator (SLI)",
    "def": "A measure of what users receive, usually good events divided by all events."
  },
  "slo": {
    "term": "Service level objective (SLO)",
    "def": "The target for an indicator over a period, such as 99.9% over 30 days."
  },
  "sla": {
    "term": "Service level agreement (SLA)",
    "def": "A promise to customers with consequences if it is missed."
  },
  "error-budget": {
    "term": "Error budget",
    "def": "The amount of failure the target permits in the period."
  },
  "burn-rate": {
    "term": "Burn rate",
    "def": "How fast the budget is being spent, relative to a pace that would use it up exactly at the end of the period."
  },
  "metric": {
    "term": "Metric",
    "def": "A number recorded over time, such as failed purchases per minute."
  },
  "trace": {
    "term": "Trace",
    "def": "The record of one request through every part, with the time spent in each."
  },
  "log-entry": {
    "term": "Log entry",
    "def": "A record written by a program about one thing that happened. Unrelated to the write-ahead log and the event log."
  }
}
