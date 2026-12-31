export default {
  "wide-column-store": {
    "term": "Wide-column store",
    "def": "A database that keeps rows in order under a key and spreads keys over many machines. Built for heavy writes and known questions."
  },
  "search-engine": {
    "term": "Search engine (as a store)",
    "def": "A store that leads from words to the records containing them, usually fed from another database."
  },
  "analytical-database": {
    "term": "Analytical database",
    "def": "A store organised by column, for totals over very many rows."
  },
  "vector-database": {
    "term": "Vector database",
    "def": "A store that finds items whose numerical descriptions, and so usually their meanings, are close."
  },
  "system-of-record": {
    "term": "System of record",
    "def": "The store whose version counts when copies disagree."
  },
  "derived-data": {
    "term": "Derived data",
    "def": "Data that can be rebuilt from another store, such as an index, a cache or a report."
  },
  "managed-service": {
    "term": "Managed service",
    "def": "A system that a provider operates for you, while you remain responsible for how it is used."
  },
  "separated-storage": {
    "term": "Separated storage and compute",
    "def": "A design in which database machines share one replicated storage layer and hold no full copy of their own."
  }
}
