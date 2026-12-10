import { useRef, type PointerEvent, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { tiltMove, tiltReset } from "@/lib/tilt"

type Props = { children: ReactNode; className?: string; max?: number }

// Wrap a box in <Tilt>. Give the box `shadow-lift transition-shadow duration-300` so its hard
// shadow grows on hover, and give any offset block behind it `group-hover/tilt:` classes.
export function Tilt({ children, className, max = 7 }: Props) {
  const inner = useRef<HTMLDivElement>(null)

  return (
    <div
      className={cn("group/tilt [perspective:1000px] hover:[--lx:12px] hover:[--ly:12px]", className)}
      onPointerMove={(e: PointerEvent<HTMLDivElement>) => inner.current && tiltMove(e, max, inner.current)}
      onPointerLeave={() => inner.current && tiltReset(inner.current)}
    >
      <div ref={inner} className="transition-[rotate] duration-200 ease-out will-change-transform">
        {children}
      </div>
    </div>
  )
}