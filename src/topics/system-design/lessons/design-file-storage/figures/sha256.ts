/** SHA-256 in hex. The browser's own version is missing on plain http pages, so this is a small one. */
const primes: number[] = []; for (let n = 2; primes.length < 64; n++) if (primes.every(p => n % p)) primes.push(n)
const frac = (v: number) => ((v - Math.floor(v)) * 2 ** 32) | 0, K = primes.map(p => frac(Math.cbrt(p))), H0 = primes.slice(0, 8).map(p => frac(Math.sqrt(p)))
const rot = (v: number, n: number) => (v >>> n) | (v << (32 - n))
export function sha256(text: string) {
  const bytes = [...new TextEncoder().encode(text)], bits = bytes.length * 8
  bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0)
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bits / 2 ** (8 * i)) & 255)
  let H = [...H0]
  for (let o = 0; o < bytes.length; o += 64) {
    const w = Array.from({ length: 16 }, (_, i) => (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3])
    for (let i = 16; i < 64; i++) { const a = w[i - 15], b = w[i - 2]; w[i] = (w[i - 16] + (rot(a, 7) ^ rot(a, 18) ^ (a >>> 3)) + w[i - 7] + (rot(b, 17) ^ rot(b, 19) ^ (b >>> 10))) | 0 }
    let [a, b, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0
    }
    H = [a, b, c, d, e, f, g, h].map((v, i) => (v + H[i]) | 0)
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('')
}
