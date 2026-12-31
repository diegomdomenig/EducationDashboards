export default {
  "race-condition": {
    "term": "Race",
    "def": "A fault that appears only when two pieces of work overlap in a particular order."
  },
  "lost-update": {
    "term": "Lost update",
    "def": "Two transactions read the same item and both write it, so that one write is made without knowing of the other."
  },
  "write-skew": {
    "term": "Write skew",
    "def": "Two transactions each check a rule that spans several rows, then write different rows, so that together they break it."
  },
  "conditional-update": {
    "term": "Conditional update",
    "def": "A write that takes effect only if the row is still in the expected state, with the check and the write as one step."
  },
  "isolation-level": {
    "term": "Isolation level",
    "def": "A setting that decides which effects of overlapping transactions the database prevents and which it allows. The same name can mean different things in different databases."
  },
  "serializable": {
    "term": "Serializable",
    "def": "The strictest isolation: results always equal some order of running the transactions one after another."
  },
  "row-versions": {
    "term": "Row versions (MVCC)",
    "def": "Keeping older versions of a row so that readers can use the last committed one while a writer prepares the next."
  },
  "deadlock": {
    "term": "Deadlock",
    "def": "Two or more transactions each waiting for something another holds, so that none can continue."
  }
}
