import { forwardRef, useImperativeHandle, useRef } from "react"
import type { FxEvent } from "./bunny.types"

export interface BunnyEffectsHandle {
  spawn: (e: FxEvent, now: number) => void
  /** Advances every live effect. Called once per frame by the animation loop. */
  update: (now: number) => void
}

type Kind = "particle" | "sparkle" | "zzz" | "question" | "arrow" | "ghost"

interface Item {
  el: SVGGElement | null
  on: boolean
  t0: number
  dur: number
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  scale: number
}

// Every effect element is created once and reused, so nothing is allocated while animating.
const POOL_SIZE: Record<Kind, number> = { particle: 9, sparkle: 3, zzz: 3, question: 1, arrow: 1, ghost: 2 }
const KINDS = Object.keys(POOL_SIZE) as Kind[]

const makeItem = (): Item => ({ el: null, on: false, t0: 0, dur: 1, x: 0, y: 0, vx: 0, vy: 0, rot: 0, scale: 1 })

const bell = (p: number, rise = 0.2) => (p < rise ? p / rise : 1 - (p - rise) / (1 - rise)) // 0 -> 1 -> 0

export const BunnyEffects = forwardRef<BunnyEffectsHandle>(function BunnyEffects(_, ref) {
  const pools = useRef<Record<Kind, Item[]> | null>(null)
  if (pools.current === null) {
    pools.current = Object.fromEntries(KINDS.map((k) => [k, Array.from({ length: POOL_SIZE[k] }, makeItem)])) as Record<Kind, Item[]>
  }

  useImperativeHandle(ref, () => {
    const all = pools.current as Record<Kind, Item[]>

    // take a free item, or recycle the oldest one
    const acquire = (kind: Kind, now: number, dur: number) => {
      const list = all[kind]
      let item = list.find((i) => !i.on)
      if (!item) item = list.reduce((a, b) => (a.t0 <= b.t0 ? a : b))
      item.on = true
      item.t0 = now
      item.dur = dur
      item.vx = 0
      item.vy = 0
      item.rot = 0
      item.scale = 1
      return item
    }

    return {
      spawn(e, now) {
        switch (e.type) {
          case "particles":
            // two or three tiny puffs of dust
            for (let k = 0; k < 3; k++) {
              const it = acquire("particle", now, 420 + Math.random() * 120)
              it.x = e.x + (k - 1) * 5
              it.y = e.y - 1
              it.vx = (k - 1) * 26 + (Math.random() - 0.5) * 10
              it.vy = -34 - Math.random() * 14
            }
            break
          case "sparkle": {
            const it = acquire("sparkle", now, 520)
            it.x = e.x
            it.y = e.y
            break
          }
          case "zzz": {
            const it = acquire("zzz", now, 1900)
            it.x = e.x
            it.y = e.y
            it.scale = 0.8 + Math.random() * 0.25
            break
          }
          case "question": {
            const it = acquire("question", now, 1100)
            it.x = e.x
            it.y = e.y
            break
          }
          case "arrow": {
            const it = acquire("arrow", now, 800)
            it.x = e.x
            it.y = e.y
            it.rot = e.angle ?? 0
            break
          }
          case "trail": {
            const it = acquire("ghost", now, 260)
            it.x = e.x
            it.y = e.y
            break
          }
        }
      },

      update(now) {
        for (const kind of KINDS) {
          for (const it of all[kind]) {
            if (!it.on || !it.el) continue
            const p = (now - it.t0) / it.dur
            if (p >= 1) {
              it.on = false
              it.el.setAttribute("opacity", "0")
              continue
            }
            let tx = it.x
            let ty = it.y
            let rot = 0
            let sc = 1
            let op = 1
            switch (kind) {
              case "particle": {
                const t = (now - it.t0) / 1000
                tx += it.vx * t
                ty += it.vy * t + 0.5 * 160 * t * t // a little gravity
                sc = 1 - 0.4 * p
                op = 1 - p
                break
              }
              case "sparkle":
                sc = Math.sin(Math.PI * Math.min(1, p * 1.2))
                rot = 45 * p
                op = 1 - p * p
                break
              case "zzz":
                ty -= 20 * p
                tx += 7 * p + Math.sin(p * 6) * 1.5
                sc = it.scale * (0.8 + 0.5 * p)
                op = bell(p, 0.2) * 0.9
                break
              case "question":
                ty -= 9 * p
                rot = Math.sin(p * 9) * 8
                op = bell(p, 0.15)
                break
              case "arrow":
                rot = it.rot
                sc = 0.9
                tx += Math.cos((it.rot * Math.PI) / 180) * 7 * p
                ty += Math.sin((it.rot * Math.PI) / 180) * 7 * p
                op = bell(p, 0.25)
                break
              case "ghost":
                op = 0.22 * (1 - p)
                break
            }
            it.el.setAttribute("transform", `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)})`)
            it.el.setAttribute("opacity", op.toFixed(3))
          }
        }
      },
    }
  }, [])

  // attach each pooled <g> to its slot
  const slot = (kind: Kind, i: number) => (el: SVGGElement | null) => {
    const list = pools.current?.[kind]
    const item = list?.[i]
    if (item) item.el = el
  }
  const range = (k: Kind) => Array.from({ length: POOL_SIZE[k] }, (_, i) => i)

  return (
    <svg className="bunny-fx" aria-hidden="true" focusable="false">
      {range("ghost").map((i) => (
        <g key={`g${i}`} ref={slot("ghost", i)} opacity="0">
          <g className="bunny-ghost">
            <ellipse cx="0" cy="-8" rx="11" ry="8" />
            <ellipse cx="0" cy="-27" rx="11.5" ry="10" />
            <rect x="-8" y="-52" width="5" height="20" rx="2.5" />
            <rect x="3" y="-50" width="5" height="18" rx="2.5" transform="rotate(14 5 -32)" />
          </g>
        </g>
      ))}
      {range("particle").map((i) => (
        <g key={`p${i}`} ref={slot("particle", i)} opacity="0">
          <circle className="bunny-fx-soft" r="2.3" />
        </g>
      ))}
      {range("sparkle").map((i) => (
        <g key={`s${i}`} ref={slot("sparkle", i)} opacity="0">
          <path className="bunny-fx-yellow" d="M0 -7L1.9 -1.9L7 0L1.9 1.9L0 7L-1.9 1.9L-7 0L-1.9 -1.9Z" />
        </g>
      ))}
      {range("zzz").map((i) => (
        <g key={`z${i}`} ref={slot("zzz", i)} opacity="0">
          <text className="bunny-fx-text" fontSize="13">z</text>
        </g>
      ))}
      {range("question").map((i) => (
        <g key={`q${i}`} ref={slot("question", i)} opacity="0">
          <text className="bunny-fx-text bunny-fx-question" fontSize="17">?</text>
        </g>
      ))}
      {range("arrow").map((i) => (
        <g key={`a${i}`} ref={slot("arrow", i)} opacity="0">
          <path className="bunny-fx-stroke" d="M0 0H12M7.5 -4.5L12 0L7.5 4.5" />
        </g>
      ))}
    </svg>
  )
})
