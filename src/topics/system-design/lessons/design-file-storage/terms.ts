export default {
  "file-block": {
    "term": "Block (of a file)",
    "def": "A fixed-size piece of a file's contents, stored and transferred on its own."
  },
  "content-addressing": {
    "term": "Content addressing",
    "def": "Naming a piece of data by a hash of its bytes, so the same bytes always have the same name."
  },
  "deduplication": {
    "term": "Deduplication",
    "def": "Storing identical pieces once and pointing to them from every place that uses them."
  },
  "conflicted-copy": {
    "term": "Conflicted copy",
    "def": "A second file kept because two devices changed the same version without knowing of each other."
  },
  "erasure-coding": {
    "term": "Erasure coding",
    "def": "Splitting data into pieces and adding computed extra ones, so that any large enough subset rebuilds the whole."
  },
  "scrubbing": {
    "term": "Scrubbing",
    "def": "Regularly reading stored data back and comparing it with its checksum, to find silent damage while good copies remain."
  },
  "upload-permission": {
    "term": "Short-lived upload permission",
    "def": "Leave from the server to write named data directly to storage for a few minutes."
  }
}
