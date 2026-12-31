import type { Section } from '../types'

const sections: Section[] = [
  {
    "id": "foundations",
    "title": "Foundations",
    "summary": "Gives the vocabulary of requests, time, quantity and requirements in which every later failure is measured.",
    "lessons": [
      {
        "id": "request-path",
        "title": "What happens between a click and a page",
        "short": "request path",
        "question": "What does a system do to answer one request, and where can it go wrong?",
        "needs": []
      },
      {
        "id": "latency-throughput",
        "title": "Fast for one, fast for many",
        "short": "latency and throughput",
        "question": "How can a system be fast on average and slow for many of its users?",
        "needs": [
          "request-path"
        ]
      },
      {
        "id": "estimating-load",
        "title": "Estimating load before building",
        "short": "estimation",
        "question": "How can five minutes of arithmetic rule designs in or out?",
        "needs": [
          "latency-throughput"
        ]
      },
      {
        "id": "requirements",
        "title": "From a vague request to requirements",
        "short": "requirements",
        "question": "What must be settled before \"build a ticketing site\" becomes a design problem?",
        "needs": [
          "estimating-load"
        ]
      }
    ]
  },
  {
    "id": "data-one-machine",
    "title": "Data on one machine",
    "summary": "Shows the strong guarantees one machine gives cheaply, so the reader knows what Section 4 will lose.",
    "lessons": [
      {
        "id": "data-models",
        "title": "Choosing the shape of the data",
        "short": "data model",
        "question": "How should facts be arranged so that the important questions are easy and contradictions are hard?",
        "needs": [
          "requirements"
        ]
      },
      {
        "id": "indexes",
        "title": "Indexes: paying on write to save on read",
        "short": "index",
        "question": "How does a database find one row in a hundred million without reading them all?",
        "needs": [
          "data-models"
        ]
      },
      {
        "id": "storage-engines",
        "title": "How a database keeps its promise after a crash",
        "short": "crash recovery",
        "question": "What makes \"saved\" true?",
        "needs": [
          "indexes"
        ]
      },
      {
        "id": "transactions",
        "title": "Transactions: all of it or none of it",
        "short": "transactions",
        "question": "How do you make a half-finished purchase impossible?",
        "needs": [
          "storage-engines",
          "requirements"
        ]
      },
      {
        "id": "concurrency",
        "title": "Two buyers, one seat",
        "short": "concurrency",
        "question": "If each purchase is correct alone, why can both together be wrong?",
        "needs": [
          "data-models",
          "transactions"
        ]
      }
    ]
  },
  {
    "id": "more-load",
    "title": "Handling more load",
    "summary": "Explains why systems slow down before they are full, then adds capacity and removes work while keeping one database.",
    "lessons": [
      {
        "id": "queueing",
        "title": "Why a system slows down before it is full",
        "short": "queueing",
        "question": "Why does a system that was fine at 70% busy become unusable a little later, before it is full?",
        "needs": [
          "latency-throughput",
          "estimating-load"
        ]
      },
      {
        "id": "stateless-servers",
        "title": "Making servers interchangeable",
        "short": "interchangeable servers",
        "question": "What must change before a second copy of the server is safe to run?",
        "needs": [
          "latency-throughput",
          "concurrency",
          "queueing"
        ]
      },
      {
        "id": "load-balancing",
        "title": "Spreading requests over servers",
        "short": "load balancing",
        "question": "How should work be shared when servers and requests are not equal?",
        "needs": [
          "queueing",
          "stateless-servers"
        ]
      },
      {
        "id": "caching",
        "title": "Caching: a copy that can be wrong",
        "short": "caching",
        "question": "What do you gain by answering from a copy, and what do you now owe?",
        "needs": [
          "indexes",
          "concurrency",
          "load-balancing"
        ]
      },
      {
        "id": "cdn",
        "title": "Moving copies close to people",
        "short": "CDN",
        "question": "What can be served without reaching our servers at all?",
        "needs": [
          "latency-throughput",
          "stateless-servers",
          "caching"
        ]
      }
    ]
  },
  {
    "id": "data-many-machines",
    "title": "Data on many machines",
    "summary": "Copies data to survive failure, splits only the data that outgrows one leader, and shows what each step costs in guarantees.",
    "lessons": [
      {
        "id": "replication",
        "title": "A second copy of the database",
        "short": "replication",
        "question": "What do you gain from a second database, and what does it not know yet?",
        "needs": [
          "storage-engines",
          "caching"
        ]
      },
      {
        "id": "consistency",
        "title": "Consistency: how stale may an answer be?",
        "short": "consistency",
        "question": "How out of date may an answer be before it is wrong?",
        "needs": [
          "concurrency",
          "replication"
        ]
      },
      {
        "id": "failover",
        "title": "Slow or dead? Losing the leader",
        "short": "failover",
        "question": "Why can no machine know for certain that another has failed?",
        "needs": [
          "replication",
          "consistency"
        ]
      },
      {
        "id": "consensus",
        "title": "Agreeing when some machines are missing",
        "short": "consensus",
        "question": "How can a group make one decision when any member may vanish?",
        "needs": [
          "consistency",
          "failover"
        ]
      },
      {
        "id": "sharding",
        "title": "Sharding: dividing data that one machine cannot hold",
        "short": "sharding",
        "question": "When does data have to be split, how do you choose the split, and what stops working afterwards?",
        "needs": [
          "latency-throughput",
          "estimating-load",
          "data-models",
          "transactions",
          "replication",
          "consensus"
        ]
      },
      {
        "id": "hot-spots",
        "title": "Hot spots: one busy shard, ninety-nine idle",
        "short": "hot spots",
        "question": "Why can one shard melt while the others sit idle, and why does adding shards not help?",
        "needs": [
          "concurrency",
          "caching",
          "sharding"
        ]
      },
      {
        "id": "choosing-database",
        "title": "Choosing a database",
        "short": "database choice",
        "question": "Which facts about a workload should decide where its data lives?",
        "needs": [
          "indexes",
          "data-models",
          "storage-engines",
          "replication",
          "consistency",
          "failover",
          "sharding",
          "hot-spots"
        ]
      }
    ]
  },
  {
    "id": "later-work",
    "title": "Work that happens later",
    "summary": "Takes work out of the request, which makes the system faster and more tolerant but makes \"done\" harder to define.",
    "lessons": [
      {
        "id": "queues",
        "title": "Answer now, finish later",
        "short": "job queue",
        "question": "What can you promise a user when the work has only been accepted?",
        "needs": [
          "transactions",
          "concurrency",
          "queueing",
          "failover"
        ]
      },
      {
        "id": "idempotency",
        "title": "Retrying without charging twice",
        "short": "idempotency",
        "question": "If you cannot know whether the charge happened, how can you safely ask again?",
        "needs": [
          "request-path",
          "transactions",
          "concurrency",
          "failover",
          "queues"
        ]
      },
      {
        "id": "event-logs",
        "title": "Event logs: telling many systems about one order",
        "short": "event log",
        "question": "How do several systems learn of one order without coming to disagree?",
        "needs": [
          "indexes",
          "storage-engines",
          "sharding",
          "queues",
          "idempotency"
        ]
      },
      {
        "id": "batch-stream",
        "title": "Batch or stream: when to compute the totals",
        "short": "batch and stream",
        "question": "When should you recompute everything, and when update as events arrive?",
        "needs": [
          "storage-engines",
          "replication",
          "idempotency",
          "event-logs"
        ]
      },
      {
        "id": "workflows",
        "title": "Finishing a job that spans systems",
        "short": "workflows",
        "question": "How do you complete, or undo, a job that no single transaction covers?",
        "needs": [
          "transactions",
          "sharding",
          "queues",
          "idempotency",
          "event-logs"
        ]
      }
    ]
  },
  {
    "id": "surviving-failure",
    "title": "Surviving failure",
    "summary": "Shows how a system's own reactions multiply small faults, and how to limit, absorb, recover from and measure failure.",
    "lessons": [
      {
        "id": "timeouts",
        "title": "Timeouts: how one slow part spreads",
        "short": "timeouts",
        "question": "Why does one slow dependency take down parts that barely need it?",
        "needs": [
          "latency-throughput",
          "queueing",
          "stateless-servers",
          "failover"
        ]
      },
      {
        "id": "retry-storms",
        "title": "Retry storms: why a system stays down after the cause is gone",
        "short": "retry storms",
        "question": "Why can trying again keep a system broken after the original fault is fixed?",
        "needs": [
          "queueing",
          "caching",
          "idempotency",
          "timeouts"
        ]
      },
      {
        "id": "overload",
        "title": "Overload: refusing work on purpose",
        "short": "overload",
        "question": "Why does trying to serve everyone sometimes mean serving no one?",
        "needs": [
          "queueing",
          "stateless-servers",
          "caching",
          "hot-spots",
          "queues",
          "retry-storms"
        ]
      },
      {
        "id": "redundancy",
        "title": "Redundancy: why two of everything still goes down",
        "short": "redundancy",
        "question": "Why do systems with two of everything still go down?",
        "needs": [
          "requirements",
          "load-balancing",
          "failover",
          "consensus",
          "sharding",
          "overload"
        ]
      },
      {
        "id": "backups-recovery",
        "title": "Getting the data back",
        "short": "data recovery",
        "question": "What decides whether lost data returns in minutes, in days or never?",
        "needs": [
          "storage-engines",
          "replication",
          "redundancy"
        ]
      },
      {
        "id": "reliability-targets",
        "title": "How reliable is enough, and how would we know?",
        "short": "reliability targets",
        "question": "What is the right amount of failure, who notices it first, and how do they find the cause?",
        "needs": [
          "latency-throughput",
          "requirements",
          "timeouts",
          "redundancy"
        ]
      },
      {
        "id": "safe-releases",
        "title": "Safe releases: shipping a change that may be wrong",
        "short": "safe releases",
        "question": "How do you release something that may be wrong?",
        "needs": [
          "load-balancing",
          "redundancy",
          "reliability-targets"
        ]
      }
    ]
  },
  {
    "id": "structuring-software",
    "title": "Structuring software",
    "summary": "Covers how a system survives change, growth in people and misuse, now that the price of a network boundary is known.",
    "lessons": [
      {
        "id": "boundaries-services",
        "title": "Where to cut: modules, then maybe services",
        "short": "boundaries",
        "question": "Where should a system be divided, and when should a division become a network call?",
        "needs": [
          "transactions",
          "workflows",
          "timeouts",
          "safe-releases"
        ]
      },
      {
        "id": "api-design",
        "title": "API design: promises you cannot easily take back",
        "short": "API design",
        "question": "What makes an interface easy to use correctly for years?",
        "needs": [
          "indexes",
          "idempotency",
          "event-logs",
          "retry-storms",
          "overload",
          "safe-releases",
          "boundaries-services"
        ]
      },
      {
        "id": "live-migration",
        "title": "Live migration: replacing a part while it is in use",
        "short": "live migration",
        "question": "How do you move data and traffic to a new design without stopping?",
        "needs": [
          "data-models",
          "concurrency",
          "sharding",
          "event-logs",
          "safe-releases",
          "api-design"
        ]
      },
      {
        "id": "login-permissions",
        "title": "Who is asking, and what may they do?",
        "short": "permissions",
        "question": "How does each part of a system know who is asking and what they may touch?",
        "needs": [
          "stateless-servers",
          "caching",
          "consistency",
          "api-design"
        ]
      },
      {
        "id": "security",
        "title": "Security: what can an attacker reach?",
        "short": "security",
        "question": "If one part is compromised, what can the attacker reach?",
        "needs": [
          "overload",
          "redundancy",
          "backups-recovery",
          "login-permissions"
        ]
      }
    ]
  },
  {
    "id": "decisions",
    "title": "Making and defending decisions",
    "summary": "Teaches how to choose between designs, write one down, test its claims, and judge one that an agent wrote.",
    "lessons": [
      {
        "id": "comparing-options",
        "title": "Comparing options, including what they cost",
        "short": "comparing options",
        "question": "How do you choose when several designs would work?",
        "needs": [
          "estimating-load",
          "requirements",
          "choosing-database",
          "reliability-targets",
          "boundaries-services"
        ]
      },
      {
        "id": "explaining-design",
        "title": "Explaining a design",
        "short": "design document",
        "question": "How do you present a design so that others can find its flaws?",
        "needs": [
          "requirements",
          "concurrency",
          "hot-spots",
          "idempotency",
          "workflows",
          "overload",
          "comparing-options"
        ]
      },
      {
        "id": "verifying-designs",
        "title": "Testing whether a design does what it claims",
        "short": "design testing",
        "question": "How do you know that the built system has the properties its design promises?",
        "needs": [
          "queueing",
          "concurrency",
          "idempotency",
          "workflows",
          "retry-storms",
          "backups-recovery",
          "reliability-targets",
          "safe-releases",
          "explaining-design"
        ]
      },
      {
        "id": "reviewing-agent-designs",
        "title": "Briefing an agent and reviewing its design",
        "short": "design review",
        "question": "How do you find what is wrong with a design that reads well?",
        "needs": [
          "requirements",
          "estimating-load",
          "concurrency",
          "caching",
          "idempotency",
          "event-logs",
          "retry-storms",
          "backups-recovery",
          "boundaries-services",
          "security",
          "comparing-options",
          "explaining-design",
          "verifying-designs"
        ]
      }
    ]
  },
  {
    "id": "full-designs",
    "title": "Full designs",
    "summary": "Applies the whole method to five unfamiliar systems, each starting from a plausible agent draft with one real flaw.",
    "lessons": [
      {
        "id": "design-file-storage",
        "title": "File storage and sync",
        "short": "file storage",
        "question": "How do you keep a person's files safe for decades and the same on every device?",
        "needs": [
          "transactions",
          "stateless-servers",
          "consistency",
          "failover",
          "event-logs",
          "redundancy",
          "backups-recovery",
          "login-permissions",
          "reviewing-agent-designs"
        ]
      },
      {
        "id": "design-feed",
        "title": "A news feed",
        "short": "news feed",
        "question": "Should a feed be built when someone posts or when someone looks?",
        "needs": [
          "caching",
          "hot-spots",
          "queues",
          "event-logs",
          "api-design",
          "reviewing-agent-designs"
        ]
      },
      {
        "id": "design-chat",
        "title": "Chat",
        "short": "chat",
        "question": "How does a message reach every device, once and in order, when devices keep disappearing?",
        "needs": [
          "stateless-servers",
          "load-balancing",
          "sharding",
          "idempotency",
          "event-logs",
          "retry-storms",
          "overload",
          "reviewing-agent-designs"
        ]
      },
      {
        "id": "design-llm-assistant",
        "title": "An assistant that answers from your documents",
        "short": "LLM assistant",
        "question": "How does a design change when its central part is slow, expensive, variable and sometimes wrong?",
        "needs": [
          "queueing",
          "indexes",
          "caching",
          "choosing-database",
          "event-logs",
          "timeouts",
          "overload",
          "reliability-targets",
          "safe-releases",
          "login-permissions",
          "verifying-designs",
          "reviewing-agent-designs"
        ]
      },
      {
        "id": "design-llm-agent",
        "title": "An agent that acts for hours",
        "short": "LLM agent",
        "question": "How do you give a model real tools when it can crash, wander or be deceived?",
        "needs": [
          "idempotency",
          "workflows",
          "redundancy",
          "login-permissions",
          "security",
          "reviewing-agent-designs",
          "design-llm-assistant"
        ]
      }
    ]
  }
]
export default sections
