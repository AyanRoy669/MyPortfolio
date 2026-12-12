// The map behind the heart is a drawn, dark street map (src/lib/cityArt.ts).
// Want a real one instead? Screenshot your area from any map, drop it in public/assets/journey/,
// and point this at it. It is stretched over the area below (drawing units, the heart is about
// 1150 wide and 1040 tall, centred on x=0, y=90) and darkened automatically.
export const MAP_IMAGE: { src: string; x: number; y: number; w: number; h: number } | null = null
// example: { src: "/assets/journey/map.png", x: -1900, y: -1200, w: 3800, h: 2600 }

export const HOME = { lat: 22.6190006, lng: 88.3891811 } // kept for reference, no longer used
// a photo is either just its path, or a path with a caption shown under it (and in the viewer)
export type JourneyImage = string | { src: string; caption?: string }
export const asPhoto = (img: JourneyImage) => (typeof img === "string" ? { src: img } : img)
export type Stop = {
  id: string
  place: string // short name shown on the map pin and timeline
  date: string
  title: string
  story: string
  emoji: string
  color: string // pin and card-header colour (keep it light so black text stays readable)
  district: string // faint label printed on the map next to the pin
  images: JourneyImage[] // photos in public/assets/journey/, e.g. "/a.png" or { src: "/a.png", caption: "Day 1" } // photos in public/assets/journey/
  links?: { label: string; href: string }[]
}

// Rewrite the stories in your own voice. Add or remove stops freely (the route spaces them evenly).
export const STOPS: Stop[] = [
  {
    id: "school",
    place: "St. Xavier’s Institution",
    date: "School years",
    title: "Where it all began.",
    story: "I did my schooling at St. Xavier’s Institution, Panihati, the foundation for everything that came after.",
    emoji: "🏫",
    color: "#FFD60A",
    district: "School District",
    images: [{ src: "/assets/journey/school-1.png", caption: "My School" }, { src: "/assets/journey/school-2.png", caption: "Class Group Photo" }, { src: "/assets/journey/school-3.png", caption: "Our Last School Trip" }],
  },
  {
    id: "college",
    place: "VIT-AP",
    date: "2025 – Present",
    title: "Engineering begins.",
    story:
      "I’m a second-year B.Tech CSE student at VIT-AP, learning by building real things: an emergency radio network, a school attendance app, a border-surveillance dashboard, and this portfolio. Right now I’m digging into Java full stack, cloud and DevOps.",
    emoji: "🎓",
    color: "#FF5C39",
    district: "Campus",
    images: [{ src: "/assets/journey/college-1.png", caption: "Central Block" }, { src: "/assets/journey/college-2.png", caption: "1st Year" }, { src: "/assets/journey/college-3.png", caption: "My First College Event" }],
  },
  {
    id: "sih",
    place: "SIH 2026",
    date: "2026",
    title: "Smart India Hackathon.",
    story:
      "With my team The Outliers I’m building IBVAP, an AI video-analytics platform that turns existing CCTV into smart border-surveillance alerts (problem statement 26187). My part is the database layer, the API and the dashboard. Now preparing for Round 2.",
    emoji: "🚀",
    color: "#3DDC97",
    district: "Hackathon Row",
    images: [{ src: "/assets/journey/sih-1.png", caption: "SIH Team Photo" }, { src: "/assets/journey/sih-2.png", caption: "Idea Presentation" }, { src: "/assets/journey/sih-3.png", caption: "Final Demo" }],
  },
  {
    id: "achievements",
    place: "Achievements",
    date: "2024 – 2026",
    title: "Proof of work.",
    story:
      "PharmaNexus reached Round 2 at IIT BHU. I pitched “Rent a Brain” at Spark-Tank, and I’ve completed Forage job simulations with HPE, Walmart Global Tech, Datacom (two) and TATA.",
    emoji: "🏆",
    color: "#67E8F9",
    district: "Achievements Ave",
    images: [{ src: "/assets/journey/cert-1.png", caption: "IIT Hyderabad Hackathon" }, { src: "/assets/journey/cert-2.png", caption: "Datacom Job Simulation" }, { src: "/assets/journey/cert-3.png", caption: "Gemini GameOn Night" }],
  },
  {
    id: "creator",
    place: "Creator corner",
    date: "Ongoing",
    title: "Beyond the code.",
    story:
      "This is my corner for sharing what I build and learn: project breakdowns, build logs and the occasional experiment. Tell me what you’d like to see.",
    emoji: "🎬",
    color: "#B388FF",
    district: "Creator Corner",
    images: [],
    links: [{ label: "Instagram", href: "https://www.instagram.com/_.maybe_ayan._/", }, { label: "LinkedIn", href: "https://www.linkedin.com/in/ayan-roy-73480b3ba/", },],
  },
]