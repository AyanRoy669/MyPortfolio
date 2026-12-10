import type { BunnyContext } from "./bunny.types"

// Every number that shapes BUNNY.EXE's look and movement lives here, so it can be tuned in one place.

export const BUNNY_COLORS = {
  body: "#F4F0E6", // warm cream
  inner: "#E4DCC6", // inner ear shade
  ink: "#090909", // facial details
  yellow: "#FFD600",
  blue: "#304CFF",
  coral: "#FF6045",
} as const

/** SVG drawing space and on-screen size */
export const VIEWBOX = { w: 64, h: 80 }
export const BUNNY_PX = { w: 44, h: 55 } // ~44px wide, readable at 35-45px

// pivots (SVG units) the renderer rotates / scales about
export const PIVOT = {
  feet: { x: 32, y: 81 },
  headNeck: { x: 32, y: 56 },
  earL: { x: 25, y: 37 },
  earR: { x: 40, y: 37 },
  tail: { x: 46, y: 72 },
  shoulderR: { x: 40.5, y: 66 },
  shoulderL: { x: 23.5, y: 66 },
  eyeL: { x: 26.5, y: 46 },
  eyeR: { x: 37.5, y: 46 },
} as const

/** Following: the bunny sits near the real pointer (which stays visible) and chases it with a soft spring. */
export const FOLLOW = {
  offsetX: 30, // feet position relative to the pointer
  offsetY: 32,
  edgeFlipOn: 120, // within this many px of the right edge the bunny hops to the pointer's left side
  edgeFlipOff: 190,
  stiffness: 170,
  damping: 24, // ~0.92 of critical: soft, no jitter
  reducedRate: 18, // reduced motion: simple smoothing instead of a spring
} as const

export const HOP = {
  distance: 120, // far behind the pointer -> hop
  fastDistance: 70, // ...or a bit behind while the pointer is fast
  fastSpeed: 1300, // px/s
  cooldown: 650, // ms between hops
  minMs: 380,
  maxMs: 520,
  maxReach: 260, // a hop covers at most this far; the spring does the rest
  minHeight: 14,
  maxHeight: 30,
  anticipate: 0.16, // fractions of the hop: crouch, fly, land
  land: 0.78,
} as const

export const IDLE = {
  settleMs: 240, // pointer still for this long -> idle
  blinkEvery: [2600, 5600],
  blinkMs: 150,
  twitchEvery: [3200, 7000],
  twitchMs: 240,
  lookEvery: [6500, 11000],
  lookMs: 1500,
  breathPeriod: 3.2, // seconds
} as const

export const SLEEP = {
  afterMs: 10000, // spec: ~8-12 seconds
  zEvery: 1600,
} as const

export const WAKE_MS = 650
export const CLICK_MS = 300

export const REACT = {
  waveMs: 1800,
  docMs: 2300,
  nodMs: 520,
  questionCooldown: 2500,
} as const

/** ear angles in degrees: the left ear stands up, the right one is bent over */
export const EARS = {
  baseL: -4,
  baseR: 10,
  droopL: -34,
  droopR: 40,
} as const

/** How often the hover target's position is re-measured while hovering (ms). */
export const TARGET_REFRESH_MS = 150

/**
 * Which elements trigger which reaction. Anything with `data-bunny="..."` wins; otherwise the first
 * matching selector here is used, so existing sections need no changes.
 */
export const FALLBACK_TARGETS: { selector: string; kind: BunnyContext }[] = [
  { selector: "#work article", kind: "project" },
  { selector: "#stack li", kind: "skill" },
  { selector: "header a, header button", kind: "navigation" },
  { selector: "#contact a, #contact button", kind: "contact" },
  { selector: "footer a", kind: "navigation" },
  { selector: "footer", kind: "footer" },
]

export const EDITABLE_SELECTOR =
  "input, textarea, select, [contenteditable=''], [contenteditable='true'], [data-bunny='text']"
