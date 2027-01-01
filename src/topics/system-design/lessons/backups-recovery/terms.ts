export default {
  "backup": {
    "term": "Backup",
    "def": "A copy of data from an earlier time, kept where a mistake in the live system cannot change it."
  },
  "point-in-time-recovery": {
    "term": "Point-in-time recovery",
    "def": "Restoring a snapshot and replaying the saved log up to a chosen moment."
  },
  "rpo": {
    "term": "Recovery point objective (RPO)",
    "def": "How much recent data you accept losing, measured as time: a day, an hour, a minute."
  },
  "rto": {
    "term": "Recovery time objective (RTO)",
    "def": "How long you accept being without the data or the service."
  },
  "soft-delete": {
    "term": "Delayed deletion (soft delete)",
    "def": "Marking something as deleted and erasing it only after a period in which it can be restored."
  }
}
