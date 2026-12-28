export default {
  "activations": { term: "Activations", def: "The numbers a network computes while processing an input, as opposed to its weights, which stay fixed." },
  "mlp": { term: "MLP (feed-forward layer)", def: "The part of a transformer block that works on each position separately: many units each test the vector for a pattern and add a vector when it is present." },
  "neuron": { term: "Neuron (MLP unit)", def: "One hidden unit of an MLP: a direction it reads, a nonlinearity, and a direction it writes." },
  "feature": { term: "Feature", def: "A property of the input that the model represents, usually modelled as a direction in activation space. There is no agreed formal definition." },
  "superposition": { term: "Superposition", def: "Representing more features than there are dimensions by giving them directions that are not all perpendicular. In high dimensions the overlaps can be very small." },
  "interference": { term: "Interference", def: "The error that one active feature causes in the read-out of another because their directions overlap. It can add a false signal or cancel a true one." },
  "polysemantic": { term: "Polysemantic", def: "Said of a neuron that responds to several unrelated things." },
  "sparse-autoencoder": { term: "Sparse autoencoder", def: "A wide layer trained to rebuild a model's activations from a few active units, so that each unit's direction may match one feature." },
}
