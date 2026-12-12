import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { animate, motion, useReducedMotion } from "framer-motion"
import type { WorkProject } from "@/data/work"
import { MaskLine } from "@/components/ui/mask-reveal"
import { useFitText } from "@/hooks/useFitText"
import { EASE } from "@/lib/motion"

interface Props {
  projects: WorkProject[]
  project: WorkProject
  index: number
  /** where the preview image was on screen when it was opened: the image flies out from here */
  originRect: DOMRect | null
  /** where the preview image is now, for the flight back when closing */
  getTargetRect: () => DOMRect | null
  onNavigate: (id: string) => void
  /** called once the closing animation has finished; the parent then removes this component */
  onClosed: () => void
}

const pad = (n: number) => String(n).padStart(2, "0")
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface Section {
  key: string
  label: string
  body: ReactNode
}

const colorVars = (p: WorkProject) => ({ "--c": p.color, "--on": p.onColor }) as CSSProperties

/** The fill that sweeps across a row from the left when it is hovered or focused. Put it inside a `group relative overflow-hidden` row. */
function Fill() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 origin-left scale-x-0 bg-[color:var(--c)] transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:scale-x-100 group-focus-within:scale-x-100"
    />
  )
}

export function ProjectCaseStudy({ projects, project, index, originRect, getTargetRect, onNavigate, onClosed }: Props) {
  const reduce = useReducedMotion() ?? false
  const titleId = useId()
  const { boxRef: titleBoxRef, headingRef: titleRef, textRef: titleTextRef } = useFitText(project.title) // one line; shrinks only if it must
  const dialogRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null) // where the big image sits in the layout
  const flyerRef = useRef<HTMLDivElement>(null) // the image while it is travelling between the index and the slot
  const closeRef = useRef<HTMLButtonElement>(null)
  const [closing, setClosing] = useState(false)
  const closingRef = useRef(false)
  // false until the opening flight has landed: the real image waits (hidden) so there is never a double
  const [landed, setLanded] = useState(!originRect || reduce)

  // always call the latest callbacks without restarting an animation that is already running
  const onClosedRef = useRef(onClosed)
  const getTargetRef = useRef(getTargetRect)
  useEffect(() => {
    onClosedRef.current = onClosed
    getTargetRef.current = getTargetRect
  })

  // ---- opening: the image flies from its place in the index to its place in the case study -------
  useLayoutEffect(() => {
    const fly = flyerRef.current
    const slot = slotRef.current
    if (!fly || !slot || !originRect || reduce) return
    const to = slot.getBoundingClientRect()
    const ctrl = animate(
      fly,
      {
        top: [originRect.top, to.top],
        left: [originRect.left, to.left],
        width: [originRect.width, to.width],
        height: [originRect.height, to.height],
      },
      {
        duration: 0.85,
        ease: EASE,
        onComplete: () => {
          // swap the flying copy for the real image in the layout (same pixels, so there is no jump)
          slot.style.visibility = "visible"
          fly.style.visibility = "hidden"
          setLanded(true)
        },
      },
    )
    return () => ctrl.stop()
  }, [originRect, reduce])

  // ---- closing: fly the image back to where it came from, fade the rest ------------------------
  const requestClose = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true
    setClosing(true)
  }, [])

  useLayoutEffect(() => {
    if (!closing) return
    const fly = flyerRef.current
    const slot = slotRef.current
    const scroller = scrollRef.current
    const target = getTargetRef.current()
    const canFly = !reduce && fly && slot && scroller && target && scroller.scrollTop < 60 && !!project.image
    if (!canFly) {
      const t = window.setTimeout(() => onClosedRef.current(), reduce ? 150 : 380)
      return () => window.clearTimeout(t)
    }
    const from = slot.getBoundingClientRect()
    slot.style.visibility = "hidden"
    fly.style.visibility = "visible"
    const ctrl = animate(
      fly,
      {
        top: [from.top, target.top],
        left: [from.left, target.left],
        width: [from.width, target.width],
        height: [from.height, target.height],
      },
      { duration: 0.7, ease: EASE, onComplete: () => onClosedRef.current() },
    )
    return () => ctrl.stop()
  }, [closing, project.image, reduce])

  // ---- page behind: lock scrolling, hide it from assistive tech, restore everything on exit -----
  useEffect(() => {
    const html = document.documentElement
    const root = document.getElementById("root")
    const scrollY = window.scrollY
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const prev = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter }
    html.style.overflow = "hidden"
    html.style.scrollbarGutter = "stable" // keep the scrollbar's space, so nothing behind shifts sideways
    root?.setAttribute("inert", "")
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      html.style.overflow = prev.overflow
      html.style.scrollbarGutter = prev.gutter
      root?.removeAttribute("inert")
      window.scrollTo({ top: scrollY, behavior: "instant" }) // back to exactly where the page was
      opener?.focus({ preventScroll: true })
    }
  }, [])

  // Escape closes; Tab stays inside the dialog
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        requestClose()
        return
      }
      if (e.key !== "Tab") return
      const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter((el) => el.offsetParent !== null)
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
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [requestClose])

  // moving to another project: back to the top of the article
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [project.id])

  // ---- content: only sections that have real content ---------------------------------------------
  const sections: Section[] = []
  const text = (t: string) => <p className="max-w-3xl font-accent text-[clamp(24px,2.5vw,38px)] leading-[1.18]">{t}</p>
  if (project.overview) sections.push({ key: "overview", label: "Overview", body: text(project.overview) })
  if (project.problem) sections.push({ key: "problem", label: "The Problem", body: text(project.problem) })
  if (project.constraint) sections.push({ key: "constraints", label: "Constraints", body: text(project.constraint) })
  if (project.built) sections.push({ key: "built", label: "What I Built", body: text(project.built) })
  if (project.broke) sections.push({ key: "challenges", label: "Challenges", body: text(project.broke) })
  if (project.learned) sections.push({ key: "learnings", label: "Learnings", body: text(project.learned) })
  if (project.stack.length) {
    sections.push({
      key: "stack",
      label: "Technology Stack",
      body: (
        <ul className="flex flex-wrap gap-2">
          {project.stack.map((s) => (
            <li key={s} className="border border-line/40 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors duration-300 group-hover:border-[color:var(--on)]">
              {s}
            </li>
          ))}
        </ul>
      ),
    })
  }
  if (project.gallery?.length) {
    sections.push({
      key: "gallery",
      label: "Project Gallery",
      body: (
        <div className="grid gap-4 sm:grid-cols-2">
          {project.gallery.map((g) => (
            <img key={g.src} src={g.src} alt={g.alt} loading="lazy" decoding="async" className="w-full border border-line/20 object-cover" />
          ))}
        </div>
      ),
    })
  }
  if (project.link) {
    sections.push({
      key: "links",
      label: "External Links",
      body: (
        <a
          href={project.link.href}
          target="_blank"
          rel="noopener noreferrer"
          data-bunny="button"
          className="group inline-flex items-center gap-3 border border-line px-5 py-3 font-mono text-xs font-bold uppercase tracking-widest transition-colors hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper focus-visible:outline-none"
        >
          {project.link.label}
          <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
        </a>
      ),
    })
  }

  const prev = projects[(index - 1 + projects.length) % projects.length] as WorkProject
  const next = projects[(index + 1) % projects.length] as WorkProject

  return createPortal(
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-[60]">
      {/* paper background fades in under the flying image */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-paper"
        initial={{ opacity: 0 }}
        animate={{ opacity: closing ? 0 : 1 }}
        transition={{ duration: closing ? 0.6 : 0.5, ease: EASE }}
      />

      <motion.div
        ref={scrollRef}
        className="absolute inset-0 overflow-y-auto overscroll-contain text-ink"
        initial={{ opacity: 0 }}
        animate={{ opacity: closing ? 0 : 1 }}
        transition={{ duration: closing ? 0.25 : 0.45, delay: closing || reduce ? 0 : 0.35 }}
      >
        {/* top bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line/25 bg-paper px-4 py-3 md:px-10">
          <button
            type="button"
            onClick={requestClose}
            data-bunny="button"
            className="font-mono text-xs font-bold uppercase tracking-widest transition-opacity hover:opacity-60 focus-visible:underline focus-visible:underline-offset-4 focus-visible:outline-none"
          >
            ← All projects
          </button>
          <p className="font-mono text-xs font-bold uppercase tracking-widest">
            Project {pad(index + 1)} / {pad(projects.length)}
          </p>
          <button
            ref={closeRef}
            type="button"
            onClick={requestClose}
            data-bunny="button"
            aria-label="Close project (Escape)"
            className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest transition-opacity hover:opacity-60 focus-visible:underline focus-visible:underline-offset-4 focus-visible:outline-none"
          >
            <span className="hidden border border-line/40 px-1.5 py-0.5 text-[10px] sm:inline">Esc</span>
            Close ✕
          </button>
        </header>

        <motion.div key={project.id} initial={{ opacity: reduce ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
          {/* opening view */}
          <section className="grid gap-8 px-4 pb-16 pt-8 md:grid-cols-12 md:gap-10 md:px-10 md:pt-10">
            <div className="flex flex-col justify-between gap-8 md:col-span-5">
              <div ref={titleBoxRef}>
                <span
                  className="inline-block px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-widest"
                  style={{ background: project.color, color: project.onColor }}
                >
                  {project.status}
                </span>
                <h2 ref={titleRef} id={titleId} className="mt-6 whitespace-nowrap font-accent leading-[0.86] tracking-tight">
                  <MaskLine delay={0.3}>
                    <span ref={titleTextRef} className="inline-block">
                      {project.title}
                    </span>
                  </MaskLine>
                </h2>
                <MaskLine delay={0.5} className="mt-6 max-w-md text-lg md:text-xl">
                  <p>{project.tagline}</p>
                </MaskLine>
              </div>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line/25 pt-6 font-mono text-xs font-bold uppercase tracking-wider">
                <div>
                  <dt className="text-ink/50">Category</dt>
                  <dd className="mt-1">{project.category}</dd>
                </div>
                <div>
                  <dt className="text-ink/50">Status</dt>
                  <dd className="mt-1">{project.status}</dd>
                </div>
              </dl>
            </div>

            <div className="md:col-span-7">
              <div
                ref={slotRef}
                className="relative aspect-[4/3] w-full overflow-hidden bg-ink/10 md:aspect-auto md:h-[calc(100svh-9.5rem)] md:min-h-[420px]"
                style={{ visibility: landed ? "visible" : "hidden" }}
              >
                {project.image ? (
                  <img src={project.image.src} alt={project.image.alt} decoding="async" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-surface font-mono text-xs font-bold uppercase text-ink/55">Preview image missing</div>
                )}
              </div>
            </div>
          </section>

          {/* the story: every row is full width and fills with the project's colour on hover */}
          <div>
            {sections.map((s, i) => (
              <motion.section
                key={s.key}
                className="group relative overflow-hidden border-t border-line/25"
                style={colorVars(project)}
                initial={{ opacity: 0, y: reduce ? 0 : 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ root: scrollRef, once: true, amount: 0.2 }}
                transition={{ duration: 0.7, ease: EASE }}
              >
                <Fill />
                <div className="relative grid gap-4 px-4 py-12 transition-colors duration-300 group-hover:text-[color:var(--on)] md:grid-cols-12 md:gap-10 md:px-10 md:py-16">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-widest transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:translate-x-2 md:col-span-4">
                    <span className="text-[color:var(--c)] transition-colors duration-300 group-hover:text-[color:var(--on)]">{pad(i + 1)}</span> — {s.label}
                  </h3>
                  <div className="transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:translate-x-3 md:col-span-8">{s.body}</div>
                </div>
              </motion.section>
            ))}
          </div>

          {/* previous / next / back */}
          <nav aria-label="More projects" className="mt-8 grid border-t border-line/25 md:grid-cols-2">
            {[
              { p: prev, dir: "Previous", arrow: "←" },
              { p: next, dir: "Next", arrow: "→" },
            ].map(({ p, dir, arrow }, k) => (
              <button
                key={dir}
                type="button"
                onClick={() => onNavigate(p.id)}
                data-bunny="button"
                style={colorVars(p)}
                className={`group relative overflow-hidden px-4 py-10 text-left focus-visible:outline-none md:px-10 md:py-14 ${
                  k === 1 ? "border-t border-line/25 md:border-l md:border-t-0 md:text-right" : ""
                }`}
              >
                <Fill />
                <span className="relative block transition-colors duration-300 group-hover:text-[color:var(--on)] group-focus-visible:text-[color:var(--on)]">
                  <span className="block font-mono text-xs font-bold uppercase tracking-widest opacity-60">
                    {k === 0 && `${arrow} `}
                    {dir} project
                    {k === 1 && ` ${arrow}`}
                  </span>
                  <span className="mt-3 block font-accent text-[clamp(40px,5vw,84px)] leading-none">{p.title}</span>
                  <span className="mt-2 block font-mono text-[11px] font-bold uppercase tracking-widest opacity-60">{p.category}</span>
                </span>
              </button>
            ))}
          </nav>
          <div className="border-t border-line/25 px-4 py-10 text-center md:px-10">
            <button
              type="button"
              onClick={requestClose}
              data-bunny="button"
              className="border border-line px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest transition-colors hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper focus-visible:outline-none"
            >
              Back to all projects
            </button>
          </div>
        </motion.div>
      </motion.div>

      {/* the travelling image: it starts exactly on top of the index preview, so opening feels like entering the project.
          It is also used for the flight back when closing. */}
      {project.image && !reduce && (
        <div
          ref={flyerRef}
          aria-hidden="true"
          className="pointer-events-none fixed z-20 overflow-hidden"
          style={
            originRect
              ? { top: originRect.top, left: originRect.left, width: originRect.width, height: originRect.height }
              : { visibility: "hidden" }
          }
        >
          <img src={project.image.src} alt="" decoding="async" className="h-full w-full object-cover" />
        </div>
      )}
    </div>,
    document.body,
  )
}