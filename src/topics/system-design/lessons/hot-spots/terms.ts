export default {
  skew: { term: 'Skew', def: 'Uneven popularity: a few keys receive much of the traffic.' },
  'hot-shard': { term: 'Hot shard', def: 'A shard that receives more work than it can do while others have room.' },
  'hot-key': { term: 'Hot key', def: 'A single key with more traffic than one shard can serve. Adding shards does not divide it.' },
  partition: { term: 'Partition', def: 'A small, fixed piece of the data that is moved between machines as a whole. One machine holds many. (In CAP the same word means a break in the network.)' },
  rebalancing: { term: 'Rebalancing', def: 'Moving data between shards when machines are added, removed or overloaded.' },
  'consistent-hashing': { term: 'Consistent hashing', def: 'A placement rule that puts keys and machines on a circle of hash values, so that a new machine takes over only about the share of keys that it will hold.' },
  contention: { term: 'Contention', def: 'Many requests wanting to change the same row, so that they have to take turns.' },
  'split-counter': { term: 'Split counter', def: 'A count kept in several rows, so that writes do not queue for one, and added up when read.' },
}
