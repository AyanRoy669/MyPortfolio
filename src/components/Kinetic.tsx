import { useRef, type ComponentProps } from "react"
import { useInView, useReducedMotion } from "framer-motion"
import { cn } from "@/lib/utils"
import { KineticTextReveal } from "@/components/ui/kinetic-text-reveal"

type Props = Omit<ComponentProps<typeof KineticTextReveal>, "autoPlay">

// Plays the reveal the first time the text scrolls into view
export function Kinetic({ text, className, ...rest }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.6 })
  const reduce = useReducedMotion()

  return (
    <span ref={ref} className={cn("inline-block", className)}>
      {reduce || seen ? (
        reduce ? text : <KineticTextReveal text={text} {...rest} />
      ) : (
        <span aria-hidden="true" className="opacity-0">
          {text}
        </span>
      )}
    </span>
  )
}