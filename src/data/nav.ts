// links shown in the header
export const NAV = [
  { id: "about", label: "About", match: ["about"] },
  { id: "stack", label: "Skills", match: ["stack", "skills"] }, // the tech stack; also lights up over the scroll-card section
  { id: "work", label: "Work", match: ["work"] },
  { id: "journey", label: "Journey", match: ["journey"] },
  { id: "stats", label: "Stats", match: ["stats"] },
]

// every section in page order, used to work out where you are
export const SECTION_IDS = ["home", "about", "stack", "work", "skills", "journey", "stats", "contact"]

// links in the footer sitemap
export const SITEMAP = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "stack", label: "Skills" },
  { id: "work", label: "Work" },
  { id: "journey", label: "Journey" },
  { id: "stats", label: "Stats" },
  { id: "contact", label: "Contact" },
]