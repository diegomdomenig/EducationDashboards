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
    "def": "The amount of failure that a target permits in its period. A target of 99.9% permits 0.1%."
  },
  "burn-rate": {
    "term": "Burn rate",
    "def": "How fast the error budget is being used: the share of requests failing now, divided by the share the target permits. At 1, the budget lasts exactly the whole period."
  },
  "metric": {
    "term": "Metric",
    "def": "A number recorded over time, such as failed purchases per minute."
  },
  "trace": {
    "term": "Trace",
    "def": "The record of one request on its way through all the parts of a system, with the time spent in each."
  },
  "log-entry": {
    "term": "Log entry",
    "def": "A record written by a program about one thing that happened. Unrelated to the write-ahead log and the event log."
  }
}
