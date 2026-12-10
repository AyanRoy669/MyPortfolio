// Turns a Pose into the transform strings for each SVG part. Pure functions, no DOM.

import { BUNNY_PX, PIVOT } from "./bunny.constants"
import type { Pose } from "./bunny.types"

const n = (v: number) => (Math.round(v * 100) / 100).toString()

/** rotate/scale about a pivot, in SVG units */
const about = (px: number, py: number, ops: string) => `translate(${n(px)} ${n(py)}) ${ops} translate(${n(-px)} ${n(-py)})`

export interface PartTransforms {
  root: string // CSS transform of the outer element (px)
  body: string
  head: string
  look: string
  eyeL: string
  eyeR: string
  earL: string
  earR: string
  tail: string
  armR: string
  armL: string
  armROpacity: string
  armLOpacity: string
  pawROpacity: string
  pawLOpacity: string
  doc: string
  docOpacity: string
}

export function computeParts(p: Pose): PartTransforms {
  const eye = Math.max(0.08, p.eyeOpen) // fully closed still shows a thin line
  const armLen = (a: number) => 0.45 + 0.55 * a
  const handOpacity = (a: number) => n(Math.min(1, a * 3))
  const docScale = 0.3 + 0.7 * p.doc

  return {
    root: `translate3d(${n(p.x - BUNNY_PX.w / 2)}px, ${n(p.y - BUNNY_PX.h - p.lift)}px, 0) rotate(${n(p.rotate)}deg) scale(${n(p.scaleX)}, ${n(p.scaleY)})`,
    body: about(PIVOT.feet.x, PIVOT.feet.y, `scale(${n(p.bodyScaleX)} ${n(p.bodyScaleY)})`),
    head: `translate(${n(p.headX)} ${n(p.headY)}) ${about(PIVOT.headNeck.x, PIVOT.headNeck.y, `rotate(${n(p.headTilt)})`)}`,
    look: `translate(${n(p.lookX)} ${n(p.lookY)})`,
    eyeL: about(PIVOT.eyeL.x, PIVOT.eyeL.y, `scale(1 ${n(eye)})`),
    eyeR: about(PIVOT.eyeR.x, PIVOT.eyeR.y, `scale(1 ${n(eye)})`),
    earL: about(PIVOT.earL.x, PIVOT.earL.y, `rotate(${n(p.earL)}) scale(1 ${n(p.earLScale)})`),
    earR: about(PIVOT.earR.x, PIVOT.earR.y, `rotate(${n(p.earR)}) scale(1 ${n(p.earRScale)})`),
    tail: about(PIVOT.tail.x, PIVOT.tail.y, `rotate(${n(p.tail)})`),
    armR: `translate(${PIVOT.shoulderR.x} ${PIVOT.shoulderR.y}) rotate(${n(p.armRAngle)}) scale(${n(armLen(p.armRAmount))} 1)`,
    armL: `translate(${PIVOT.shoulderL.x} ${PIVOT.shoulderL.y}) rotate(${n(p.armLAngle)}) scale(${n(armLen(p.armLAmount))} 1)`,
    armROpacity: handOpacity(p.armRAmount),
    armLOpacity: handOpacity(p.armLAmount),
    pawROpacity: n(1 - Math.min(1, p.armRAmount * 3)),
    pawLOpacity: n(1 - Math.min(1, p.armLAmount * 3)),
    doc: `translate(56 ${n(50 + p.docBob)}) rotate(8) scale(${n(docScale)})`,
    docOpacity: n(Math.min(1, p.doc * 2)),
  }
}
