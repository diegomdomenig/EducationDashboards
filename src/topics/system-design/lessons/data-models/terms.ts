export default {
  "data-model": {
    "term": "Data model",
    "def": "The choice of which things are recorded, what identifies each one and how they refer to each other."
  },
  "row": {
    "term": "Row",
    "def": "One record in a table, such as one seat at one event."
  },
  "primary-key": {
    "term": "Primary key",
    "def": "The value, or combination of values, that identifies one row and no other."
  },
  "foreign-key": {
    "term": "Foreign key",
    "def": "A column holding the key of a row in another table, which the database can check exists."
  },
  "join": {
    "term": "Join",
    "def": "Combining rows from several tables by matching the keys that refer to each other."
  },
  "document": {
    "term": "Document",
    "def": "A record that holds a thing and its parts nested together, read and written as a unit."
  },
  "denormalization": {
    "term": "Denormalization",
    "def": "Storing a fact in more than one place on purpose, to make reading it cheaper."
  },
  "database-constraint": {
    "term": "Constraint (in a database)",
    "def": "A rule the database checks on every write, whichever program sends it, refusing writes that break it."
  }
}
