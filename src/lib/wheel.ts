// Maths for the Work directory's endless wheel and its circular curve. No React in here, so it is easy to test.

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** a mod n that is never negative */
export const mod = (a: number, n: number) => ((a % n) + n) % n

/** wrap d into [-n/2, n/2): how far (in rows) something is from the centre, going the short way round */
export const nearest = (d: number, n: number) => mod(d + n / 2, n) - n / 2

/** With an even number of projects no row sits exactly in the middle, so the wheel rests half a row off-centre. */
export const homeOf = (n: number) => (n % 2 === 0 ? 0.5 : 0)

/** how many rows either side of the centre are visible at once */
export const visibleHalf = (n: number) => Math.min(n / 2, 2.5)

/** 1 in the visible window, fading to 0 at its edge. Also guarantees the same project is never visible twice. */
export const fade = (offset: number, n: number) => clamp((visibleHalf(n) - Math.abs(offset)) * 2, 0, 1)

export interface WheelCopy {
  i: number // which project
  m: number // which lap of the wheel (so every copy has a stable key and nothing ever jumps)
  o: number // offset from the centre, in rows
}

/**
 * The wheel is endless because every project is drawn once per lap. `pos` only ever counts up or down,
 * so each copy slides smoothly and none has to jump from the bottom back to the top.
 */
export function wheelCopies(n: number, pos: number, reach = 4): WheelCopy[] {
  const out: WheelCopy[] = []
  for (let i = 0; i < n; i++) {
    for (let m = Math.ceil((pos - reach - i) / n); m <= Math.floor((pos + reach - i) / n); m++) {
      out.push({ i, m, o: i + m * n - pos })
    }
  }
  return out
}

// ---- the curve: a real circular arc (not a stretched one), bulging to the right ------------------

export interface Arc {
  w: number
  h: number
  cx: number // circle centre (to the left of the panel, often off-screen)
  R: number
}

export function makeArc(w: number, h: number): Arc {
  const R = h * 0.62
  // choose the centre so the arc's two ends sit 7% in from the left edge
  const cx = w * 0.07 - Math.sqrt(R * R - (h / 2) ** 2)
  return { w, h, cx, R }
}

/** x of the arc at height y; `radius` lets a concentric inner arc reuse this */
export const arcX = (a: Arc, y: number, radius = a.R) => a.cx + Math.sqrt(Math.max(0, radius * radius - (y - a.h / 2) ** 2))

/** SVG path of the arc from the top edge to the bottom edge */
export const arcPath = (a: Arc, radius = a.R) =>
  `M ${arcX(a, 0, radius).toFixed(1)} 0 A ${radius.toFixed(1)} ${radius.toFixed(1)} 0 0 1 ${arcX(a, a.h, radius).toFixed(1)} ${a.h}`