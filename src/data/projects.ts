export type ProjectDetail = {
  id: string // stable key: joins this entry to its image in media.ts (PROJECTS)
  title: string
  category: string // short label shown in the Work directory
  tagline: string
  status: string
  stack: string[]
  problem: string
  constraint: string
  built: string
  broke: string
  learned: string
    link?: { label: string; href: string }
  accent: string
  color: string // this project's colour: chip, numbers, hover fills and the marker dot in the Work section
  onColor: string // text colour that reads well on top of `color`
  // optional: shown in the case study only when present
  overview?: string
  gallery?: { src: string; alt: string }[]
}

// Order here = order in the Work directory. Images are matched by `id`, not by position.
export const PROJECT_DETAILS: ProjectDetail[] = [
  {
    id: "sentinel-x",
    color: "#FFD60A",
    onColor: "#000000",
    category: "Embedded Systems",
    title: "Sentinel-X",
    tagline: "A LoRa emergency communication network on ESP32 hardware.",
    status: "ECS Project",
    stack: ["ESP32", "LoRa SX1278", "C++", "I2S"],
    problem: "Keeps people reachable when phone networks are down.",
    constraint: "An ESP32-CAM exposes only about 8 free GPIO pins, and every module wanted one.",
    built:
      "Node hardware design, pin mapping and the firmware modules. CRC16 and the packetizer are verified on real hardware (21/21 assertions); audio clarity is still in progress.",
    broke:
      "A GPIO assigned twice, a button on a pin with no pull resistor, and a board that cannot share LoRa SPI with I2S audio.",
        learned: "Test every module alone before you trust the whole.",
    accent: "bg-sun text-black",
  },
  {
    id: "ibvap",
    color: "#24A40F",
    onColor: "#FFFFFF",
    category: "Video Analytics",
    title: "IBVAP",
    tagline: "Border-surveillance video analytics for Smart India Hackathon 2026.",
    status: "Smart India Hackathon",
    stack: ["Python", "FastAPI", "SQLite", "Streamlit"],
    problem: "Turn existing CCTV feeds into smart alerts.",
    constraint: "Six people building modules in parallel that all had to fit together.",
    built:
      "My part: the SQLite logging layer, the Python API, and the dashboard with its own design system.",
    broke:
      "A silent fallback scrambled data columns, and mismatched function signatures broke event logging.",
    learned: "Integration bugs hide in silent fallbacks, so make failures loud.",
      link: { label: "My fork on GitHub", href: "https://github.com/AyanRoy669/sih-border-surveillance" },
      accent: "bg-[#24a40f] text-white",
  },
  {
    id: "arivoo",
    color: "#2F4BFF",
    onColor: "#FFFFFF",
    category: "Mobile Application",
    title: "Arivoo",
    tagline: "A school attendance app, built solo as a learning clone.",
    status: "Demo Clone App",
    stack: ["Flutter", "Firebase", "Supabase"],
    problem: "A parent-facing app for attendance and events.",
    constraint: "Learning a full mobile stack end to end, alone.",
    built:
      "Parent login, attendance calendar, event dashboard, notifications, admin panel, dark mode and PDF/image attachments, shipped as a signed release APK.",
    broke:
      "Supabase row-level security blocked uploads until I wrote an explicit insert policy, and Gradle versions and release signing fought back too.",
        learned: "Security rules fail silently, so read the policy before blaming the code.",
        accent: "bg-cobalt text-white",
  },
  // {
  //   id: "spotify-galaxy",
  //   color: "#9B6BFF",
  //   onColor: "#000000",
  //   category: "Creative Technology",
  //   title: "Spotify Galaxy",
  //   tagline: "Your listening history as a 3D solar system.",
  //   status: "In progress",
  //   stack: ["Next.js", "TypeScript", "Postgres", "three.js"],
  //   problem: "Show what you actually listen to as a map you can explore.",
  //   constraint: "Spotify removed much of its API data, so the design works around it.",
  //   built:
  //     "An export-upload path parsed in the browser (only artist names reach the server), a privacy allowlist, and a ranked artist table from my own history.",
  //   broke: "A version file made the first CI run fail because it resolved as “24s”.",
  //   learned: "Privacy by design means deciding what never leaves the browser.",
  //   accent: "bg-sun text-black",
  // },
  {
    id: "pharmanexus",
    color: "#FF5C39",
    onColor: "#000000",
    category: "Web Platform",
    title: "PharmaNexus",
    tagline: "An investment strategy tool for a pharma competition.",
    status: "IIT Bhu Hackathon 2005",
    stack: ["Flask", "React", "Tailwind", "ML"],
    problem: "Helps a fictional company allocate capital across drug-discovery strategies.",
    constraint: "A demo audience needs a simple interface even when the backend is not.",
    built:
      "A Flask API with RandomForest and GNN models, an LLM analyst layer, and a React + Vite + Tailwind frontend.",
    broke: "Competing versions of the main app file, and too many tabs for a demo.",
      learned: "Consolidate the UI for the audience, not for the architecture.",
    accent: "bg-coral text-black",
  },
]