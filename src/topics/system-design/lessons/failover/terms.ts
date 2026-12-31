export default {
  "timeout": {
    "term": "Timeout",
    "def": "The moment a waiter gives up. It says nothing about whether the work happened."
  },
  "failover": {
    "term": "Failover",
    "def": "Replacing a leader that seems to have failed by promoting a follower."
  },
  "region": {
    "term": "Region",
    "def": "A group of data centres in one geographic area."
  },
  "network-split": {
    "term": "Network split",
    "def": "A break in the network that leaves machines running but unable to reach each other. Also called a partition."
  },
  "split-brain": {
    "term": "Two leaders (split brain)",
    "def": "Two machines accepting writes at once, each believing that it leads."
  },
  "last-write-wins": {
    "term": "Last write wins",
    "def": "Settling a conflict by keeping the version with the latest timestamp and discarding the other."
  },
  "lease": {
    "term": "Lease",
    "def": "Permission that expires by itself unless it is renewed."
  },
  "fencing": {
    "term": "Fencing",
    "def": "Giving each leadership a rising number and having the receiver of writes refuse lower ones."
  }
}
