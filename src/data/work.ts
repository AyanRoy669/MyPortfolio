// The Work section's project list: the written details (projects.ts) joined to their preview image
// (media.ts) by `id`, so the two lists no longer have to be in the same order.
import { PROJECT_DETAILS, type ProjectDetail } from "@/data/projects"
import { PROJECTS } from "@/data/media"

export type WorkProject = ProjectDetail & {
  /** Main preview image. Undefined when media.ts has no image for this project (the UI shows a placeholder). */
  image?: { src: string; alt: string }
}

export const WORK_PROJECTS: WorkProject[] = PROJECT_DETAILS.map((d) => {
  const img = PROJECTS.find((p) => p.id === d.id)
  return { ...d, image: img ? { src: img.src, alt: `${d.title} project preview` } : undefined }
})

// development-only: say so loudly when the two lists disagree, instead of silently pairing the wrong things
if (import.meta.env.DEV) {
  for (const p of WORK_PROJECTS) {
    if (!p.image) console.warn(`[Work] "${p.title}" (${p.id}) has no preview image in media.ts (PROJECTS).`)
  }
  for (const m of PROJECTS) {
    if (!PROJECT_DETAILS.some((d) => d.id === m.id)) {
      console.warn(`[Work] media.ts has an image for "${m.title}" (${m.id}) but projects.ts has no matching entry.`)
    }
  }
}
