import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { EASE } from "@/lib/motion"

export interface LightboxPhoto {
  src: string
  caption?: string
}

interface Props {
  photos: LightboxPhoto[]
  index: number
  kicker: string // small line at the top left, e.g. the date and place
  title: string // larger line under it, e.g. the story's headline
  onIndex: (i: number) => void
  onClose: () => void
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** A full-screen photo viewer: caption under the picture, ← → to move, Esc or a click outside to close. */
export function PhotoLightbox({ photos, index, kicker, title, onIndex, onClose }: Props) {
  const reduce = useReducedMotion() ?? false
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const n = photos.length
  const photo = photos[index] as LightboxPhoto

  // keep the latest values for the key handler without re-attaching it
  const live = useRef({ index, n, onIndex, onClose })
  useEffect(() => {
    live.current = { index, n, onIndex, onClose }
  })

  // lock the page behind, hide it from assistive tech, and put everything back on exit
  useEffect(() => {
    const html = document.documentElement
    const root = document.getElementById("root")
    const scrollY = window.scrollY
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const prev = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter }
    html.style.overflow = "hidden"
    html.style.scrollbarGutter = "stable"
    root?.setAttribute("inert", "")
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      html.style.overflow = prev.overflow
      html.style.scrollbarGutter = prev.gutter
      root?.removeAttribute("inert")
      window.scrollTo({ top: scrollY, behavior: "instant" })
      opener?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { index: i, n: count, onIndex: go, onClose: close } = live.current
      if (e.key === "Escape") {
        e.preventDefault()
        close()
      } else if (e.key === "ArrowRight" && count > 1) {
        e.preventDefault()
        go((i + 1) % count)
      } else if (e.key === "ArrowLeft" && count > 1) {
        e.preventDefault()
        go((i - 1 + count) % count)
      } else if (e.key === "Tab") {
        const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
        const first = items[0]
        const last = items[items.length - 1]
        if (!first || !last) return
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const round = "grid size-11 place-items-center rounded-full border border-[#F3EEE3]/50 font-mono text-lg text-[#F3EEE3] transition-colors hover:bg-[#F3EEE3] hover:text-black focus-visible:bg-[#F3EEE3] focus-visible:text-black focus-visible:outline-none"

  return createPortal(
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${title}: photo ${index + 1} of ${n}`}
      className="fixed inset-0 z-[60] flex flex-col bg-black/85 text-[#F3EEE3]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose} // a click on the dark area closes it
    >
      <div className="flex items-start justify-between gap-4 p-5 md:p-8">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest opacity-70">{kicker}</p>
          <p className="mt-1 font-display text-xl font-black uppercase leading-tight md:text-3xl">{title}</p>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onClose()
          }}
          aria-label="Close photo (Escape)"
          data-bunny="button"
          className={`${round} shrink-0`}
        >
          ✕
        </button>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center px-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.figure
            key={index}
            onClick={(e) => e.stopPropagation()}
            className="max-h-full -rotate-1 bg-[#FFFDF6] p-3 text-[#0E0F13] shadow-[0_20px_60px_rgba(0,0,0,0.55)]"
            initial={{ opacity: 0, y: reduce ? 0 : 18, scale: reduce ? 1 : 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : -12 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <img src={photo.src} alt={photo.caption ?? ""} decoding="async" className="mx-auto max-h-[60svh] max-w-[min(86vw,720px)] object-contain" />
            {photo.caption && <figcaption className="px-2 pb-2 pt-4 text-center font-accent text-2xl leading-tight md:text-3xl">{photo.caption}</figcaption>}
          </motion.figure>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-center gap-5 p-6" onClick={(e) => e.stopPropagation()}>
        {n > 1 && (
          <button type="button" aria-label="Previous photo" data-bunny="button" className={round} onClick={() => onIndex((index - 1 + n) % n)}>
            ←
          </button>
        )}
        <p className="font-mono text-xs font-bold tabular-nums tracking-widest">
          {index + 1} / {n}
        </p>
        {n > 1 && (
          <button type="button" aria-label="Next photo" data-bunny="button" className={round} onClick={() => onIndex((index + 1) % n)}>
            →
          </button>
        )}
      </div>
    </motion.div>,
    document.body,
  )
}
