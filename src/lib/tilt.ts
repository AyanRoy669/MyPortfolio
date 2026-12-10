import type { PointerEvent } from "react"

const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

// Leans the target so the side under the pointer tilts away from you.
// Uses the CSS `rotate` property, so it combines with any `transform` already on the element.
export function tiltMove(e: PointerEvent<HTMLElement>, max = 7, target: HTMLElement = e.currentTarget) {
  if (reduce || e.pointerType !== "mouse") return
  const r = e.currentTarget.getBoundingClientRect()
  const px = (e.clientX - r.left) / r.width - 0.5 // -0.5 left ... 0.5 right
  const py = (e.clientY - r.top) / r.height - 0.5 // -0.5 top ... 0.5 bottom
  const rx = -py * max * 2
  const ry = px * max * 2
  const angle = Math.hypot(rx, ry)
  target.style.setProperty("rotate", angle < 0.01 ? "none" : `${rx} ${ry} 0 ${angle}deg`)
}

export function tiltReset(target: HTMLElement) {
  target.style.setProperty("rotate", "none")
}