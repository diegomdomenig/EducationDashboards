export default {
  "write-ahead-log": {
    "term": "Write-ahead log",
    "def": "A file, added to only at its end, in which a database records each change. The record must be safely on disk before the changed table or index pages may be written there."
  },
  "flush": {
    "term": "Flush",
    "def": "Forcing written data out of volatile memory onto storage that survives a power cut, and waiting until that is done."
  },
  "commit": {
    "term": "Commit",
    "def": "The point at which a database promises that a change is permanent, normally once its commit record in the log is flushed."
  },
  "replay": {
    "term": "Replay (after a crash)",
    "def": "Rebuilding data by applying the changes recorded in a log, in order."
  },
  "checkpoint": {
    "term": "Checkpoint",
    "def": "A point in the log up to which all changes are known to be in the table and index pages, so replay can start there."
  },
  "lsm-tree": {
    "term": "Log-structured merge tree (LSM)",
    "def": "Storage that writes sorted files without editing them and merges them in the background."
  },
  "compaction": {
    "term": "Compaction",
    "def": "Background merging of sorted files, discarding outdated entries."
  }
}
