import { useId, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import type { ProjectDetail } from "@/data/projects"

export function CaseStudy({ p }: { p: ProjectDetail }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  const rows = [
    ["Problem", p.problem],
    ["Constraint", p.constraint],
    ["What I built", p.built],
    ["What broke", p.broke],
    ["What I learned", p.learned],
  ] as const

  return (
    <div className="mt-5 border-t-[3px] border-line pt-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between font-mono text-sm font-bold uppercase"
      >
        Case study
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: 0.3 }}
          className="text-xl leading-none"
        >
          +
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="panel"
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <dl className="space-y-3 pt-4 text-[15px]">
              {rows.map(([label, text]) => (
                <div key={label}>
                  <dt className="font-mono text-xs font-bold uppercase text-coral">{label}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
            {p.link && (
              <a
                href={p.link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block font-mono text-sm font-bold underline"
              >
                {p.link.label} ↗
              </a>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}