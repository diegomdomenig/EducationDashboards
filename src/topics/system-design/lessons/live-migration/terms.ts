export default {
  "live-migration": {
    "term": "Live migration",
    "def": "Moving data and traffic to a new design while the system keeps serving users."
  },
  "expand-contract": {
    "term": "Expand, migrate, contract",
    "def": "Adding the new form beside the old, moving everything that uses it over step by step, then removing the old. Here \"contract\" is a verb, to shrink, and has nothing to do with the contract of an API."
  },
  "backfill": {
    "term": "Backfill",
    "def": "Copying existing data into a new store while new changes already flow into it."
  },
  "shadow-read": {
    "term": "Shadow read",
    "def": "Asking the new system the same question as the old one, comparing the answers, and showing users only the old one."
  },
  "cutover": {
    "term": "Cutover",
    "def": "The step at which the new system takes over from the old as the one that decides."
  },
  "point-of-no-return": {
    "term": "Point of no return",
    "def": "The step after which going back would lose data or work unless it is first copied back."
  }
}
