import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import {
  AnimatePresence, motion, useInView, useMotionValueEvent, useReducedMotion, useScroll,
} from "framer-motion"
import { Kinetic } from "@/components/Kinetic"
import { MAP_IMAGE, STOPS, asPhoto, type Stop } from "@/data/journeyMap"
import { PhotoLightbox } from "@/components/PhotoLightbox"
import { CITY, WORLD } from "@/lib/cityArt"
import { HEART_CENTER, HEART_SIZE, ROUTE_POINTS, pointAt, routeUpTo, type Pt } from "@/lib/heart"

const PINK = "#FF4DA6"
const N = STOPS.length
const INTRO = 1.2 // scroll spent growing the map from a small card to full screen, before the first stop
const OUTRO = 1 // scroll spent zooming back out to the whole heart after the last stop
const TOTAL = N - 1 + INTRO + OUTRO // the whole journey, in "screens" of scrolling
// the arrow chases your scroll position but has a speed limit, so a fast scroll can't rush past a pin
const MAX_SPEED = 2.4 // fastest the arrow ever travels, in stops per second
const PIN_SPEED = 0.6 // slowest, right at a pin: this is the "resistance"
const PIN_ZONE = 0.3 // how close to a pin (in stops) the slowing applies
const TAP_BASE_MS = 1200 // tapping a pin or timeline marker: base time...
const TAP_PER_STOP_MS = 800 // ...plus this per stop travelled (bigger = slower)
const FOCUS_MULT = 1.5 // how much closer "following a stop" is than "the whole heart" (lower = less zoom)

// where each stop sits along the heart (0 = bottom tip, 1 = back at the tip)
const ARCS = STOPS.map((_, i) => 0.03 + (i / Math.max(1, N - 1)) * 0.94)
const STOP_PT = ARCS.map((a) => pointAt(a))
const ROUTE_D = "M" + ROUTE_POINTS.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")
const toPoints = (pts: Pt[]) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smooth = (t: number) => t * t * (3 - 2 * t)

// scroll position u (0..N-1) -> place along the heart; eased so the arrow lingers at each stop
function arcAt(u: number) {
  const i = clamp(Math.floor(u), 0, N - 2)
  const t = smooth(clamp(u - i, 0, 1))
  const a0 = ARCS[i] as number
  const a1 = ARCS[i + 1] as number
  return a0 + (a1 - a0) * t
}

const TILTS = ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3"]

// a small framed photo with its caption underneath; clicking it opens the full-size viewer
function Photo({ photo, tilt, onOpen }: { photo: { src: string; caption?: string }; tilt: string; onOpen: () => void }) {
  const [bad, setBad] = useState(false)
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={bad}
      data-bunny="button"
      aria-label={photo.caption ? `Open photo: ${photo.caption}` : "Open photo"}
      className={`max-w-[6rem] flex-1 basis-0 border-[3px] border-[color:var(--jm-line)] bg-[color:var(--jm-panel)] p-1.5 text-left transition-transform duration-300 hover:rotate-0 hover:scale-105 focus-visible:rotate-0 focus-visible:scale-105 focus-visible:outline-none ${
        bad ? "cursor-default" : "cursor-zoom-in"
      } ${photo.caption ? "pb-0" : ""} ${tilt}`}
    >
      <span className="block aspect-[4/5] overflow-hidden">
        {bad ? (
          <span className="grid h-full place-items-center px-1 text-center font-mono text-[9px] font-bold uppercase opacity-50">Add photo</span>
        ) : (
          <img src={photo.src} alt="" loading="lazy" onError={() => setBad(true)} className="h-full w-full object-cover" />
        )}
      </span>
      {photo.caption && <span className="block px-1 py-2.5 text-center break-words font-accent text-[13px] leading-tight">{photo.caption}</span>}
    </button>
  )
}

/* ---------- the section ---------- */

export function Journey() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)
  const headRef = useRef<HTMLDivElement>(null) // the heading block
  const boxRef = useRef<HTMLDivElement>(null) // the map window: small card -> full screen
  const vigRef = useRef<HTMLDivElement>(null) // soft edge while the map is small
  const shadeRef = useRef<HTMLDivElement>(null) // dark side shade behind the story card
  const fogRef = useRef<HTMLDivElement>(null) // fog: darkens everything except around the arrow
  const fillRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLSpanElement>(null)

  const worldRef = useRef<SVGGElement>(null)
  const glowRef = useRef<SVGPolylineElement>(null)
  const coreRef = useRef<SVGPolylineElement>(null)
  const pinEls = useRef<(HTMLDivElement | null)[]>([])
  const arrowEl = useRef<HTMLDivElement>(null)
  const arrowInner = useRef<HTMLDivElement>(null)
  const lastTrail = useRef(-1)
  const lastWorld = useRef("")

  const size = useRef({ w: 0, h: 0, hb: 0 }) // hb = bottom edge of the heading
  const cam = useRef({ x: 0, y: 0, lz: 0, pl: 0, pb: 0, ready: false }) // lz = log of the zoom-in
  const uTarget = useRef(0) // where the scroll says we are (0..N-1)
  const uSmooth = useRef(0) // what we show (eased)
  const autoLvl = useRef(0) // 0 = whole heart ... 1 = following a stop, driven by scroll
  const override = useRef<number | null>(null) // set by the zoom buttons, cleared by scrolling
  const lvlS = useRef(0)
  const introP = useRef(0) // 0 -> 1 while the map grows (scroll-driven)
  const outroP = useRef(0) // 0 -> 1 while it zooms back out after the last stop (scroll-driven)
  const lastT = useRef(0)
  const activeRef = useRef(0)
  const showRef = useRef(false)

  // "finished" handling: once you've completed the journey and scrolled past it, it shrinks to one screen
  const sectionRef = useRef<HTMLElement>(null)
  const reached = useRef(false) // the arrow has reached the end and the map has zoomed back out
  const frozen = useRef(false) // collapsed: ignore scrolling, show the finished look
  const nextTopBefore = useRef<number | null>(null)
  const pendingStop = useRef<number | null>(null) // set when a pin/button is used while collapsed
  const [collapsed, setCollapsed] = useState(false)

  const reduce = useReducedMotion()
  const inView = useInView(stickyRef, { margin: "200px 0px" })
  const [active, setActive] = useState(0)
  const [showCard, setShowCard] = useState(false)
    const [lightbox, setLightbox] = useState<number | null>(null) // which photo of the current stop is open full-size

  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ["start start", "end end"] })

  const applyScroll = useCallback((v: number) => {
    if (frozen.current) return
    const s = clamp(v, 0, 1) * TOTAL
    introP.current = smooth(clamp(s / INTRO, 0, 1))
    outroP.current = smooth(clamp((s - INTRO - (N - 1)) / OUTRO, 0, 1))
    autoLvl.current = introP.current * (1 - outroP.current)
    uTarget.current = clamp(s - INTRO, 0, N - 1)
    override.current = null
  }, [])

  useMotionValueEvent(scrollYProgress, "change", applyScroll)

  // where the journey sits on the page, so a position s (0..TOTAL) can be turned into a scroll position
  const geometry = useCallback(() => {
    const el = wrapRef.current
    if (!el) return null
    return { top: el.getBoundingClientRect().top + window.scrollY, span: el.offsetHeight - window.innerHeight }
  }, [])

  // our own scroll animation (the browser's "smooth" can't be slowed down). "instant" stops the
  // html { scroll-behavior: smooth } rule in index.css from smoothing every single frame again.
  const scrollAnim = useRef(0)
  const scrollToS = useCallback((target: number, ms: number) => {
    const g = geometry()
    if (!g) return
    const to = g.top + (target / TOTAL) * g.span
    const from = window.scrollY
    cancelAnimationFrame(scrollAnim.current)
    if (reduce || Math.abs(to - from) < 2) {
      window.scrollTo({ top: to, behavior: "instant" })
      return
    }
    const t0 = performance.now()
    const stepFrame = (now: number) => {
      const t = clamp((now - t0) / ms, 0, 1)
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 // slow start, slow finish
      window.scrollTo({ top: from + (to - from) * e, behavior: "instant" })
      if (t < 1) scrollAnim.current = requestAnimationFrame(stepFrame)
    }
    scrollAnim.current = requestAnimationFrame(stepFrame)
  }, [geometry, reduce])

  // start over from the small map and travel to stop i: no rewinding, the arrow is put back at the start first
  const beginFrom = useCallback((i: number) => {
    const g = geometry()
    if (!g) return
    reached.current = false
    window.scrollTo({ top: g.top, behavior: "instant" }) // the small-map screen
    uSmooth.current = 0
    uTarget.current = 0
    scrollToS(INTRO + i, Math.min(7000, TAP_BASE_MS + TAP_PER_STOP_MS * (INTRO + i)))
  }, [geometry, scrollToS])

  // tapping a pin / timeline marker: travel there slowly (the further, the longer)
  const goTo = useCallback((i: number) => {
    if (collapsed) {
      // the long scroll track was removed after you finished: put it back, then start over
      pendingStop.current = i
      frozen.current = false
      reached.current = false
      setCollapsed(false)
      return
    }
    const g = geometry()
    if (!g) return
    const now = ((window.scrollY - g.top) / g.span) * TOTAL
    scrollToS(INTRO + i, Math.min(7000, TAP_BASE_MS + TAP_PER_STOP_MS * Math.abs(INTRO + i - now)))
  }, [collapsed, geometry, scrollToS])

  // the "View journey map" button: always starts from the beginning, never rewinds from the end
  const restart = useCallback(() => {
    if (collapsed) goTo(0)
    else beginFrom(0)
  }, [collapsed, goTo, beginFrom])

  // once you have finished and scrolled past the journey, shrink its long scroll track to one screen,
  // so scrolling back up passes over it normally instead of rewinding the map
  useEffect(() => {
    if (collapsed) return
    const onScroll = () => {
      const el = wrapRef.current
      if (!reached.current || !el || el.getBoundingClientRect().bottom > -50) return
      const next = sectionRef.current?.nextElementSibling
      nextTopBefore.current = next ? next.getBoundingClientRect().top : null
      setCollapsed(true)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [collapsed])

  useLayoutEffect(() => {
    if (collapsed) {
      // freeze on the finished look (arrow at the last stop, map zoomed back out)
      frozen.current = true
      introP.current = 1
      outroP.current = 1
      autoLvl.current = 0
      uTarget.current = N - 1
      uSmooth.current = N - 1
      override.current = null
      // the section above just got shorter: scroll by the same amount so the page doesn't jump
      const next = sectionRef.current?.nextElementSibling
      if (next && nextTopBefore.current !== null) {
        window.scrollBy({ top: next.getBoundingClientRect().top - nextTopBefore.current, behavior: "instant" })
      }
    } else if (pendingStop.current !== null) {
      const i = pendingStop.current
      pendingStop.current = null
      beginFrom(i)
    }
  }, [collapsed, beginFrom])

  // start in sync with the scroll position, and keep the pinned area's size up to date
  useEffect(() => {
    applyScroll(scrollYProgress.get())
    uSmooth.current = uTarget.current
    lvlS.current = autoLvl.current
    activeRef.current = Math.round(uTarget.current)
    showRef.current = autoLvl.current > 0.6
    setActive(activeRef.current)
    setShowCard(showRef.current)
    const el = stickyRef.current
    if (!el) return
    const head = headRef.current
    const measure = () => {
      const hb = head ? head.getBoundingClientRect().bottom - el.getBoundingClientRect().top : 0
      size.current = { w: el.clientWidth, h: el.clientHeight, hb }
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (head) ro.observe(head)
    return () => ro.disconnect()
  }, [scrollYProgress, applyScroll])

  // the animation loop: only runs while the section is on screen
  useEffect(() => {
    if (!inView) return
    let raf = 0
    lastT.current = performance.now()
    const tick = () => {
      const { w, h, hb } = size.current
      if (w && h) {
        const nowT = performance.now()
        const dt = Math.min((nowT - lastT.current) / 1000, 0.05)
        lastT.current = nowT
        // the arrow chases the scroll position, but with a speed limit that drops near each pin
        const diff = uTarget.current - uSmooth.current
        const dPin = Math.abs(uSmooth.current - Math.round(uSmooth.current))
        const limit = (PIN_SPEED + (MAX_SPEED - PIN_SPEED) * smooth(clamp(dPin / PIN_ZONE, 0, 1))) * dt
        uSmooth.current += reduce ? diff : clamp(diff * 0.14, -limit, limit)

        // the zoom-out at the end waits until the arrow has actually arrived at the last stop
        const arrived = 1 - clamp((uTarget.current - uSmooth.current) / 0.4, 0, 1)
        const want = override.current ?? introP.current * (1 - outroP.current * arrived)
        lvlS.current += (want - lvlS.current) * (reduce ? 1 : 0.12)
        const lvl = lvlS.current

        // the story card and current stop follow what is on screen, not where the scrollbar is
        const idx = Math.round(uSmooth.current)
        if (idx !== activeRef.current) { activeRef.current = idx; setActive(idx) }
        const sc = lvl > 0.6
        if (sc !== showRef.current) { showRef.current = sc; setShowCard(sc) }
        if (!reached.current && uSmooth.current > N - 1.05 && outroP.current > 0.98 && lvl < 0.05) reached.current = true
        const g = clamp(lvl, 0, 1) // 0 = small card under the heading, 1 = full screen

        const a = arcAt(uSmooth.current)
        const p = pointAt(a)

        // the map window: starts as a small card under the heading, grows to fill the screen
        const sw = Math.min(w - 24, 860)
        const sh = Math.max(200, h - hb - 120)
        const bw = sw + (w - sw) * g
        const bh = sh + (h - sh) * g
        const box = boxRef.current
        if (box) {
          box.style.left = `${(((w - sw) / 2) * (1 - g)).toFixed(1)}px`
          box.style.top = `${((hb + 24) * (1 - g)).toFixed(1)}px`
          box.style.width = `${bw.toFixed(1)}px`
          box.style.height = `${bh.toFixed(1)}px`
        }

        // heading fades out as the map grows; edges go from soft to sharp; the side shade comes in
        const hf = clamp(1 - g * 2.5, 0, 1)
        if (headRef.current) {
          headRef.current.style.opacity = hf.toFixed(3)
          headRef.current.style.transform = `translateY(${((hf - 1) * 36).toFixed(1)}px)`
        }
        if (vigRef.current) vigRef.current.style.opacity = (1 - g).toFixed(3)
        if (shadeRef.current) shadeRef.current.style.opacity = g.toFixed(3)

        // camera: from the whole heart (lvl 0) to following the arrow (lvl 1)
        const sFit = Math.min((0.8 * bw) / HEART_SIZE.w, (0.8 * bh) / HEART_SIZE.h)
        const mix = clamp(1 - lvl, 0, 1)
        const wide = w >= 1024
        const f = clamp(lvl, 0, 1)
        const t = {
          x: p.x * (1 - mix) + HEART_CENTER.x * mix,
          y: p.y * (1 - mix) + HEART_CENTER.y * mix,
          lz: Math.log(FOCUS_MULT) * lvl,
          pl: wide ? bw * 0.26 * f : 0, // leaves room for the story card on desktop
          pb: wide ? 0 : bh * 0.36 * f, // ...and on phones
        }
        const c = cam.current
        if (!c.ready) {
          Object.assign(c, t, { ready: true })
        } else {
          const e = reduce ? 1 : 0.1
          c.x += (t.x - c.x) * e
          c.y += (t.y - c.y) * e
          c.lz += (t.lz - c.lz) * e
          c.pl += (t.pl - c.pl) * e
          c.pb += (t.pb - c.pb) * e
        }

        // world -> screen (inside the map window): scale s around the camera centre
        const s = sFit * Math.exp(c.lz)
        const cx = (bw + c.pl) / 2
        const cy = (bh - c.pb) / 2
        const world = `translate(${(cx - c.x * s).toFixed(2)} ${(cy - c.y * s).toFixed(2)}) scale(${s.toFixed(4)})`
        if (world !== lastWorld.current) {
          lastWorld.current = world
          worldRef.current?.setAttribute("transform", world)
        }
        const sx = (q: Pt) => (cx + (q.x - c.x) * s).toFixed(1)
        const sy = (q: Pt) => (cy + (q.y - c.y) * s).toFixed(1)

        STOP_PT.forEach((q, i) => {
          const el = pinEls.current[i]
          if (!el) return
          el.style.transform = `translate(${sx(q)}px, ${sy(q)}px) translate(-50%, -100%)`
          // 0 -> 1 as the arrow arrives at this stop (only once the map has grown); index.css turns it into size + label
          const near = smooth(clamp(1 - Math.abs(uSmooth.current - i) / 0.4, 0, 1)) * g
          el.style.setProperty("--jm-p", near.toFixed(3))
        })
        const fog = fogRef.current
        if (fog) {
          fog.style.setProperty("--fx", `${sx(p)}px`)
          fog.style.setProperty("--fy", `${sy(p)}px`)
          fog.style.setProperty("--fr", `${clamp(bh * 0.17, 90, 190).toFixed(0)}px`) // radius of the lit area
          fog.style.setProperty("--fa", (g * g).toFixed(3)) // fog thickness: none while the map is small
        }
        if (arrowEl.current) arrowEl.current.style.transform = `translate(${sx(p)}px, ${sy(p)}px) translate(-50%, -50%)`
        if (arrowInner.current) arrowInner.current.style.rotate = `${p.angle.toFixed(1)}deg`

        if (Math.abs(a - lastTrail.current) > 0.0006) {
          lastTrail.current = a
          const pts = toPoints(routeUpTo(a))
          glowRef.current?.setAttribute("points", pts)
          coreRef.current?.setAttribute("points", pts)
        }

        const pr = (uSmooth.current / Math.max(1, N - 1)) * 100
        if (fillRef.current) fillRef.current.style.width = `${pr}%`
        if (ringRef.current) ringRef.current.style.left = `${pr}%`
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, reduce])

  const zoom = (d: number) => {
    override.current = clamp((override.current ?? autoLvl.current) + d, 0, 1.4)
  }

  const stop = STOPS[active] as Stop

  const controls = [
    { label: "Zoom in", text: "+", run: () => zoom(0.25) },
    { label: "Zoom out", text: "−", run: () => zoom(-0.25) },
    { label: "Focus on the current stop", text: "◎", run: () => (override.current = 1) },
    { label: "See the whole heart", text: "♥", run: () => (override.current = 0) },
  ]

  return (
    <section ref={sectionRef} id="journey" className="border-b-[3px] border-line">
      <div ref={wrapRef} className="relative" style={{ height: collapsed ? "100svh" : `${TOTAL * 100 + 100}vh` }}>
        <div ref={stickyRef} className="jm-stage sticky top-0 h-svh overflow-hidden">
          {/* heading: shares the first screen with the small map, then fades as the map grows */}
          <div
            ref={headRef}
            className="pointer-events-none absolute inset-x-0 top-0 z-20 mx-auto max-w-7xl px-4 pt-24 md:px-8"
          >
            <h2 className="mt-2 font-display text-[clamp(40px,7vw,104px)] font-black uppercase leading-[0.9] tracking-tighter">
              <Kinetic text="Career" />{" "}
              <span className="font-accent font-normal normal-case italic">
                <Kinetic text="journey" delay={0.25} maskClassName="pr-[0.25em] -mr-[0.25em]" className="text-[#FF4DA6]" />
              </span>
            </h2>
            <p className="mt-4 max-w-xl text-base md:text-lg">
              Scroll to travel along the path, or tap a pin.
            </p>
          </div>

          {/* the map window: a small card under the heading that grows to fill the screen */}
          <div ref={boxRef} className="absolute left-0 top-0 overflow-hidden">
          {/* the map: a drawn dark street map, moved and zoomed by one transform */}
          <svg className="absolute inset-0 h-full w-full" role="img" aria-label="Heart-shaped map of my journey">
            <g ref={worldRef}>
              <rect x={WORLD.x0} y={WORLD.y0} width={WORLD.x1 - WORLD.x0} height={WORLD.y1 - WORLD.y0} style={{ fill: "var(--jm-bg)" }} />
              {MAP_IMAGE ? (
                <image
                  href={MAP_IMAGE.src} x={MAP_IMAGE.x} y={MAP_IMAGE.y} width={MAP_IMAGE.w} height={MAP_IMAGE.h}
                  preserveAspectRatio="xMidYMid slice"
                  style={{ filter: "invert(1) hue-rotate(180deg) brightness(0.6) saturate(0.55) contrast(0.95)" }}
                />
              ) : (
                <>
                  <path d={CITY.buildings} style={{ fill: "var(--jm-building)" }} />
                  <path d={CITY.minor} fill="none" strokeWidth={5} style={{ stroke: "var(--jm-road)" }} />
                  <path d={CITY.river} fill="none" strokeWidth={80} strokeLinecap="round" style={{ stroke: "var(--jm-water)" }} />
                  <path d={CITY.lake} style={{ fill: "var(--jm-water)" }} />
                  <path d={CITY.parks} style={{ fill: "var(--jm-green)" }} />
                  <path d={CITY.rail} fill="none" strokeWidth={3} strokeDasharray="14 10" style={{ stroke: "var(--jm-rail)" }} />
                  <path d={CITY.major} fill="none" strokeWidth={15} style={{ stroke: "var(--jm-casing)" }} />
                  <path d={CITY.major} fill="none" strokeWidth={11} style={{ stroke: "var(--jm-major)" }} />
                </>
              )}
              <path
                d={ROUTE_D} fill="none" strokeWidth={3} strokeDasharray="2 9"
                strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ stroke: "var(--jm-route)" }}
              />
              <polyline
                ref={glowRef} fill="none" stroke={PINK} strokeOpacity={0.28} strokeWidth={16}
                strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
              />
              <polyline
                ref={coreRef} fill="none" stroke={PINK} strokeWidth={4.5}
                strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
              />
            </g>
          </svg>
          <div
            ref={vigRef}
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,var(--jm-bg)_78%)]"
          />

          {/* pins and the arrow are HTML so they stay the same size at any zoom */}
          {STOPS.map((st, i) => (
            <div
              key={st.id}
              ref={(el) => { pinEls.current[i] = el }}
              className="absolute left-0 top-0"
              style={{ zIndex: i === active ? 5 : 1, willChange: "transform" }}
            >
              <button
                type="button"
                className="jm-pin"
                data-on={String(showCard && i === active)}
                aria-label={`Go to ${st.place}`}
                onClick={() => goTo(i)}
              >
                <svg viewBox="-26 -68 52 70" width="40" height="54" aria-hidden="true">
                  <path d="M0 0C-10-14-24-26-24-42a24 24 0 1 1 48 0C24-26 10-14 0 0Z" fill={st.color} stroke="#0E0F13" strokeWidth="3" />
                  <circle cy="-42" r="15" fill="#F3EEE3" />
                  <text y="-35" textAnchor="middle" fontSize="18">{st.emoji}</text>
                </svg>
                <span className="jm-label">{st.place}</span>
              </button>
            </div>
          ))}
          <div ref={fogRef} className="jm-fog pointer-events-none absolute inset-0 z-[8]" />
          <div ref={arrowEl} className="pointer-events-none absolute left-0 top-0 z-[9]" style={{ willChange: "transform" }}>
            <div ref={arrowInner} className="jm-arrow">
              <svg viewBox="-34 -34 68 68" width="88" height="88" aria-hidden="true">
                <circle r="30" fill={PINK} fillOpacity=".18" />
                <circle r="14" fill="#F3EEE3" stroke="#0E0F13" strokeWidth="3" />
                <path d="M0 -9L8 8L0 3L-8 8Z" fill={PINK} />
              </svg>
            </div>
          </div>
          <div
            ref={shadeRef}
            className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(90deg,rgba(var(--jm-fog),0.7),transparent_45%)] opacity-0 lg:block"
          />
          </div>

          {/* shown while the map is small (at the start and the end): jumps straight to the first stop */}
          <button
            type="button"
            onClick={restart}
            tabIndex={showCard ? -1 : 0}
            className={`absolute bottom-[104px] left-1/2 z-10 -translate-x-1/2 border-[3px] border-[color:var(--jm-line)] bg-[color:var(--jm-panel)] px-5 py-2.5 font-mono text-sm font-black uppercase text-[color:var(--jm-ink)] shadow-[5px_5px_0_0_#FF4DA6] transition-[opacity,background-color,color] duration-300 hover:bg-[#FF4DA6] hover:text-black ${showCard ? "pointer-events-none opacity-0" : "opacity-100"}`}
          >
            View journey map ↓
          </button>

          {/* zoom and focus controls */}
          <div className={`absolute right-4 top-24 z-10 flex flex-col gap-2 transition-opacity duration-300 ${showCard ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            {controls.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={c.run}
                aria-label={c.label}
                title={c.label}
                className="grid size-11 place-items-center border-[3px] border-[color:var(--jm-line)] bg-[color:var(--jm-panel)] text-xl font-black text-[color:var(--jm-ink)] transition-colors hover:bg-[#FF4DA6] hover:text-black"
              >
                {c.text}
              </button>
            ))}
          </div>

          {/* story card: appears once the map has zoomed in */}
          <div className="pointer-events-none absolute inset-x-3 bottom-24 z-10 lg:inset-x-auto lg:bottom-auto lg:left-8 lg:top-1/2 lg:w-[26.875rem] lg:-translate-y-1/2">
            <AnimatePresence mode="wait">
              {showCard && (
                <motion.article
                  key={stop.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -24 }}
                  transition={{ duration: 0.3 }}
                  className="pointer-events-auto max-h-[44vh] overflow-y-auto border-[3px] border-[color:var(--jm-line)] bg-[color:var(--jm-panel)] text-[color:var(--jm-ink)] shadow-[8px_8px_0_0_#FF4DA6] lg:max-h-[72vh]"
                >
                  <div
                    className="flex items-center justify-between gap-3 border-b-[3px] border-[color:var(--jm-line)] px-4 py-3 text-black"
                    style={{ background: stop.color }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 place-items-center border-[3px] border-black bg-[#F3EEE3] text-2xl">
                        {stop.emoji}
                      </span>
                      <div>
                        <p className="font-display text-lg font-black uppercase leading-tight">{stop.place}</p>
                        <p className="font-mono text-xs font-bold uppercase">{stop.date}</p>
                      </div>
                    </div>
                    <p className="font-mono text-xs font-bold">
                      {String(active + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
                    </p>
                  </div>

                  <div className="p-5">
                    <h3 className="font-display text-3xl font-black uppercase leading-[0.95] tracking-tight">{stop.title}</h3>
                    <p className="mt-3 text-base leading-relaxed opacity-85">{stop.story}</p>

                    {stop.links && stop.links.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {stop.links.map((link) => (
                          <a
                            key={link.label}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block border-[3px] border-[color:var(--jm-line)] px-3 py-2 font-mono text-xs font-bold uppercase transition-all duration-300 hover:-translate-y-1 hover:bg-[#B388FF] hover:text-black"
                          >
                            {link.label} ↗
                          </a>
                        ))}
                      </div>
                    )}

                    {stop.images.length > 0 && (
                      <>
                        <p className="mt-5 font-mono text-xs font-bold uppercase text-[#FF4DA6]">Gallery</p>
                        <div className="mt-3 flex gap-3 px-1 pb-2 pt-1">
                          {stop.images.map((img, i) => {
                            const photo = asPhoto(img)
                            return <Photo key={photo.src} photo={photo} tilt={TILTS[i % TILTS.length] as string} onOpen={() => setLightbox(i)} />
                          })}
                        </div>
                      </>
                    )}
                  </div>
                </motion.article>
              )}
            </AnimatePresence>
          </div>

          {/* timeline */}
          <div data-bunny="timeline" className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-4 border-[3px] border-[color:var(--jm-line)] bg-[color:var(--jm-panel)] px-4 py-3 text-[color:var(--jm-ink)] shadow-[5px_5px_0_0_#FF4DA6]">
            <div className="relative h-6 w-[min(44vw,260px)]">
              <div className="absolute left-0 right-0 top-1/2 h-[3px] -translate-y-1/2 bg-[color:var(--jm-line)] opacity-25" />
              <div ref={fillRef} className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 bg-[#FF4DA6]" style={{ width: 0 }} />
              {STOPS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`${s.place}, ${s.date}`}
                  className={`absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 border-2 border-[color:var(--jm-line)] transition-[scale,background-color] duration-300 ${i === active ? "scale-150" : ""}`}
                  style={{ left: `${(i / Math.max(1, N - 1)) * 100}%`, background: i <= active ? s.color : "var(--jm-panel)" }}
                />
              ))}
              <span
                ref={ringRef}
                className="pointer-events-none absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[color:var(--jm-line)] transition-colors duration-300"
                style={{ left: 0, background: stop.color }}
              />
            </div>
            <span className="hidden font-mono text-xs font-bold uppercase sm:inline">
              {showCard ? `${stop.date} · ${stop.place}` : active === N - 1 ? "The journey so far" : "Scroll to begin"}
            </span>
          </div>
        </div>
      </div>
            {/* the full-size photo viewer */}
      <AnimatePresence>
        {lightbox !== null && (
          <PhotoLightbox
            photos={stop.images.map(asPhoto)}
            index={lightbox}
            kicker={`${stop.date} · ${stop.place}`}
            title={stop.title}
            onIndex={setLightbox}
            onClose={() => setLightbox(null)}
          />
        )}
      </AnimatePresence>
    </section>
  )
}