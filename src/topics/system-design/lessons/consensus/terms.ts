export default {
  "quorum": {
    "term": "Quorum",
    "def": "The number of members that must take part for a decision to count, usually a majority."
  },
  "consensus": {
    "term": "Consensus",
    "def": "Getting a group of machines to settle on one decision that stands, though some may be slow or missing."
  },
  "leadership-term": {
    "term": "Term",
    "def": "A rising number for each period of leadership. A machine that sees a higher one abandons the lower."
  },
  "agreed-log": {
    "term": "Agreed log",
    "def": "A list of entries that a majority has stored in the same order under one leader at a time, so every member can reach the same state."
  },
  "cap": {
    "term": "CAP",
    "def": "The observation that while a network is split, a system must either refuse some requests or risk giving answers that disagree."
  }
}
