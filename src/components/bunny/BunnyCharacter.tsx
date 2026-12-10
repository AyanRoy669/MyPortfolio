import { forwardRef, useImperativeHandle, useRef } from "react"
import { BUNNY_PX, VIEWBOX } from "./bunny.constants"
import { computeParts } from "./bunny.render"
import type { PartTransforms } from "./bunny.render"
import type { BunnyState, Pose } from "./bunny.types"
import { createRestPose } from "./bunny.engine"

export interface BunnyCharacterHandle {
  /** Writes one frame. Called by the animation loop, never by React renders. */
  apply: (pose: Pose, state: BunnyState) => void
}

// attribute written for each part (CSS transform on the root div, SVG `transform` on everything else)
type PartName = keyof PartTransforms

/**
 * The bunny, drawn as flat SVG. Every moving part is its own group so it can be animated independently:
 * ears, head, eyes, body, paws/arms, tail. Facing front, with asymmetric ears (one upright, one bent).
 */
export const BunnyCharacter = forwardRef<BunnyCharacterHandle>(function BunnyCharacter(_, ref) {
  const rootRef = useRef<HTMLDivElement>(null)
  const els = useRef<Partial<Record<PartName, SVGGElement | null>>>({})
  const last = useRef<Partial<Record<string, string>>>({})
  const lastState = useRef("")

  const reg = (name: PartName) => (el: SVGGElement | null) => {
    els.current[name] = el
  }

  useImperativeHandle(ref, () => ({
    apply(pose, state) {
      const root = rootRef.current
      if (!root) return
      const t = computeParts(pose)
      // only touch the DOM for values that actually changed
      const set = (key: string, value: string, write: () => void) => {
        if (last.current[key] === value) return
        last.current[key] = value
        write()
      }
      set("root", t.root, () => { root.style.transform = t.root })
      set("opacity", pose.opacity.toFixed(3), () => { root.style.opacity = pose.opacity.toFixed(3) })
      if (lastState.current !== state) {
        lastState.current = state
        root.dataset.state = state
      }
      const attr = (name: PartName, kind: "transform" | "opacity" = "transform") => {
        const el = els.current[name]
        if (el) set(name, t[name], () => el.setAttribute(kind, t[name]))
      }
      attr("body"); attr("head"); attr("look"); attr("eyeL"); attr("eyeR")
      attr("earL"); attr("earR"); attr("tail"); attr("armR"); attr("armL"); attr("doc")
      attr("armROpacity", "opacity"); attr("armLOpacity", "opacity")
      attr("pawROpacity", "opacity"); attr("pawLOpacity", "opacity"); attr("docOpacity", "opacity")
    },
  }))

  const rest = computeParts(createRestPose())

  return (
    <div ref={rootRef} className="bunny-root" style={{ width: BUNNY_PX.w, height: BUNNY_PX.h }}>
      <svg className="bunny-svg" viewBox={`0 0 ${VIEWBOX.w} ${VIEWBOX.h}`} role="presentation" focusable="false">
        {/* tail: a small round cotton puff behind the body */}
        <g ref={reg("tail")} transform={rest.tail}>
          <circle className="bunny-fill" cx="47.5" cy="72" r="5.4" />
        </g>

        {/* body */}
        <g ref={reg("body")} transform={rest.body}>
          <ellipse className="bunny-fill" cx="32" cy="69" rx="15.5" ry="12" />
        </g>

        {/* resting front paws (fade out when an arm is raised) */}
        <g ref={reg("pawLOpacity")} opacity="1">
          <ellipse className="bunny-fill" cx="25.5" cy="77.6" rx="4.6" ry="3" />
        </g>
        <g ref={reg("pawROpacity")} opacity="1">
          <ellipse className="bunny-fill" cx="38.5" cy="77.6" rx="4.6" ry="3" />
        </g>

        {/* head, with the two ears behind it */}
        <g ref={reg("head")} transform={rest.head}>
          {/* left ear: stands upright */}
          <g ref={reg("earL")} transform={rest.earL}>
            <path className="bunny-fill" d="M21.5 38C19.5 26 19 14 22 6.2C23.4 2.4 26.6 2.4 27.6 6.2C29.5 14 29.5 27 28.5 38Z" />
            <path className="bunny-inner" d="M23.9 33C22.7 25 22.5 15.5 24.3 9.4C25.5 14.4 26.4 24 26.3 33Z" />
          </g>
          {/* right ear: bent over at the tip (the signature asymmetry) */}
          <g ref={reg("earR")} transform={rest.earR}>
            <path className="bunny-fill" d="M36 38C34.4 28 35 17 39.8 10C43 5.6 48.4 4.6 52.4 7.2C55.8 9.6 56.2 14.2 53.2 16.6C51.2 14.8 48.6 15.4 46.8 18.2C44.8 22.2 44.2 30 44.2 38Z" />
            <path className="bunny-inner" d="M38 33.5C37.4 26 38.6 18 42.2 12.6C44.2 10.8 46.8 10.2 49 11C46.2 12.4 44.6 15.4 43.6 19.4C42.6 24 42.2 29 42.2 33.5Z" />
          </g>

          <ellipse className="bunny-fill" cx="32" cy="45" rx="17.5" ry="15.5" />

          {/* face */}
          <g ref={reg("look")} transform={rest.look}>
            <g ref={reg("eyeL")} transform={rest.eyeL}>
              <ellipse className="bunny-ink" cx="26.5" cy="46" rx="1.9" ry="2.7" />
            </g>
            <g ref={reg("eyeR")} transform={rest.eyeR}>
              <ellipse className="bunny-ink" cx="37.5" cy="46" rx="1.9" ry="2.7" />
            </g>
            <ellipse className="bunny-ink" cx="32" cy="50.4" rx="2.2" ry="1.5" />
            <path className="bunny-line" d="M32 51.8V52.8M29.4 53.6Q32 55.6 34.6 53.6" />
          </g>
        </g>

        {/* arms: only visible when raised to point, wave or hold something */}
        <g ref={reg("armL")} transform={rest.armL}>
          <g ref={reg("armLOpacity")} opacity="0">
            <rect className="bunny-fill" x="0" y="-2.5" width="14" height="5" rx="2.5" />
          </g>
        </g>
        <g ref={reg("armR")} transform={rest.armR}>
          <g ref={reg("armROpacity")} opacity="0">
            <rect className="bunny-fill" x="0" y="-2.5" width="14" height="5" rx="2.5" />
          </g>
        </g>

        {/* the tiny document (download reaction): cream with a yellow corner */}
        <g ref={reg("doc")} transform={rest.doc}>
          <g ref={reg("docOpacity")} opacity="0">
            <path className="bunny-fill" d="M-5.5 -7H2.5L6 -3.5V7H-5.5Z" />
            <path className="bunny-yellow" d="M2.5 -7L6 -3.5H2.5Z" />
            <path className="bunny-line" d="M-3 0H3.5M-3 3H3.5" />
          </g>
        </g>
      </svg>
    </div>
  )
})
