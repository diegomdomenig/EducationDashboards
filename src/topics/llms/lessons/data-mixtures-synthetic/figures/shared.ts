/** Muennighoff et al. (2023): effective value of reading U unique tokens for `passes` epochs, in units of U. */
export const R_STAR = 15.4
export const worth = (passes: number, r = R_STAR) => passes <= 1 ? passes : 1 + r * (1 - Math.exp(-(passes - 1) / r))
/** Value of the k-th pass (k = 1 is the first reading), relative to fresh text. */
export const passValue = (k: number, r = R_STAR) => worth(k, r) - worth(k - 1, r)
/** Real text and model-written text keep these colours throughout the lesson. */
export const PEOPLE = 'var(--accent)', MODEL = 'var(--s2)'
export const fmt = (v: number, d = 1) => v.toFixed(d)
export const tokens = (t: number) => t >= 1 ? `${+t.toPrecision(3)}T` : `${Math.round(t * 1000)}B`
