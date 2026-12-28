export default {
  "agent": { term: "agent", def: "A model run in a loop: it requests an action, receives the result as new text, and continues until it stops or is stopped." },
  "tool-call": { term: "tool call", def: "A request in a fixed text format that names an operation and its arguments, written by the model and executed by another program." },
  "observation": { term: "observation", def: "The text returned to the model after an action, such as a program's output." },
  "harness": { term: "harness", def: "The program around a model that offers tools, executes requests, manages the context and enforces limits." },
  "trajectory": { term: "trajectory", def: "The full record of one run: every model output, action and observation in order." },
  "compaction": { term: "compaction", def: "Replacing a long history with a summary so that a run can continue in a limited context." },
  "subagent": { term: "subagent", def: "A separate run with its own empty context, given one subtask, that returns only a short report." },
}
