export default {
  "snapshot": {
    "term": "Snapshot",
    "def": "A copy of all the data as it stood at one moment."
  },
  "log-position": {
    "term": "Log position",
    "def": "The number of the last log entry a copy or a reader has reached. Two copies can be compared by it. A follower has two: the last entry it has stored and the last it has applied."
  },
  "replica": {
    "term": "Replica",
    "def": "A copy of a database kept on another machine and updated continuously."
  },
  "leader": {
    "term": "Leader",
    "def": "The one copy that accepts writes and decides their order. Also called the primary."
  },
  "follower": {
    "term": "Follower",
    "def": "A copy that replays the leader's log and accepts no writes of its own."
  },
  "replication-lag": {
    "term": "Replication lag",
    "def": "How far a follower is behind the leader, in time or in log entries."
  },
  "asynchronous-replication": {
    "term": "Asynchronous replication",
    "def": "Confirming a write before any follower is known to have it."
  },
  "synchronous-replication": {
    "term": "Synchronous replication",
    "def": "Confirming a write only after one or more followers report that they have stored it."
  }
}
