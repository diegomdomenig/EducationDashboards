export default {
  "job-queue": { term: "Queue (of jobs)", def: "A stored list of work that has been accepted and is not finished yet." },
  "jobs-table": { term: "Jobs table", def: "A queue kept as rows in the application's own database, so that a job can be saved in the same transaction as the data it belongs to." },
  "producer": { term: "Producer", def: "The program that puts work into a queue." },
  "background-worker": { term: "Worker (background)", def: "A program that takes jobs from a queue and does them, outside any user's request." },
  "backlog": { term: "Backlog", def: "The work that has been accepted and is still waiting." },
  "drain-time": { term: "Drain time", def: "How long a backlog takes to disappear: its size divided by the capacity left over after new arrivals." },
  "acknowledgement": { term: "Acknowledgement", def: "A worker's report that a job is finished, after which the queue may forget it." },
  "job-claim": { term: "Claim (on a job)", def: "A worker's temporary right to one job. If it runs out before the job is reported as finished, another worker may take the job." },
  "at-least-once": { term: "At-least-once delivery", def: "A promise that no job or message is lost, at the price that some arrive more than once." },
  "dead-letter-queue": { term: "Dead-letter queue", def: "The place where jobs go after failing too many times, for a person to examine." },
  "seat-hold": { term: "Hold (on a seat)", def: "A temporary reservation that ends by itself unless the purchase is completed." },
}
