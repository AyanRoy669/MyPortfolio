import { useEffect, useRef } from "react"
import { PixelCanvas } from "@/components/ui/pixel-canvas"
import { useIsDark } from "@/hooks/useIsDark"

// Stable arrays: PixelCanvas restarts itself whenever its `colors` prop changes identity
const DARK_COLORS = ["#FFD60A", "#FF5C39", "#2F4BFF"]
const LIGHT_COLORS = ["#FF5C39", "#2F4BFF", "#111111"]

export function PageTrail() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const dark = useIsDark()

  useEffect(() => {
    // PixelCanvas's own container is the first child of our wrapper
    const target = wrapRef.current?.firstElementChild
    if (!target) return

    const onMove = (e: MouseEvent) => {
      target.dispatchEvent(new MouseEvent("mousemove", { clientX: e.clientX, clientY: e.clientY }))
    }
    const onLeave = () => target.dispatchEvent(new MouseEvent("mouseleave"))

    window.addEventListener("mousemove", onMove, { passive: true })
    document.documentElement.addEventListener("mouseleave", onLeave)
    return () => {
      window.removeEventListener("mousemove", onMove)
      document.documentElement.removeEventListener("mouseleave", onLeave)
    }
  }, [dark])

  return (
    <div ref={wrapRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      <PixelCanvas
        key={dark ? "dark" : "light"}
        gap={8}
        speed={0.03}
        colors={dark ? DARK_COLORS : LIGHT_COLORS}
      />
    </div>
  )
}