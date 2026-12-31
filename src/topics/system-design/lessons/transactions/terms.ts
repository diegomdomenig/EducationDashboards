export default {
  "transaction": {
    "term": "Transaction",
    "def": "A group of reads and writes that the database completes entirely or treats as never having happened."
  },
  "rollback": {
    "term": "Rollback",
    "def": "Abandoning a transaction so that none of its changes count."
  },
  "atomic": {
    "term": "Atomic",
    "def": "Happening completely or not at all, with no halfway state visible to anyone."
  },
  "acid": {
    "term": "ACID",
    "def": "The usual label for four database guarantees: atomic, consistent, isolated and durable transactions."
  },
  "lock": {
    "term": "Lock",
    "def": "A claim on a row or other item, held until the holder's transaction ends. Others who want to change the item wait until then."
  }
}
