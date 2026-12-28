/** Olmo 3 32B on 80 GB H100s, eight to a server. All derived figures in this lesson come from here. */
export const L = 64, D = 5120, P = 32e9, RATE = 1960, GB = 1e9, CHIP = 80
export const FAST = 450, SLOW = 50
export type Cut = 'text' | 'matrix' | 'layer'

/** GB of activations on each GPU for T tokens per GPU: every layer's large results (d + 2F, with Olmo's F = 27,648 = 5.4d), or only its input. */
export const activations = (T: number, recompute: boolean) => 2 * L * T * D * (recompute ? 1 : 11.8) / GB
/** GB of weights, gradients and optimizer state on each GPU when `share` GPUs hold one copy. */
export const state = (share: number) => 16 * P / share / GB
/**
 * GB each GPU exchanges in one step. Text cut: plain copies average gradients (2 x 2P bytes); shared copies fetch the
 * weights for each pass and send the gradients (3 x 2P). Matrix and layer cuts run over eight GPUs, so they carry 8T
 * tokens. Matrix: per layer, two all-reduces forward and two back (six in all if the forward pass is repeated), each
 * costing twice its message.
 */
export const traffic = (cut: Cut, T: number, share = 8, recompute = false) =>
  cut === 'text' ? (share === 1 ? 4 * P * 7 / 8 : 6 * P * (share - 1) / share) / GB
    : cut === 'matrix' ? (recompute ? 12 : 8) * L * 8 * T * D * 2 * 7 / 8 / GB : 2 * 8 * T * D * 2 / GB

/** Olmo's reported speed is that of the real run, waiting included, so this is an upper bound on computing. */
export const compute = (T: number) => T / RATE
export const tokens = (T: number) => T.toLocaleString('en-US')
export const gb = (v: number) => v < 10 ? `${v.toFixed(1)} GB` : `${Math.round(v).toLocaleString('en-US')} GB`
export const secs = (v: number) => v < 1 ? `${v.toFixed(2)} s` : `${v.toFixed(1)} s`

export const STATE = 'var(--s1)', ACTS = 'var(--s7)', TRAFFIC = 'var(--s2)', SAVING = 'var(--s7)', COMPUTE = 'var(--accent)'
