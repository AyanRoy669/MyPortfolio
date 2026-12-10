import { useCallback, useEffect, useRef, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import type { WorkProject } from "@/data/work"
import { EASE } from "@/lib/motion"
import { arcPath, arcX, clamp, fade, homeOf, makeArc, mod, nearest, wheelCopies } from "@/lib/wheel"
import { useElementSize } from "@/hooks/useElementSize"
import { useMediaQuery } from "@/hooks/useMediaQuery"

interface Props {
  projects: WorkProject[]
  activeIndex: number // the selected project (hovering an entry selects it)
  show: boolean
  onSelect: (i: number, dir?: 1 | -1) => void
}

const pad = (n: number) => String(n).padStart(2, "0")
// set to false to stop the mouse wheel rotating the list (the arrows and ↑/↓ keys still work)
const CAPTURE_WHEEL = true

export function ProjectIndex({ projects, activeIndex, show, onSelect }: Props) {
  const wide = useMediaQuery("(min-width: 768px)")
  return (
    <div className="relative flex min-h-0 flex-col bg-paper text-ink md:border-l md:border-line/20">
      <div className="flex items-center justify-between px-5 pt-6 font-mono text-[11px] font-bold uppercase tracking-[0.18em] md:px-10 md:pt-8">
        <span>Project directory</span>
        <span className="text-ink/50">{pad(projects.length)} projects</span>
      </div>
      {wide ? (
        <Wheel projects={projects} activeIndex={activeIndex} show={show} onSelect={onSelect} />
      ) : (
        <List projects={projects} activeIndex={activeIndex} onSelect={onSelect} />
      )}
    </div>
  )
}

/* ---------- phones: a plain tappable list ---------- */

function List({ projects, activeIndex, onSelect }: Omit<Props, "show">) {
  return (
    <nav aria-label="Project directory" className="px-5 pb-6 pt-2">
      <ol>
        {projects.map((p, i) => {
          const active = i === activeIndex
          return (
            <li key={p.id} className="border-t border-line/15 first:border-t-0">
              <button
                type="button"
                data-bunny="project"
                aria-current={active ? "true" : undefined}
                onClick={() => onSelect(i)}
                className="flex w-full items-baseline gap-3 border-l-4 py-4 pl-3 text-left transition-colors duration-300"
                style={{ borderLeftColor: active ? p.color : "transparent" }}
              >
                <span className="font-mono text-[11px] font-bold tabular-nums" style={{ color: active ? p.color : undefined }}>
                  {pad(i + 1)}
                </span>
                <span className="flex flex-col">
                  <span className={`font-accent text-[clamp(32px,8vw,48px)] leading-none tracking-tight ${active ? "text-ink" : "text-ink/40"}`}>{p.title}</span>
                  <span className="mt-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink/55">{p.category}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/* ---------- desktop: an endless wheel on a circular curve ---------- */

function Wheel({ projects, activeIndex, show, onSelect }: Props) {
  const reduce = useReducedMotion()
  const n = projects.length
  const home = homeOf(n)
  const [navRef, size] = useElementSize<HTMLElement>()

  // `pos` is the wheel's position. It only ever counts up or down (never wraps), so the rows glide and never jump.
  const [pos, setPos] = useState(activeIndex + home)
  const [seen, setSeen] = useState(activeIndex)
  if (seen !== activeIndex) {
    // the selection changed. Hovering an entry must not move the list, so only bring the project back
    // into view when it is not visible (for example after using previous/next inside a case study).
    setSeen(activeIndex)
    if (fade(nearest(activeIndex - pos, n), n) < 0.99) setPos(pos + nearest(activeIndex + home - pos, n))
  }
  const posRef = useRef(pos)
  useEffect(() => {
    posRef.current = pos
  })

  const rotate = useCallback(
    (dir: 1 | -1) => {
      const base = Math.round(posRef.current - home) + dir
      posRef.current = base + home
      setPos(base + home)
      onSelect(mod(base, n), dir) // the project now in the middle becomes the selected one
    },
    [home, n, onSelect],
  )

  // Mouse wheel: capture scrolling only when the pointer is over a project row or wheel arrow.
  // The rest of this panel is intentionally left alone so the page can scroll normally.
  useEffect(() => {
    const el = navRef.current
    if (!el || !CAPTURE_WHEEL) return
    let last = 0
    let handled = false
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || !(e.target instanceof Element) || !e.target.closest("[data-wheel]")) return
      e.preventDefault()
      const now = performance.now()
      if (now - last > 180) handled = false // a pause means a new gesture
      last = now
      if (handled || Math.abs(e.deltaY) < 3) return
      handled = true
      rotate(e.deltaY > 0 ? 1 : -1)
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [navRef, rotate])

  const arc = size.w > 0 && size.h > 0 ? makeArc(size.w, size.h) : null
  const rowPx = clamp(size.h * 0.19, 92, 168)
  const innerR = arc ? arc.R - 30 : 0
  const yOf = (o: number) => size.h / 2 + o * rowPx

  const active = projects[activeIndex] as WorkProject
  const oSel = nearest(activeIndex - pos, n)
  const spring = reduce ? { duration: 0.2 } : { type: "spring" as const, stiffness: 120, damping: 20, mass: 0.9 }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      rotate(e.key === "ArrowDown" ? 1 : -1)
    }
  }

  return (
    <nav
      ref={navRef}
      aria-label="Project directory"
      onKeyDown={onKeyDown}
      className="relative min-h-0 flex-1 overflow-hidden"
    >
      {arc && (
        <>
          {/* two concentric circular arcs */}
          <motion.svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 text-ink"
            width={arc.w}
            height={arc.h}
            viewBox={`0 0 ${arc.w} ${arc.h}`}
            initial={{ opacity: 0 }}
            animate={show ? { opacity: 1 } : undefined}
            transition={{ duration: 1, delay: 0.5 }}
          >
            <path d={arcPath(arc)} fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
            <path d={arcPath(arc, innerR)} fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" />
          </motion.svg>

          {/* previous / next: sitting exactly on the inner arc, at its two ends */}
          {([-1, 1] as const).map((d) => {
            const y = d < 0 ? 30 : arc.h - 30
            return (
              <button
                key={d}
                type="button"
                data-wheel
                data-bunny="button"
                aria-label={d < 0 ? "Previous project" : "Next project"}
                onClick={() => rotate(d)}
                className="absolute z-10 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-line/30 bg-paper font-mono text-sm text-ink/60 transition-colors hover:border-line hover:text-ink focus-visible:border-line focus-visible:text-ink focus-visible:outline-none"
                style={{ left: arcX(arc, y, innerR), top: y }}
              >
                <span aria-hidden="true">{d < 0 ? "↑" : "↓"}</span>
              </button>
            )
          })}

          {/* the marker rides the arc to the selected project, in that project's colour */}
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute z-10 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[background-color,box-shadow] duration-500"
            style={{
              backgroundColor: active.color,
              boxShadow: `0 0 0 6px color-mix(in srgb, ${active.color} 28%, transparent)`,
            }}
            initial={false}
            animate={{ left: arcX(arc, yOf(oSel)), top: yOf(oSel), scale: show && fade(oSel, n) > 0.5 ? 1 : 0 }}
            transition={spring}
          />

          {/* every project once per lap of the wheel; copies far from the middle are invisible */}
          <ol>
            {wheelCopies(n, pos).map(({ i, m, o }) => {
              const p = projects[i] as WorkProject
              const y = yOf(o)
              const opacity = fade(o, n)
              const primary = Math.abs(o) <= n / 2 // the copy a keyboard or screen reader should use
              const isActive = i === activeIndex
              return (
                <motion.li
                  key={`${p.id}:${m}`}
                  className="absolute -translate-y-1/2 whitespace-nowrap pl-[30px]"
                  style={{ maxWidth: "74%", pointerEvents: opacity > 0.5 && primary ? "auto" : "none" }}
                  initial={false}
                  animate={{ left: arcX(arc, y), top: y, opacity }}
                  transition={{ left: spring, top: spring, opacity: { duration: 0.35 } }}
                  aria-hidden={primary ? undefined : true}
                >
                  <motion.div
                    data-wheel
                    initial={{ opacity: 0, y: reduce ? 0 : 22 }}
                    animate={show ? { opacity: 1, y: 0 } : undefined}
                    transition={{ duration: 0.7, delay: 0.35 + i * 0.08, ease: EASE }}
                  >
                    <button
                      type="button"
                      data-bunny="project"
                      tabIndex={primary ? 0 : -1}
                      aria-current={isActive ? "true" : undefined}
                      // hovering selects. Only real mouse movement counts, so rows sliding under a still pointer don't
                      onPointerMove={(e) => e.pointerType === "mouse" && (e.movementX !== 0 || e.movementY !== 0) && onSelect(i)}
                      onFocus={() => onSelect(i)}
                      onClick={() => onSelect(i)}
                      className="group flex items-baseline gap-3 py-1 text-left focus-visible:outline-none"
                    >
                      <span
                        className="font-mono text-[11px] font-bold tabular-nums transition-colors duration-500"
                        style={{ color: isActive ? p.color : undefined, opacity: isActive ? 1 : 0.4 }}
                      >
                        {pad(i + 1)}
                      </span>
                      <span className="flex flex-col">
                        <span
                          className={`font-accent text-[clamp(32px,3.6vw,60px)] leading-none tracking-tight transition-colors duration-300 group-focus-visible:underline group-focus-visible:underline-offset-4 ${
                            isActive ? "text-ink" : "text-ink/35 group-hover:text-ink/70"
                          }`}
                          style={{ textDecorationColor: p.color }}
                        >
                          {p.title}
                        </span>
                        <span className={`mt-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors duration-300 ${isActive ? "text-ink/70" : "text-ink/35"}`}>
                          {p.category}
                        </span>
                      </span>
                    </button>
                  </motion.div>
                </motion.li>
              )
            })}
          </ol>
        </>
      )}
    </nav>
  )
}