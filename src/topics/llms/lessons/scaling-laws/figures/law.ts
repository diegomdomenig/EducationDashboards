/** Epoch AI's refit of the Chinchilla data (arXiv 2404.10102), in nats per token. */
export const E = 1.8172, A = 482.01, B = 2085.43, ALPHA = .3478, BETA = .3658
export const sizeError = (n: number) => A * n ** -ALPHA
export const dataError = (d: number) => B * d ** -BETA
export const loss = (n: number, d: number) => E + sizeError(n) + dataError(d)
export const tokensFor = (c: number, n: number) => c / (6 * n)
/** Compute-optimal parameters: alpha A N^-alpha = beta B D^-beta with D = C/6N. */
export const bestSize = (c: number) => ((ALPHA * A) / (BETA * B) * (c / 6) ** BETA) ** (1 / (ALPHA + BETA))
export const bestLoss = (c: number) => { const n = bestSize(c); return loss(n, tokensFor(c, n)) }
/** Compute at which a well-split run reaches this loss. bestLoss falls steadily with compute, so bisect. */
export const computeFor = (l: number) => { let a = 12, b = 40; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (bestLoss(10 ** m) > l) a = m; else b = m } return 10 ** a }
export const tokensToMatch = (n: number, l: number) => ((l - E - sizeError(n)) / B) ** (-1 / BETA)

const sup = (e: number) => String(e).replace(/./g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])
export const flops = (c: number) => { const e = Math.floor(Math.log10(c) + 1e-9), m = +(c / 10 ** e).toFixed(1); return m === 1 ? `10${sup(e)}` : m === 10 ? `10${sup(e + 1)}` : `${m} × 10${sup(e)}` }
/** 2-3 significant digits with T/B/M. */
export const big = (v: number) => { for (const [n, s] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']] as const) if (v >= n * .9995) { const q = v / n; return `${q >= 100 ? Math.round(q).toLocaleString('en-US') : +q.toPrecision(2)}${s}` } return String(Math.round(v)) }
