export default {
  "job-queue": {
    "term": "Queue (of jobs)",
    "def": "A stored list of work that has been accepted and not yet finished."
  },
  "jobs-table": {
    "term": "Jobs table",
    "def": "A queue kept as rows in the application's own database, so a job can be saved in the same transaction as the data it concerns."
  },
  "producer": {
    "term": "Producer",
    "def": "The program that puts work into a queue."
  },
  "background-worker": {
    "term": "Worker (background)",
    "def": "A program that takes jobs from a queue and does them, outside any user's request."
  },
  "backlog": {
    "term": "Backlog",
    "def": "The work that has been accepted and is still waiting."
  },
  "drain-time": {
    "term": "Drain time",
    "def": "How long the backlog takes to disappear: its size divided by the capacity left over after new arrivals."
  },
  "acknowledgement": {
    "term": "Acknowledgement",
    "def": "The worker's report that a job is finished, after which the queue may forget it."
  },
  "job-claim": {
    "term": "Claim",
    "def": "A worker's temporary, expiring right to one job."
  },
  "at-least-once": {
    "term": "At-least-once delivery",
    "def": "A promise that no message is lost, at the price that some arrive more than once."
  },
  "dead-letter-queue": {
    "term": "Dead-letter queue",
    "def": "The place where jobs go after failing too many times, for a person to examine."
  },
  "seat-hold": {
    "term": "Hold (on a seat)",
    "def": "A temporary reservation that ends by itself unless the purchase completes."
  }
}
