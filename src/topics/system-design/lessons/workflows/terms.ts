export default {
  "workflow": {
    "term": "Workflow",
    "def": "A job of several steps whose progress is stored, so that it can pause, fail and continue."
  },
  "compensation": {
    "term": "Compensating action",
    "def": "A further action that makes up for an earlier step that cannot be rolled back, such as a refund."
  },
  "saga": {
    "term": "Saga",
    "def": "A sequence of separate transactions, each with a compensating action, that either completes or is made good."
  },
  "payment-authorization": {
    "term": "Authorization (of a payment)",
    "def": "A reservation of money on a card, which is later either taken or cancelled."
  },
  "orchestration": {
    "term": "Orchestration",
    "def": "One coordinator tells each part what to do next."
  },
  "choreography": {
    "term": "Choreography",
    "def": "Each part reacts to what another part reports, with no central coordinator."
  },
  "durable-execution": {
    "term": "Durable execution",
    "def": "Running a program so that each completed step is recorded and a new process can continue after a crash."
  }
}
