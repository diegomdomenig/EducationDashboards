export default {
  'event-record': { term: 'Event (in a log)', def: 'A stored statement that something happened, written once and not changed afterwards.' },
  'dual-write': { term: 'Two-writes problem', def: 'Also called dual write. Updating two systems one after the other without a shared transaction. A crash in between, or two changes that cross on the way, leaves them different for good.' },
  'outbox': { term: 'Outbox', def: 'A table in the same database as the data. Events are saved there in the same transaction as the change they describe, and forwarded later.' },
  'change-data-capture': { term: 'Change data capture', def: 'Learning what changed in a database by reading its own log.' },
  'event-log': { term: 'Event log', def: 'An ordered list of events that only grows at its end and keeps its entries after they are read. Each reader remembers its own position.' },
  'event-replay': { term: 'Replaying events', def: 'Reading old entries of a log again, to rebuild a copy, repair it or create a new one.' },
  'event-sourcing': { term: 'Event sourcing', def: 'Storing only the events, as the truth, and deriving all current state from them.' },
}
