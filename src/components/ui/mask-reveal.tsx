import { motion, useReducedMotion } from "framer-motion"
import { EASE } from "@/lib/motion"

interface LineProps {
  children: React.ReactNode
  show?: boolean // false = keep hidden (waiting to be seen)
  delay?: number
  duration?: number
  className?: string
}

/** Text that rises into view from behind a mask (a line, a heading, a paragraph). */
export function MaskLine({ children, show = true, delay = 0, duration = 0.85, className = "" }: LineProps) {
  const reduce = useReducedMotion()
  return (
    // the small padding stops the mask from clipping ascenders and descenders
    <span className={`block overflow-hidden pb-[0.12em] pt-[0.06em] -mb-[0.12em] -mt-[0.06em] ${className}`}>
      <motion.span
        className="block"
        initial={reduce ? { opacity: 0 } : { y: "112%" }}
        animate={show ? (reduce ? { opacity: 1 } : { y: 0 }) : undefined}
        transition={{ duration: reduce ? 0.2 : duration, delay: reduce ? 0 : delay, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  )
}

interface CharsProps {
  text: string
  show?: boolean
  delay?: number
  stagger?: number
  className?: string
}

/** A heading whose letters rise one after another from behind a mask. */
export function MaskChars({ text, show = true, delay = 0, stagger = 0.05, className = "" }: CharsProps) {
  const reduce = useReducedMotion()
  return (
    <span className={className} aria-hidden="true">
      {Array.from(text).map((ch, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.14em] pt-[0.1em] -mb-[0.14em] -mt-[0.1em] align-bottom">
          <motion.span
            className="inline-block"
            initial={reduce ? { opacity: 0 } : { y: "115%" }}
            animate={show ? (reduce ? { opacity: 1 } : { y: 0 }) : undefined}
            transition={{ duration: reduce ? 0.2 : 0.9, delay: reduce ? 0 : delay + i * stagger, ease: EASE }}
          >
            {ch === " " ? "\u00A0" : ch}
          </motion.span>
        </span>
      ))}
    </span>
  )
}
