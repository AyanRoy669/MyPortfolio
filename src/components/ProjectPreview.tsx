import { useRef, type CSSProperties, type RefObject } from "react"
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion"
import type { WorkProject } from "@/data/work"
import { MaskChars } from "@/components/ui/mask-reveal"
import { EASE } from "@/lib/motion"

interface Props {
  projects: WorkProject[]
  activeIndex: number
  direction: 1 | -1 // which way the image reveal travels (later project = up from the bottom)
  show: boolean // the section has scrolled into view: play the entrance
  frameRef: RefObject<HTMLDivElement | null> // the image frame, measured by Work for the open/close transition
  onOpen: (id: string) => void
}

const pad = (n: number) => String(n).padStart(2, "0")

/** One image layer. A new project's layer is revealed through a mask while the old one stays beneath it. */
function ImageLayer({ project, direction, reduce }: { project: WorkProject; direction: number; reduce: boolean }) {
  return (
    <motion.div
      className="absolute inset-0"
      custom={direction}
      initial="enter"
      animate="center"
      exit="exit"
      style={{ zIndex: 2 }}
      variants={
        reduce
          ? {
              enter: { opacity: 0 },
              center: { opacity: 1, transition: { duration: 0.25 } },
              exit: { opacity: 1, zIndex: 1, transition: { duration: 0.25, zIndex: { duration: 0 } } },
            }
          : {
              enter: (d: number) => ({ clipPath: d > 0 ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)" }),
              center: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 0.8, ease: EASE } },
              // the outgoing image drifts up in scale and stays put underneath until the new one has covered it
              exit: { scale: 1.06, zIndex: 1, transition: { duration: 0.9, ease: EASE, zIndex: { duration: 0 } } },
            }
      }
    >
      {project.image ? (
        <motion.img
          src={project.image.src}
          alt={project.image.alt}
          draggable={false}
          decoding="async"
          fetchPriority="high"
          className="h-full w-full object-cover"
          initial={reduce ? false : { scale: 1.14 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      ) : (
        // no image registered for this project: say so instead of showing something unrelated
        <div className="grid h-full w-full place-items-center bg-surface p-8 text-center text-ink">
          <div>
            <p className="font-accent text-[clamp(40px,6vw,96px)] leading-none">{project.title}</p>
            <p className="mt-4 font-mono text-xs font-bold uppercase text-ink/55">Preview image missing</p>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export function ProjectPreview({ projects, activeIndex, direction, show, frameRef, onOpen }: Props) {
  const reduce = useReducedMotion() ?? false
  const project = projects[activeIndex] as WorkProject

  // pointer parallax: motion values + springs, so moving the mouse never re-renders React
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const sx = useSpring(px, { stiffness: 110, damping: 22, mass: 0.5 })
  const sy = useSpring(py, { stiffness: 110, damping: 22, mass: 0.5 })
  const rect = useRef<{ r: DOMRect; t: number } | null>(null)

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return
    const now = performance.now()
    if (!rect.current || now - rect.current.t > 300) rect.current = { r: e.currentTarget.getBoundingClientRect(), t: now }
    const { r } = rect.current
    // at most about 8px of travel, in the opposite direction to the pointer
    px.set(-((e.clientX - r.left) / r.width - 0.5) * 16)
    py.set(-((e.clientY - r.top) / r.height - 0.5) * 16)
  }
  const onLeave = () => {
    rect.current = null
    px.set(0)
    py.set(0)
  }

  return (
    <div
      ref={frameRef}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="relative aspect-[4/3] w-full overflow-hidden bg-ink/90 md:aspect-auto md:h-full"
    >
      {/* the image stack: the whole frame is unmasked once, when the section first appears */}
      <motion.div
        className="absolute inset-0"
        initial={{ clipPath: reduce ? "inset(0% 0% 0% 0%)" : "inset(0% 0% 100% 0%)", opacity: reduce ? 0 : 1 }}
        animate={show ? { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 } : undefined}
        transition={{ duration: reduce ? 0.25 : 1, ease: EASE }}
      >
        <motion.div className="absolute inset-0" style={reduce ? undefined : { x: sx, y: sy, scale: 1.04 }}>
          <AnimatePresence initial={false} custom={direction}>
            <ImageLayer key={project.id} project={project} direction={direction} reduce={reduce} />
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* soft scrims keep the cream text readable on any image */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[3] h-28 bg-gradient-to-b from-black/35 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-2/5 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />

      <div className="pointer-events-none absolute inset-0 z-[4] flex flex-col justify-between p-5 text-[#F3EEE3] md:p-10">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em]">Ayan.Roy — Selected work</p>

        <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="font-accent text-[clamp(72px,11.5vw,196px)] leading-[0.82] tracking-tight">
            <span className="sr-only">Selected work</span>
            <MaskChars text="Works." show={show} delay={0.25} />
          </h2>

          {/* project info: re-written in step with the image */}
          <motion.div
            className="pointer-events-auto w-full max-w-xs lg:w-auto lg:pb-3 lg:text-right"
            initial={{ opacity: 0, y: reduce ? 0 : 16 }}
            animate={show ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.7, delay: 0.7, ease: EASE }}
            aria-live="polite"
          >
            <div className="flex items-center gap-3 font-mono text-xs font-bold uppercase tracking-widest lg:justify-end">
              <span className="relative inline-flex h-4 overflow-hidden tabular-nums">
                <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                  <motion.span
                    key={project.id}
                    initial={{ y: reduce ? 0 : direction > 0 ? "100%" : "-100%", opacity: reduce ? 0 : 1 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: reduce ? 0 : direction > 0 ? "-100%" : "100%", opacity: reduce ? 0 : 1 }}
                    transition={{ duration: 0.5, ease: EASE }}
                    className="block leading-4"
                  >
                    {pad(activeIndex + 1)}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span className="opacity-60">/ {pad(projects.length)}</span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: reduce ? 0 : 14 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.5, delay: 0.12, ease: EASE } }}
                exit={{ opacity: 0, y: reduce ? 0 : -10, transition: { duration: 0.2 } }}
              >
                <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: project.color }}>
                  {project.category}
                </p>
                <p className="mt-1 font-accent text-3xl leading-tight md:text-4xl">{project.title}</p>
              </motion.div>
            </AnimatePresence>

            <button
              type="button"
              onClick={() => onOpen(project.id)}
              data-bunny="button"
              style={{ "--c": project.color, "--on": project.onColor } as CSSProperties}
              className="group mt-4 inline-flex items-center gap-2 border border-[#F3EEE3]/70 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-widest transition-colors duration-300 hover:border-[color:var(--c)] hover:bg-[color:var(--c)] hover:text-[color:var(--on)] focus-visible:border-[color:var(--c)] focus-visible:bg-[color:var(--c)] focus-visible:text-[color:var(--on)] focus-visible:outline-none"
            >
              View project
              <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                ↗
              </span>
              <span className="sr-only">: {project.title}</span>
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  )
}