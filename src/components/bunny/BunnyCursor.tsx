import { useCallback, useRef, useSyncExternalStore } from "react"
import { useReducedMotion } from "framer-motion"
import { useBunnyCursor } from "@/hooks/useBunnyCursor"
import { BunnyCharacter } from "./BunnyCharacter"
import type { BunnyCharacterHandle } from "./BunnyCharacter"
import { BunnyEffects } from "./BunnyEffects"
import type { BunnyEffectsHandle } from "./BunnyEffects"
import type { BunnyState, FxEvent, Pose } from "./bunny.types"

// a CSS media query, kept in sync as a React value
function useMatchMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const m = window.matchMedia(query)
      m.addEventListener("change", notify)
      return () => m.removeEventListener("change", notify)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

// the preloader adds "hero-in" to <html> when the page is ready: the bunny only appears after that
function useHeroIn() {
  return useSyncExternalStore(
    (notify) => {
      const mo = new MutationObserver(notify)
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
      return () => mo.disconnect()
    },
    () => document.documentElement.classList.contains("hero-in"),
    () => false,
  )
}

/**
 * BUNNY.EXE: a tiny cream bunny that follows the pointer, hops, reacts to what you hover and falls
 * asleep when you leave it alone. Mount it once at the app root. Desktop with a fine pointer only.
 */
export function BunnyCursor() {
  const reduced = useReducedMotion() ?? false
  const finePointer = useMatchMedia("(hover: hover) and (pointer: fine)")
  const pageReady = useHeroIn()
  const enabled = finePointer && pageReady

  const charRef = useRef<BunnyCharacterHandle>(null)
  const fxRef = useRef<BunnyEffectsHandle>(null)

  const onFrame = useCallback((pose: Pose, state: BunnyState, now: number) => {
    charRef.current?.apply(pose, state)
    fxRef.current?.update(now)
  }, [])
  const onFx = useCallback((e: FxEvent) => fxRef.current?.spawn(e, performance.now()), [])

  useBunnyCursor({ enabled, reduced, onFrame, onFx })

  if (!enabled) return null
  return (
    <div className="bunny-layer" aria-hidden="true">
      <BunnyEffects ref={fxRef} />
      <BunnyCharacter ref={charRef} />
    </div>
  )
}
