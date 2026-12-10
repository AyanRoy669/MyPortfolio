// The bunny's brain. Pure TypeScript with no DOM access, so it can be tested on its own:
// feed it pointer events and a clock, and read the Pose it produces for each frame.
//
// Every frame computes ONE pose from (base mode + hover reaction + timed overlays like hop and click),
// and each part of the character is written exactly once, so animations can never fight over a part.
// Priority for the reported state:  hop > click > sleep/wake > hover reaction > follow/idle.

import { CLICK_MS, EARS, FOLLOW, HOP, IDLE, REACT, SLEEP, WAKE_MS } from "./bunny.constants"
import type { BunnyState, FxHandler, HoverTarget, Pose } from "./bunny.types"

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const approach = (cur: number, target: number, rate: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-rate * dt))
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2
const DEG = 180 / Math.PI

interface Spring { x: number; v: number }
function stepSpring(s: Spring, target: number, k: number, c: number, dt: number) {
  s.v += (k * (target - s.x) - c * s.v) * dt
  s.x += s.v * dt
}

export function createRestPose(): Pose {
  return {
    opacity: 0, x: -999, y: -999, lift: 0, scaleX: 1, scaleY: 1, rotate: 0,
    bodyScaleX: 1, bodyScaleY: 1, headX: 0, headY: 0, headTilt: 0, lookX: 0, lookY: 0, eyeOpen: 1,
    earL: EARS.baseL, earR: EARS.baseR, earLScale: 1, earRScale: 1, tail: 0,
    armRAmount: 0, armRAngle: 90, armLAmount: 0, armLAngle: 90, doc: 0, docBob: 0,
  }
}

type Mode = "idle" | "follow" | "sleep" | "wake"
type Reaction = "none" | "point" | "wave" | "document" | "curious" | "sit" | "nav" | "skill"

interface Hop { t0: number; dur: number; fromX: number; fromY: number; reach: number; height: number; landed: boolean }

export class BunnyEngine {
  readonly pose: Pose = createRestPose()
  state: BunnyState = "idle"
  onFx: FxHandler = () => {}

  private rng: () => number
  private reduced = false
  private vw = 1280
  private vh = 720

  // pointer
  private ptr = { x: 0, y: 0 }
  private ptrLast = { x: 0, y: 0 }
  private known = false
  private visible = true
  private suppressed = false
  private speed = 0 // smoothed pointer speed, px/s
  private lastMove = 0
  private dirSign = 0

  // the bunny's feet
  private pos = { x: 0, y: 0 }
  private vel = { x: 0, y: 0 }
  private placed = false
  private side = 1 // +1 = bunny right of the pointer, -1 = left
  private sideS = 1

  // timing / modes
  private last = 0
  private mode: Mode = "idle"
  private wakeT0 = -1e9
  private nextZ = 0
  private hop: Hop | null = null
  private lastHopEnd = -1e9
  private clickT0 = -1e9
  private lastTrail = -1e9

  // hover
  private target: HoverTarget | null = null
  private reactKey = -1
  private reactT0 = -1e9
  private lastQuestion = -1e9

  // idle micro-animation schedules
  private nextBlink = 0
  private blinkT0 = -1e9
  private nextTwitch = 0
  private twitchT0 = -1e9
  private twitchEar = 0
  private nextLook = 0
  private lookT0 = -1e9
  private lookDir = 1

  // smoothed values
  private s = {
    opacity: 0, stand: 0, sit: 0, sleep: 0, curious: 0, nav: 0, lean: 0, eye: 1,
    lookX: 0, lookY: 0, doc: 0, waveAmt: 0,
    armRAmt: 0, armLAmt: 0, armRX: 0, armRY: 1, armLX: 0, armLY: 1,
    earLS: 1, earRS: 1, tail: 0, around: 0,
  }
  private earL: Spring = { x: EARS.baseL, v: 0 }
  private earR: Spring = { x: EARS.baseR, v: 0 }
  private tilt: Spring = { x: 0, v: 0 }

  constructor(rng: () => number = Math.random) {
    this.rng = rng
  }

  // ---- inputs ----------------------------------------------------------------------------------

  setViewport(w: number, h: number) { this.vw = w; this.vh = h }
  setReduced(r: boolean) { this.reduced = r }
  setVisible(v: boolean) { this.visible = v }
  setSuppressed(v: boolean) { this.suppressed = v }

  pointerMove(x: number, y: number, now: number) {
    if (!this.known) {
      this.known = true
      this.ptrLast.x = x
      this.ptrLast.y = y
      this.lastMove = now
      this.scheduleIdle(now)
    }
    this.ptr.x = x
    this.ptr.y = y
    this.visible = true
  }

  pointerDown(now: number) {
    if (this.reduced || !this.known || this.mode === "sleep") return
    this.clickT0 = now
    this.fx("sparkle", this.pos.x + 13, this.pos.y - 50)
  }

  /** Called when the hovered element changes (new key) and every ~150ms to refresh its position. */
  setTarget(t: HoverTarget | null, now: number) {
    this.target = t
    if (!t || t.key === this.reactKey) return
    // a new hover starts: remember when, and fire the one-off effects for that reaction
    this.reactKey = t.key
    this.reactT0 = now
    if (this.reduced) return
    if (t.kind === "button") {
      const a = Math.atan2(t.y - (this.pos.y - 16), t.x - this.pos.x) * DEG
      this.fx("arrow", this.pos.x + (t.x >= this.pos.x ? 26 : -26), this.pos.y - 34, a)
    } else if (t.kind === "download") {
      this.fx("sparkle", this.pos.x + 20, this.pos.y - 52)
    } else if (t.kind === "project" && now - this.lastQuestion > REACT.questionCooldown) {
      this.lastQuestion = now
      this.fx("question", this.pos.x - 6, this.pos.y - 62)
    }
  }

  // ---- the frame -------------------------------------------------------------------------------

  step(now: number): Pose {
    const P = this.pose
    const S = this.s
    const dt = this.last ? clamp((now - this.last) / 1000, 0.001, 0.05) : 1 / 60
    this.last = now

    if (!this.known) return P

    // --- pointer motion
    const mx = this.ptr.x - this.ptrLast.x
    const my = this.ptr.y - this.ptrLast.y
    const md = Math.hypot(mx, my)
    this.ptrLast.x = this.ptr.x
    this.ptrLast.y = this.ptr.y
    this.speed = approach(this.speed, md / dt, 9, dt)
    if (md > 0.6) this.lastMove = now
    const idleFor = now - this.lastMove

    // sudden direction change (fast horizontal move that reverses): flick the head
    if (this.speed > 500 && Math.abs(mx) > 1.5) {
      const sign = Math.sign(mx)
      if (this.dirSign !== 0 && sign !== this.dirSign && !this.reduced) this.tilt.v += -sign * 140
      this.dirSign = sign
    } else if (this.speed < 150) this.dirSign = 0

    // --- where the bunny wants to be: bottom-right of the pointer (bottom-left near the right edge)
    if (this.ptr.x > this.vw - FOLLOW.edgeFlipOn) this.side = -1
    else if (this.ptr.x < this.vw - FOLLOW.edgeFlipOff) this.side = 1
    this.sideS = approach(this.sideS, this.side, 7, dt)
    const homeX = clamp(this.ptr.x + FOLLOW.offsetX * this.sideS, 24, this.vw - 24)
    const homeY = clamp(this.ptr.y + FOLLOW.offsetY, 58, this.vh - 4)
    if (!this.placed) {
      this.placed = true
      this.pos.x = homeX
      this.pos.y = homeY
    }

    // --- base mode
    if (this.reduced) {
      this.mode = idleFor > IDLE.settleMs ? "idle" : "follow"
    } else {
      if (this.mode === "sleep" && md > 2.5) {
        this.mode = "wake"
        this.wakeT0 = now
        this.scheduleIdle(now)
      }
      if (this.mode === "wake" && now - this.wakeT0 > WAKE_MS) this.mode = "follow"
      if (this.mode === "idle" || this.mode === "follow") {
        this.mode = idleFor > IDLE.settleMs ? "idle" : "follow"
        if (idleFor > SLEEP.afterMs) {
          this.mode = "sleep"
          this.nextZ = now + 900
        }
      }
    }
    const sleeping = this.mode === "sleep"

    // --- movement: spring follow, or a hop
    const oldX = this.pos.x
    const oldY = this.pos.y
    let hopLift = 0
    let hopSX = 1
    let hopSY = 1
    if (this.reduced) {
      this.pos.x = approach(this.pos.x, homeX, FOLLOW.reducedRate, dt)
      this.pos.y = approach(this.pos.y, homeY, FOLLOW.reducedRate, dt)
      this.vel.x = (this.pos.x - oldX) / dt
      this.vel.y = (this.pos.y - oldY) / dt
    } else {
      const dist = Math.hypot(homeX - this.pos.x, homeY - this.pos.y)
      if (
        !this.hop && !sleeping && this.mode !== "wake" &&
        now - this.lastHopEnd > HOP.cooldown &&
        (dist > HOP.distance || (dist > HOP.fastDistance && this.speed > HOP.fastSpeed))
      ) {
        this.startHop(now, dist)
      }

      if (this.hop) {
        const h = this.hop
        const u = (now - h.t0) / h.dur
        if (u >= 1) {
          this.hop = null
          this.lastHopEnd = now
          this.vel.x = 0
          this.vel.y = 0
        } else {
          const g = clamp((u - HOP.anticipate) / (HOP.land - HOP.anticipate), 0, 1)
          const f = easeInOutSine(g)
          // land partway toward where the pointer is *now*, so a hop never overshoots a moving target
          this.pos.x = h.fromX + (homeX - h.fromX) * h.reach * f
          this.pos.y = h.fromY + (homeY - h.fromY) * h.reach * f
          hopLift = 4 * h.height * g * (1 - g)
          if (u < HOP.anticipate) {
            const a = easeInOutSine(u / HOP.anticipate) // crouch
            hopSY = 1 - 0.18 * a
            hopSX = 1 + 0.1 * a
          } else if (u < HOP.land) {
            const air = Math.sin(Math.PI * g) // stretch in the air
            hopSY = 1 + 0.1 * air
            hopSX = 1 - 0.07 * air
          } else {
            const l = (u - HOP.land) / (1 - HOP.land) // soft landing squash
            const q = Math.cos((l * Math.PI) / 2)
            hopSY = 1 - 0.16 * q
            hopSX = 1 + 0.1 * q
            if (!h.landed) {
              h.landed = true
              this.fx("particles", this.pos.x, this.pos.y)
            }
          }
          this.vel.x = (this.pos.x - oldX) / dt
          this.vel.y = (this.pos.y - oldY) / dt
        }
      }

      if (!this.hop) {
        // critically-damped-ish spring; sub-stepped so a slow frame can't make it unstable
        const steps = Math.max(1, Math.ceil(dt / (1 / 120)))
        const h = dt / steps
        for (let i = 0; i < steps; i++) {
          this.vel.x += (FOLLOW.stiffness * (homeX - this.pos.x) - FOLLOW.damping * this.vel.x) * h
          this.vel.y += (FOLLOW.stiffness * (homeY - this.pos.y) - FOLLOW.damping * this.vel.y) * h
          this.pos.x += this.vel.x * h
          this.pos.y += this.vel.y * h
        }
      }
    }

    // a faint ghost while really moving fast (at most one every 120ms; the pool holds 2)
    if (!this.reduced && this.speed > 1700 && now - this.lastTrail > 120 && !sleeping) {
      this.lastTrail = now
      this.fx("trail", oldX, oldY)
    }

    // --- hover reaction
    const tgt = this.target
    let reaction: Reaction = "none"
    if (tgt && !sleeping && !this.reduced) {
      const since = now - this.reactT0
      switch (tgt.kind) {
        case "button": reaction = "point"; break
        case "contact": reaction = since < REACT.waveMs ? "wave" : "none"; break
        case "download": reaction = since < REACT.docMs ? "document" : "none"; break
        case "project": reaction = "curious"; break
        case "navigation": reaction = "nav"; break
        case "skill": reaction = "skill"; break
        case "timeline":
        case "footer": reaction = "sit"; break
        default: reaction = "none"
      }
    }
    const tdx = tgt ? tgt.x - this.pos.x : 0
    const tdy = tgt ? tgt.y - (this.pos.y - 28) : 0
    const tSign = tdx >= 0 ? 1 : -1

    S.stand = approach(S.stand, reaction === "point" ? 1 : reaction === "wave" ? 0.5 : 0, 7, dt)
    S.sit = approach(S.sit, sleeping ? 1 : reaction === "sit" ? 0.75 : 0, sleeping ? 3.5 : 5, dt)
    S.sleep = approach(S.sleep, sleeping ? 1 : 0, 3.5, dt)
    S.curious = approach(S.curious, reaction === "curious" ? 1 : 0, 8, dt)
    S.nav = approach(S.nav, reaction === "nav" ? 1 : 0, 8, dt)
    S.waveAmt = approach(S.waveAmt, reaction === "wave" ? 1 : 0, 10, dt)
    S.doc = approach(S.doc, reaction === "document" ? 1 : 0, 9, dt)

    // arms: which side, which direction
    let armSide = 0
    let armDeg = 90
    if (reaction === "point") {
      armSide = tSign
      armDeg = Math.atan2(tdy, tdx) * DEG
    } else if (reaction === "wave") {
      armSide = 1
      armDeg = -76
    } else if (reaction === "document") {
      armSide = 1
      armDeg = -52
    }
    const wantRX = armSide === 1 ? Math.cos(armDeg / DEG) : 0
    const wantRY = armSide === 1 ? Math.sin(armDeg / DEG) : 1
    const wantLX = armSide === -1 ? Math.cos(armDeg / DEG) : 0
    const wantLY = armSide === -1 ? Math.sin(armDeg / DEG) : 1
    S.armRX = approach(S.armRX, wantRX, 10, dt)
    S.armRY = approach(S.armRY, wantRY, 10, dt)
    S.armLX = approach(S.armLX, wantLX, 10, dt)
    S.armLY = approach(S.armLY, wantLY, 10, dt)
    S.armRAmt = approach(S.armRAmt, armSide === 1 ? 1 : 0, 10, dt)
    S.armLAmt = approach(S.armLAmt, armSide === -1 ? 1 : 0, 10, dt)

    // --- idle micro-animations (calm, small, never while asleep)
    const calm = !this.reduced
    let blink = 1
    let twitch = 0
    let around = 0
    if (calm && !sleeping) {
      if (now >= this.nextBlink && this.blinkT0 < this.nextBlink) this.blinkT0 = now
      if (this.blinkT0 > -1e8) {
        const u = (now - this.blinkT0) / IDLE.blinkMs
        if (u >= 1) {
          this.blinkT0 = -1e9
          // now and then blink twice
          this.nextBlink = now + (this.rng() < 0.18 ? 230 : this.randIn(IDLE.blinkEvery))
        } else blink = 1 - Math.sin(Math.PI * u)
      }
      if (now >= this.nextTwitch && this.twitchT0 < this.nextTwitch) {
        this.twitchT0 = now
        this.twitchEar = this.rng() < 0.5 ? 0 : 1
      }
      if (this.twitchT0 > -1e8) {
        const u = (now - this.twitchT0) / IDLE.twitchMs
        if (u >= 1) {
          this.twitchT0 = -1e9
          this.nextTwitch = now + this.randIn(IDLE.twitchEvery)
        } else twitch = Math.sin(Math.PI * u) * 9
      }
      if (idleFor > 900 && now >= this.nextLook && this.lookT0 < this.nextLook) {
        this.lookT0 = now
        this.lookDir = this.rng() < 0.5 ? -1 : 1
      }
      if (this.lookT0 > -1e8) {
        const u = (now - this.lookT0) / IDLE.lookMs
        if (u >= 1) {
          this.lookT0 = -1e9
          this.nextLook = now + this.randIn(IDLE.lookEvery)
        } else around = Math.sin(Math.PI * u) * this.lookDir
      }
    }
    S.around = approach(S.around, around, 9, dt)

    // --- looking: at the hovered element, or at the pointer
    const hx = this.pos.x
    const hy = this.pos.y - 30
    let lx: number
    let ly: number
    if (this.reduced) {
      lx = 0
      ly = 0
    } else if (tgt && !sleeping) {
      lx = clamp((tgt.x - hx) / 60, -1, 1)
      ly = clamp((tgt.y - hy) / 60, -1, 1)
    } else {
      lx = clamp((this.ptr.x - hx) / 90, -1, 1)
      ly = clamp((this.ptr.y - hy) / 90, -1, 1)
    }
    lx = clamp(lx + S.around * 0.9, -1, 1)
    S.lookX = approach(S.lookX, lx, 12, dt)
    S.lookY = approach(S.lookY, ly, 12, dt)

    // --- eyes
    S.eye = approach(S.eye, sleeping ? 0 : 1, sleeping ? 6 : 12, dt)
    const eyeOpen = S.eye * blink

    // --- head tilt (a spring, so turns and flicks have a little life)
    let tiltTarget = 0
    if (!this.reduced) {
      tiltTarget += Math.sin((now / 1000) * 0.7) * 1.1 * (1 - S.sleep)
      tiltTarget += clamp(this.vel.x / 1100, -1, 1) * 5
      tiltTarget += S.curious * tSign * 11
      tiltTarget += S.stand * -3
      tiltTarget += S.sleep * -9
    }
    stepSpring(this.tilt, tiltTarget, 140, 14, dt)

    // --- ears (springs: they trail behind movement and overshoot when they rise)
    const trail = this.reduced ? 0 : -clamp(this.vel.x / 650, -1, 1) * 26
    const spread = this.reduced ? 0 : clamp(this.vel.y / 900, -1, 1) * 7
    let earLT = EARS.baseL + trail * 0.9 - spread
    let earRT = EARS.baseR + trail + spread
    earLT += S.curious * 5 + S.nav * tSign * 6
    earRT += S.curious * -7 + S.nav * tSign * 6
    if (twitch) {
      if (this.twitchEar === 0) earLT -= twitch
      else earRT += twitch
    }
    earLT = lerp(earLT, EARS.droopL, S.sleep)
    earRT = lerp(earRT, EARS.droopR, S.sleep)
    stepSpring(this.earL, earLT, 150, 11, dt)
    stepSpring(this.earR, earRT, 150, 11, dt)
    S.earLS = approach(S.earLS, 1 + 0.07 * S.curious + 0.04 * S.stand - 0.07 * S.sleep, 8, dt)
    S.earRS = approach(S.earRS, 1 + 0.07 * S.curious + 0.04 * S.stand - 0.07 * S.sleep, 8, dt)

    // --- tail and lean
    const tailT = this.reduced ? 0 : Math.sin(now * 0.0024) * 3 - clamp(this.vel.x / 500, -1, 1) * 10
    S.tail = approach(S.tail, tailT, 10, dt)
    const leanT = this.reduced ? 0 : clamp(this.vel.x / 900, -1, 1) * 6 + S.curious * tSign * 3
    S.lean = approach(S.lean, leanT, 9, dt)

    // --- timed overlays: click squash/bounce and the wake-up stretch
    let clickLift = 0
    let clickSX = 1
    let clickSY = 1
    const cu = (now - this.clickT0) / CLICK_MS
    if (cu >= 0 && cu < 1) {
      const sq = cu < 0.22 ? cu / 0.22 : Math.max(0, 1 - (cu - 0.22) / 0.3)
      const bounce = cu > 0.22 ? Math.sin((Math.PI * (cu - 0.22)) / 0.78) : 0
      clickSY = 1 - 0.15 * sq + 0.06 * bounce
      clickSX = 1 + 0.1 * sq - 0.04 * bounce
      clickLift = 8 * bounce
    }
    let wakeSY = 1
    let wakeSX = 1
    const wu = (now - this.wakeT0) / WAKE_MS
    if (wu >= 0 && wu < 1) {
      const st = Math.sin(Math.PI * Math.min(1, wu * 1.3))
      wakeSY = 1 + 0.12 * st
      wakeSX = 1 - 0.05 * st
    }

    // --- breathing (slower and deeper while asleep) and the skill nod
    const breath = this.reduced ? 0 : Math.sin(((now / 1000) * Math.PI * 2) / lerp(IDLE.breathPeriod, 4.2, S.sleep))
    const breathAmp = lerp(0.02, 0.03, S.sleep)
    let nod = 0
    if (reaction === "skill") {
      const u = (now - this.reactT0) / REACT.nodMs
      if (u >= 0 && u < 1) nod = Math.sin(Math.PI * 2 * u) * 1.6
    }

    // --- sleeping Zs
    if (sleeping && now >= this.nextZ) {
      this.nextZ = now + SLEEP.zEvery
      this.fx("zzz", this.pos.x + 12, this.pos.y - 52)
    }

    // --- visibility (hidden when the pointer left the window, or over text fields / while dragging)
    S.opacity = approach(S.opacity, this.visible && !this.suppressed ? 1 : 0, 10, dt)

    // --- write the pose
    P.opacity = S.opacity
    P.x = this.pos.x
    P.y = this.pos.y
    P.lift = hopLift + clickLift
    P.scaleX = hopSX * clickSX * wakeSX
    P.scaleY = hopSY * clickSY * wakeSY
    P.rotate = S.lean
    P.bodyScaleX = 1 + 0.05 * S.sit
    P.bodyScaleY = (1 + 0.16 * S.stand - 0.1 * S.sit) * (1 + breathAmp * breath)
    P.headX = S.lookX * 1.4
    P.headY = -5 * S.stand + 4.2 * S.sit + nod - breath * 0.35 + S.lookY * 0.8
    P.headTilt = this.tilt.x
    P.lookX = S.lookX * 1.5
    P.lookY = S.lookY * 1.1
    P.eyeOpen = eyeOpen
    P.earL = this.earL.x
    P.earR = this.earR.x
    P.earLScale = S.earLS
    P.earRScale = S.earRS
    P.tail = S.tail
    P.armRAmount = S.armRAmt
    P.armRAngle = Math.atan2(S.armRY, S.armRX) * DEG + Math.sin(now * 0.014) * 20 * S.waveAmt
    P.armLAmount = S.armLAmt
    P.armLAngle = Math.atan2(S.armLY, S.armLX) * DEG
    P.doc = S.doc
    P.docBob = Math.sin(now * 0.006) * 0.8

    // --- the state we report
    if (this.hop) this.state = "hop"
    else if (cu >= 0 && cu < 1) this.state = "click"
    else if (this.mode === "sleep") this.state = "sleep"
    else if (this.mode === "wake") this.state = "wake"
    else if (reaction === "point") this.state = "point"
    else if (reaction === "wave") this.state = "wave"
    else if (reaction === "document") this.state = "document"
    else if (reaction === "curious") this.state = "curious"
    else if (reaction === "sit") this.state = "sit"
    else this.state = this.mode === "idle" ? "idle" : "follow"

    return P
  }

  // ---- helpers ---------------------------------------------------------------------------------

  private startHop(now: number, dist: number) {
    const reach = Math.min(1, HOP.maxReach / dist)
    this.hop = {
      t0: now,
      dur: clamp(HOP.minMs + dist * 0.12, HOP.minMs, HOP.maxMs),
      fromX: this.pos.x,
      fromY: this.pos.y,
      reach,
      height: clamp(dist * 0.18, HOP.minHeight, HOP.maxHeight),
      landed: false,
    }
    this.vel.x = 0
    this.vel.y = 0
    this.fx("trail", this.pos.x, this.pos.y)
  }

  private scheduleIdle(now: number) {
    this.nextBlink = now + this.randIn(IDLE.blinkEvery)
    this.nextTwitch = now + this.randIn(IDLE.twitchEvery)
    this.nextLook = now + this.randIn(IDLE.lookEvery)
  }

  private randIn(range: readonly number[]) {
    const a = range[0] as number
    const b = range[1] as number
    return a + (b - a) * this.rng()
  }

  private fx(type: Parameters<FxHandler>[0]["type"], x: number, y: number, angle?: number) {
    if (this.reduced) return
    this.onFx(angle === undefined ? { type, x, y } : { type, x, y, angle })
  }
}
