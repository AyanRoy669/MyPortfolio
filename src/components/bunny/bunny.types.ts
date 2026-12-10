// Shared types for BUNNY.EXE.

/** Every animation state the bunny can be in (what `data-bunny-state` reports). */
export type BunnyState =
  | "idle"
  | "follow"
  | "hop"
  | "curious"
  | "point"
  | "wave"
  | "document"
  | "sit"
  | "click"
  | "sleep"
  | "wake"

/**
 * What an element can declare with `data-bunny="..."`.
 *  button     -> bunny stands up and points at it
 *  contact    -> bunny waves
 *  download   -> bunny presents a tiny document
 *  project    -> curious (head tilt, ears forward, "?")
 *  navigation -> looks at it, ears lean toward it
 *  skill      -> looks at it, small nod
 *  timeline   -> sits down
 *  footer     -> sits down, relaxed
 *  text       -> an editable field: the bunny fades out of the way
 */
export type BunnyContext =
  | "button"
  | "contact"
  | "download"
  | "project"
  | "navigation"
  | "skill"
  | "timeline"
  | "footer"
  | "text"

/** The element currently under the pointer, as far as the bunny cares. Coordinates are viewport px. */
export interface HoverTarget {
  key: number // changes when the hovered element changes, so a new hover can be detected
  kind: BunnyContext
  x: number // centre of the element
  y: number
}

/** The kinds of little visual effects. */
export type FxType = "particles" | "sparkle" | "question" | "zzz" | "arrow" | "trail"

export interface FxEvent {
  type: FxType
  x: number // viewport px
  y: number
  angle?: number // degrees, for the arrow
}

export type FxHandler = (e: FxEvent) => void

/**
 * Everything the renderer needs to draw one frame. The engine fills this in; BunnyCharacter only
 * turns it into SVG transforms. Angles are degrees (positive = clockwise); lengths are px or SVG units as noted.
 */
export interface Pose {
  opacity: number
  // whole character, in viewport px (x,y = the point between its feet)
  x: number
  y: number
  lift: number // px above the ground (hops, bounces)
  scaleX: number // squash & stretch about the feet
  scaleY: number
  rotate: number // lean about the feet
  // parts, in SVG units
  bodyScaleX: number
  bodyScaleY: number
  headX: number
  headY: number
  headTilt: number
  lookX: number // eye offset
  lookY: number
  eyeOpen: number // 0 closed .. 1 open
  earL: number
  earR: number
  earLScale: number
  earRScale: number
  tail: number
  armRAmount: number // 0 = just a paw at rest, 1 = fully extended
  armRAngle: number // direction the arm points (0 = right, -90 = up)
  armLAmount: number
  armLAngle: number
  doc: number // 0..1: the little document
  docBob: number
}
