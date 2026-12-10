import { useSyncExternalStore } from "react"

/** A CSS media query as a React value, e.g. useMediaQuery("(min-width: 768px)"). */
export function useMediaQuery(query: string) {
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