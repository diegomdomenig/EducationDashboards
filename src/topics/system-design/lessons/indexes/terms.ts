export default {
  "page": {
    "term": "Page",
    "def": "The fixed-size block, often 8 or 16 KB, in which a database reads and writes storage."
  },
  "full-scan": {
    "term": "Full scan",
    "def": "Answering a query by reading every row of a table."
  },
  "index": {
    "term": "Index",
    "def": "A sorted copy of chosen columns, each entry pointing to its row, which the database updates with every write."
  },
  "b-tree": {
    "term": "B-tree",
    "def": "A search tree whose nodes each fill a page and hold hundreds of entries, so that few levels cover many rows."
  },
  "composite-index": {
    "term": "Combined index",
    "def": "One index over several columns, sorted by the first, then by the second among equal firsts."
  },
  "query-planner": {
    "term": "Query planner",
    "def": "The part of a database that chooses how to run a query, using estimates of how many rows will match."
  },
  "n-plus-one": {
    "term": "One query per item",
    "def": "Fetching a list with one query and then running another for each item in it (also called N+1)."
  },
  "inverted-index": {
    "term": "Inverted index",
    "def": "An index from each word to the rows that contain it."
  }
}
