export default {
  "agent-loop": {
    "term": "Agent (control loop)",
    "def": "A program that repeatedly asks a model for the next step, carries it out and returns the result, until the task is done or stopped."
  },
  "tool-call": {
    "term": "Tool",
    "def": "An operation that surrounding code offers to a model and carries out on its request."
  },
  "workspace": {
    "term": "Workspace (sandbox)",
    "def": "A closed, disposable machine in which an agent's code runs."
  },
  "run-record": {
    "term": "Run record",
    "def": "The lasting, append-only account of a run: every decision, result and approval."
  },
  "tool-gateway": {
    "term": "Tool gateway",
    "def": "A service that holds the credentials, checks each requested action against fixed rules and performs it."
  },
  "run-budget": {
    "term": "Run budget",
    "def": "Limits on steps, money and time, counted outside the model, at which a run stops."
  },
  "dangerous-trio": {
    "term": "The dangerous combination (\"lethal trifecta\")",
    "def": "Private data, untrusted content and a way to send data out, all available to one agent."
  },
  "approval-fatigue": {
    "term": "Approval fatigue",
    "def": "Approving without reading, because almost every request is harmless."
  }
}
