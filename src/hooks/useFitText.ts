import { useLayoutEffect, useRef } from "react"

interface Options {
  vw?: number // preferred size as a percentage of the window width
  min?: number // preferred size never below this (px)
  max?: number // ...and never above this (px)
  floor?: number // the absolute smallest it may shrink to (px)
}

/**
 * Keeps a heading on ONE line: it starts at the preferred size and shrinks only as far as needed to fit.
 *   boxRef     the element whose width is the limit (e.g. the column)
 *   headingRef the element whose font-size gets set (give it `whitespace-nowrap`)
 *   textRef    an `inline-block` span wrapping the text, so its natural width can be measured
 * `text` is only used to re-fit when the words change.
 */
export function useFitText(text: string, { vw = 9.5, min = 60, max = 170, floor = 24 }: Options = {}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const box = boxRef.current
    const heading = headingRef.current
    const span = textRef.current
    if (!box || !heading || !span) return
    let alive = true
    let lastWidth = -1

    const fit = () => {
      if (!alive) return
      // the px limits are written for a 16px root font; scale them with the page's actual root size
      const k = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16
      const preferred = Math.min(max * k, Math.max(min * k, (window.innerWidth * vw) / 100))
      heading.style.fontSize = `${preferred}px`
      const need = span.offsetWidth
      const have = box.clientWidth
      const size = need > have && need > 0 ? Math.floor(preferred * (have / need)) : preferred
      heading.style.fontSize = `${Math.max(floor * k, size)}px`
    }

    fit()
    // only re-fit when the available width changes (changing the font size changes the height, which must not loop)
    const ro = new ResizeObserver(() => {
      if (box.clientWidth === lastWidth) return
      lastWidth = box.clientWidth
      fit()
    })
    ro.observe(box)
    void document.fonts?.ready.then(fit) // the serif font may arrive after the first measurement
    return () => {
      alive = false
      ro.disconnect()
    }
  }, [text, vw, min, max, floor])

  return { boxRef, headingRef, textRef }
}