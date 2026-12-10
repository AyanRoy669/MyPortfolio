import { lazy, Suspense, useEffect, useRef, useState } from "react"
import { useInView } from "framer-motion"
import { Kinetic } from "@/components/Kinetic"
import { FillButton } from "@/components/FillButton"
import { RESUME } from "@/data/media"
import { EMAIL, LINKS } from "@/data/profile"
import { Tilt } from "./Tilt"

const Chrome = lazy(() =>
  import("@/components/ui/liquid-chrome").then((m) => ({ default: m.LiquidChrome }))
)

export function Contact() {
  const ref = useRef<HTMLElement>(null)
  const near = useInView(ref, { once: true, margin: "500px 0px" })
  const active = useInView(ref, { margin: "150px 0px" }) // only draw while the section is near the screen
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const id = window.setTimeout(() => setCopied(false), 1800)
    return () => window.clearTimeout(id)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
    } catch {
      // clipboard not available: the mailto link still works
    }
  }

  return (
    <section id="contact" ref={ref} className="relative overflow-hidden bg-[#0B1240] px-4 py-24 md:px-8">
      {/* liquid chrome backdrop */}
      {/* a window-sized fixed layer; clip-path keeps it visible only inside this section */}
      <div aria-hidden="true" className="absolute inset-0 [clip-path:inset(0)]">
        <div className="fixed inset-0">          {near && active && (
            <Suspense fallback={null}>
              <Chrome className="pointer-events-none" baseColor={[0.04, 0.07, 0.28]} speed={0.6} amplitude={0.5} />
            </Suspense>
          )}
        </div>
      </div>

      {/* solid card on top, so the text is always readable */}
      <Tilt className="relative mx-auto max-w-3xl" max={3}>
        <div className="border-[3px] border-line bg-paper p-6 text-ink shadow-lift transition-shadow duration-300 md:p-10">
          <div className="font-mono text-sm font-bold uppercase">
            <Kinetic text="Contacts" splitBy="characters" stagger={0.03} />
          </div>
          <h2 className="mt-2 font-display text-[clamp(40px,7vw,96px)] font-black uppercase leading-[0.9] tracking-tighter">
            <Kinetic text="Let’s build" />{" "}
            <span className="font-accent font-normal normal-case italic">
              <Kinetic text="something." delay={0.25} maskClassName="pr-[0.25em] -mr-[0.25em]" />
            </span>
          </h2>
          <p className="mt-5 max-w-xl text-lg">
            I’m open to internships and interesting projects. The fastest way to reach me is email.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a href={`mailto:${EMAIL}`} className="break-all font-mono text-sm font-bold underline md:text-base">
              {EMAIL}
            </a>
            <button
              type="button"
              onClick={copy}
              className="border-[3px] border-line px-3 py-1 font-mono text-xs font-bold uppercase shadow-brutal-sm transition-all active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <FillButton
              href={`mailto:${EMAIL}`}
              className="bg-ink text-paper hover:text-black active:text-black [--fill:#FFD60A] [--fill-active:#FF5C39]"
            >
              Email me
            </FillButton>
            <FillButton
              href={RESUME}
              download
              className="bg-paper text-ink hover:text-white active:text-black [--fill:#2F4BFF] [--fill-active:#FFD60A]"
            >
              Download resume
            </FillButton>
          </div>

          <ul className="mt-8 flex flex-wrap gap-3 border-t-[3px] border-line pt-6">
            {LINKS.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block border-[3px] border-line bg-sun px-4 py-2 font-mono text-sm font-bold uppercase text-black shadow-brutal-sm transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none hover:invert"
                >
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Tilt>
    </section>
  )
}