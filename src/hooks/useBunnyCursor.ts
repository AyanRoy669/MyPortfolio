import { useEffect, useRef } from "react"
import { BunnyEngine } from "@/components/bunny/bunny.engine"
import { EDITABLE_SELECTOR, FALLBACK_TARGETS, TARGET_REFRESH_MS } from "@/components/bunny/bunny.constants"
import type { BunnyContext, BunnyState, FxEvent, Pose } from "@/components/bunny/bunny.types"

interface Options {
  enabled: boolean
  reduced: boolean
  onFrame: (pose: Pose, state: BunnyState, now: number) => void
  onFx: (e: FxEvent) => void
}

const KINDS: readonly BunnyContext[] = [
  "button", "contact", "download", "project", "navigation", "skill", "timeline", "footer", "text",
]

/** Which reaction an element asks for: its own data-bunny attribute first, then the fallback selectors. */
function resolveTarget(start: Element | null): { el: Element; kind: BunnyContext } | null {
  if (!start) return null
  const tagged = start.closest("[data-bunny]")
  if (tagged) {
    const v = tagged.getAttribute("data-bunny") as BunnyContext
    if (KINDS.includes(v)) return { el: tagged, kind: v }
  }
  for (const f of FALLBACK_TARGETS) {
    const el = start.closest(f.selector)
    if (el) return { el, kind: f.kind }
  }
  return null
}

/**
 * Wires the real pointer to the BunnyEngine and runs the animation loop.
 * Nothing here causes a React render: pointer events only update the engine's numbers, and each
 * frame the result goes straight to the SVG (via onFrame).
 */
export function useBunnyCursor({ enabled, reduced, onFrame, onFx }: Options) {
  // always call the latest callbacks without restarting the loop
  const frameRef = useRef(onFrame)
  const fxRef = useRef(onFx)
  useEffect(() => {
    frameRef.current = onFrame
    fxRef.current = onFx
  })

  useEffect(() => {
    if (!enabled) return

    const engine = new BunnyEngine()
    engine.onFx = (e) => fxRef.current(e)
    engine.setReduced(reduced)
    engine.setViewport(window.innerWidth, window.innerHeight)

    // --- what is under the pointer
    let hoverEl: Element | null = null // the raw element under the pointer
    let hit: { el: Element; kind: BunnyContext } | null = null // the element that triggers a reaction
    let hitKey = 0
    let overEditable = false
    let dragging = false
    let lastRefresh = 0

    const centre = (el: Element) => {
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }
    const pushTarget = (now: number) => {
      if (!hit) return engine.setTarget(null, now)
      const c = centre(hit.el)
      engine.setTarget({ key: hitKey, kind: hit.kind, x: c.x, y: c.y }, now)
    }
    const updateHover = (el: Element | null, now: number) => {
      overEditable = !!el?.closest(EDITABLE_SELECTOR)
      const next = overEditable ? null : resolveTarget(el)
      if (next?.el !== hit?.el) {
        hit = next
        if (hit) hitKey++
        pushTarget(now)
      }
      engine.setSuppressed(overEditable || dragging)
    }

    // --- events
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      const now = performance.now()
      engine.pointerMove(e.clientX, e.clientY, now)
      dragging = (e.buttons & 1) === 1 // selecting text / dragging: stay out of the way
      const el = e.target instanceof Element ? e.target : null
      if (el !== hoverEl) {
        hoverEl = el
        updateHover(el, now)
      } else engine.setSuppressed(overEditable || dragging)
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0 || overEditable) return
      engine.pointerDown(performance.now())
    }
    const onUp = () => {
      dragging = false
      engine.setSuppressed(overEditable)
    }
    const onLeave = () => {
      engine.setVisible(false)
      hoverEl = null
      hit = null
      engine.setTarget(null, performance.now())
    }
    const onResize = () => engine.setViewport(window.innerWidth, window.innerHeight)

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("pointerup", onUp, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })
    document.documentElement.addEventListener("mouseleave", onLeave)

    // --- the loop
    let raf = 0
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame)
      // re-measure the hovered element a few times a second (it moves when the page scrolls)
      if (hit && t - lastRefresh > TARGET_REFRESH_MS) {
        lastRefresh = t
        pushTarget(t)
      }
      const pose = engine.step(t)
      frameRef.current(pose, engine.state, t)
    }
    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }
    const onVisibility = () => (document.hidden ? stop() : start())
    document.addEventListener("visibilitychange", onVisibility)
    start()

    return () => {
      stop()
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("resize", onResize)
      document.documentElement.removeEventListener("mouseleave", onLeave)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [enabled, reduced])
}
