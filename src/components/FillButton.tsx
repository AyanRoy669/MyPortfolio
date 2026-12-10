import type { PointerEvent, ReactNode } from "react"

type Props = {
  href: string
  children: ReactNode
  className?: string // base colours, hover/active text colours, and the --fill vars
  download?: boolean
  bunny?: string // tells BUNNY.EXE how to react when hovered (data-bunny)
}

export function FillButton({ href, children, className = "", download, bunny }: Props) {
  // remember where the pointer is, so the colour grows from (and shrinks to) that point
  const setPos = (e: PointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`)
  }

  return (
    <a
      href={href}
      data-bunny={bunny}
      download={download}
      onPointerEnter={setPos}
      onPointerLeave={setPos}
      onPointerDown={setPos}
      className={`fill-btn inline-block border-[3px] border-line px-6 py-3 font-display font-black uppercase shadow-brutal transition-[translate,box-shadow,color] duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none ${className}`}
    >
      {children}
    </a>
  )
}