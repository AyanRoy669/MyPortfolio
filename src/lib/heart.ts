export type Pt = { x: number; y: number }

const K = 36 // drawing units per heart unit
const SAMPLES = 480
const M_PER_UNIT = 2 // how many real metres one drawing unit covers: the heart spans about 2.3 km

// the classic heart curve, starting at the bottom tip and going once around (clockwise on screen)
function raw(t: number): Pt {
  const x = 16 * Math.sin(t) ** 3
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
  return { x: x * K, y: -y * K }
}

const pts: Pt[] = Array.from({ length: SAMPLES + 1 }, (_, i) => raw(Math.PI + (i / SAMPLES) * 2 * Math.PI))

// cumulative length along the curve, so a position can be given as a fraction of the route
const cum: number[] = [0]
for (let i = 1; i < pts.length; i++) {
  const a = pts[i - 1] as Pt
  const b = pts[i] as Pt
  cum.push((cum[i - 1] as number) + Math.hypot(b.x - a.x, b.y - a.y))
}
const total = cum[cum.length - 1] as number

export const ROUTE_POINTS: Pt[] = pts
export const HEART_CENTER: Pt = { x: 0, y: 91 }
export const HEART_SIZE = { w: 1152, h: 1041 }
export const HEART_METERS = { w: HEART_SIZE.w * M_PER_UNIT, h: HEART_SIZE.h * M_PER_UNIT }

function locate(a: number) {
  const target = Math.min(1, Math.max(0, a)) * total
  let lo = 0
  let hi = cum.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if ((cum[mid] as number) <= target) lo = mid
    else hi = mid
  }
  const c0 = cum[lo] as number
  const c1 = cum[hi] as number
  return { lo, hi, f: c1 === c0 ? 0 : (target - c0) / (c1 - c0) }
}

// a: 0 (bottom tip) .. 1 (back at the tip). angle: direction of travel, in degrees
export function pointAt(a: number): Pt & { angle: number } {
  const { lo, hi, f } = locate(a)
  const p0 = pts[lo] as Pt
  const p1 = pts[hi] as Pt
  return {
    x: p0.x + (p1.x - p0.x) * f,
    y: p0.y + (p1.y - p0.y) * f,
    angle: (Math.atan2(p1.x - p0.x, -(p1.y - p0.y)) * 180) / Math.PI,
  }
}

// the stretch of route from the start up to fraction a
export function routeUpTo(a: number): Pt[] {
  const { hi } = locate(a)
  const end = pointAt(a)
  const head = pts.slice(0, hi)
  return head.length ? [...head, { x: end.x, y: end.y }] : [pts[0] as Pt, { x: end.x, y: end.y }]
}

// drawing units -> [longitude, latitude] around `home`
export function toLngLat(p: Pt, home: { lat: number; lng: number }): [number, number] {
  const east = p.x * M_PER_UNIT
  const north = -(p.y - HEART_CENTER.y) * M_PER_UNIT
  const lat = home.lat + north / 111320
  const lng = home.lng + east / (111320 * Math.cos((home.lat * Math.PI) / 180))
  return [lng, lat]
}