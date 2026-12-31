export default {
  "event-record": {
    "term": "Event (in a log)",
    "def": "A stored statement that something happened, written once and not changed afterwards."
  },
  "dual-write": {
    "term": "Two-writes problem",
    "def": "Updating two systems one after the other without a shared transaction, so a crash or a crossing leaves them different."
  },
  "outbox": {
    "term": "Outbox",
    "def": "A table in the same database as the data, where events are saved in the same transaction and later forwarded."
  },
  "change-data-capture": {
    "term": "Change data capture",
    "def": "Learning what changed by reading a database's own log."
  },
  "event-log": {
    "term": "Event log",
    "def": "An ordered, append-only record of events that keeps its entries after they are read."
  },
  "event-replay": {
    "term": "Replaying events",
    "def": "Reading old entries again to rebuild a copy, repair it or create a new one."
  },
  "event-sourcing": {
    "term": "Event sourcing",
    "def": "Storing only the events as the truth and deriving all current state from them."
  }
}
