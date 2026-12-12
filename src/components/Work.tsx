import { useCallback, useEffect, useRef, useState } from "react"
import { useInView } from "framer-motion"
import { WORK_PROJECTS } from "@/data/work"
import { ProjectPreview } from "@/components/ProjectPreview"
import { ProjectIndex } from "@/components/ProjectIndex"
import { ProjectCaseStudy } from "@/components/ProjectCaseStudy"

/**
 * Selected work: a split-screen project index (large preview on the left, a curved directory on the right)
 * that opens each project as a full-screen case study.
 *
 * State, kept deliberately small and independent of how a project is presented:
 *   selected  the project shown in the preview. Hovering or focusing an entry selects it, and it stays
 *             selected when the pointer leaves, so "View project" always opens what you were looking at
 *   openId    which project's case study is open, if any
 * To switch to a sliding detail panel later, only the <ProjectCaseStudy> line has to change.
 */
export function Work() {
  const projects = WORK_PROJECTS
  const sectionRef = useRef<HTMLElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const near = useInView(sectionRef, { once: true, margin: "800px 0px" }) // warm the images up before it is on screen
  const show = useInView(sectionRef, { once: true, amount: 0.3 }) // play the entrance when it is seen

  const [selected, setSelected] = useState(0)
  const [direction, setDirection] = useState<1 | -1>(1)
  const [openId, setOpenId] = useState<string | null>(null)
  const [originRect, setOriginRect] = useState<DOMRect | null>(null)

  const active = Math.min(selected, projects.length - 1)
  const selectedRef = useRef(selected)
  useEffect(() => {
    selectedRef.current = selected
  })

  // preload every preview once the section is close, so switching projects never waits on the network
  useEffect(() => {
    if (!near) return
    for (const p of projects) {
      if (!p.image) continue
      const img = new Image()
      img.decoding = "async"
      img.src = p.image.src
    }
  }, [near, projects])

  // hover, keyboard focus, click, tap and the wheel all come through here. `dir` says which way the
  // image reveal travels; without it, a later project reveals upwards and an earlier one downwards.
  const select = useCallback((i: number, dir?: 1 | -1) => {
    const prev = selectedRef.current
    if (i === prev) return
    setDirection(dir ?? (i > prev ? 1 : -1))
    setSelected(i)
  }, [])

  const open = (id: string) => {
    setOriginRect(frameRef.current?.getBoundingClientRect() ?? null)
    const i = projects.findIndex((p) => p.id === id)
    if (i >= 0) setSelected(i)
    setOpenId(id)
  }
  const navigate = (id: string) => {
    const i = projects.findIndex((p) => p.id === id)
    if (i < 0) return
    setDirection(i > selected ? 1 : -1)
    setSelected(i)
    setOpenId(id)
  }
  const getTargetRect = useCallback(() => frameRef.current?.getBoundingClientRect() ?? null, [])
  const closed = useCallback(() => setOpenId(null), [])

  if (projects.length === 0) return null
  const openIndex = openId ? projects.findIndex((p) => p.id === openId) : -1

  return (
    <section ref={sectionRef} id="work" className="border-b-[3px] border-line">
      {/* the header is 80px tall (see scroll-padding-top), so the section fills exactly the rest of the screen */}
      <div className="grid md:h-[calc(100svh-5rem)] md:min-h-[37.5rem] md:grid-cols-[55fr_45fr]">
        <ProjectPreview
          projects={projects}
          activeIndex={active}
          direction={direction}
          show={show}
          frameRef={frameRef}
          onOpen={open}
        />
        <ProjectIndex
          projects={projects}
          activeIndex={active}
          show={show}
          onSelect={select}
        />
      </div>

      {openIndex >= 0 && (
        <ProjectCaseStudy
          projects={projects}
          project={projects[openIndex]!}
          index={openIndex}
          originRect={originRect}
          getTargetRect={getTargetRect}
          onNavigate={navigate}
          onClosed={closed}
        />
      )}
    </section>
  )
}