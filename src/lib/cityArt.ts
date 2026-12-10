// A made-up dark street map, drawn as a handful of SVG paths (no map library, no network).
// Everything is in the same "drawing units" as lib/heart.ts, so the heart route lines up with it.
// The numbers are seeded, so the map looks identical on every load.

export const WORLD = { x0: -1900, y0: -1200, x1: 1900, y1: 1400 }

type P = [number, number]

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n: number) => n.toFixed(1)
const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

// an open curve through the points
function smooth(pts: P[]) {
  const first = pts[0] as P
  let d = `M${f(first[0])} ${f(first[1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i] as P
    const m = mid(p, pts[i + 1] as P)
    d += `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`
  }
  const last = pts[pts.length - 1] as P
  return d + `L${f(last[0])} ${f(last[1])}`
}

// a closed, rounded blob
function blob(r: () => number, cx: number, cy: number, rx: number, ry: number, n = 10) {
  const pts: P[] = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const k = 0.82 + r() * 0.36
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as P
  })
  const m0 = mid(pts[n - 1] as P, pts[0] as P)
  let d = `M${f(m0[0])} ${f(m0[1])}`
  for (let i = 0; i < n; i++) {
    const p = pts[i] as P
    const m = mid(p, pts[(i + 1) % n] as P)
    d += `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`
  }
  return d + "Z"
}

function build() {
  const r = rng(11)
  const rand = (a: number, b: number) => a + (b - a) * r()
  const th = (-17 * Math.PI) / 180
  const cs = Math.cos(th)
  const sn = Math.sin(th)
  const rot = (u: number, v: number): P => [u * cs - v * sn, u * sn + v * cs]
  const inside = (p: P, m = 300) =>
    p[0] > WORLD.x0 - m && p[0] < WORLD.x1 + m && p[1] > WORLD.y0 - m && p[1] < WORLD.y1 + m

  // small streets: a slightly tilted grid with gaps, so the blocks look irregular
  const R = 2700
  let minor = ""
  for (const dir of [0, 1]) {
    for (let a = -R; a < R; a += rand(55, 100)) {
      let b = -R
      while (b < R) {
        const len = rand(120, 420)
        if (r() > 0.13) {
          const p1 = dir ? rot(b, a) : rot(a, b)
          const p2 = dir ? rot(b + len, a) : rot(a, b + len)
          if (inside(mid(p1, p2))) minor += `M${f(p1[0])} ${f(p1[1])}L${f(p2[0])} ${f(p2[1])}`
        }
        b += len
      }
    }
  }

  // buildings: small tilted rectangles, just for texture
  let buildings = ""
  for (let i = 0; i < 1500; i++) {
    const cx = rand(WORLD.x0, WORLD.x1)
    const cy = rand(WORLD.y0, WORLD.y1)
    const w = rand(14, 40) / 2
    const h = rand(12, 30) / 2
    const c = ([[-w, -h], [w, -h], [w, h], [-w, h]] as P[]).map(([x, y]) => {
      const q = rot(x, y)
      return `${f(cx + q[0])} ${f(cy + q[1])}`
    })
    buildings += `M${c.join("L")}Z`
  }

  // main roads: long, gently wobbling lines in both directions
  let major = ""
  for (const y of [-760, -300, 120, 560, 950]) {
    const pts: P[] = []
    for (let x = -2100; x <= 2100; x += 500) pts.push([x, y + rand(-70, 70) + x * 0.04])
    major += smooth(pts)
  }
  for (const x of [-1250, -520, 60, 680, 1320]) {
    const pts: P[] = []
    for (let y = -1400; y <= 1600; y += 450) pts.push([x + rand(-70, 70) - y * 0.05, y])
    major += smooth(pts)
  }

  const rail = smooth([[-2100, -560], [-700, -480], [500, -560], [2100, -450]])
  const river = smooth([[-2100, 1080], [-1200, 820], [-500, 1000], [300, 1180], [1000, 980], [2100, 1250]])
  const lake = blob(r, 1150, -640, 300, 190, 14)
  const parks = [
    blob(r, -1000, -360, 260, 160),
    blob(r, 950, 330, 170, 230),
    blob(r, -380, -900, 300, 110),
    blob(r, -1350, 300, 150, 200),
    blob(r, 1500, -250, 130, 150),
  ].join("")

  return { buildings, minor, major, rail, river, lake, parks }
}

export const CITY = build()