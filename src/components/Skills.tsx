import { ScrollSplitCard } from "@/components/ui/scroll-split-card"
import { Kinetic } from "@/components/Kinetic"
import { WIDE } from "@/data/media"

const tag = (text: string) => (
  <span className="inline-block border-2 border-current px-2 py-0.5 font-mono text-[10px] font-bold uppercase sm:text-xs">
    {text}
  </span>
)

const CARDS = [
  {
    title: "Embedded systems",
    description:
      "ESP32 and ESP32-S3 boards, LoRa SX1278 radios, I2S audio, SPI and UART, with C++ firmware and CRC-checked packets.",
    bgColor: "#FFD60A",
    textColor: "#111111",
    icon: tag("01 / Hardware"),
  },
  {
    title: "Backend & APIs",
    description:
      "Python with Flask and FastAPI, REST APIs, SQLite and Postgres, JWT auth, WebSockets and Celery workers.",
    bgColor: "#FF5C39",
    textColor: "#111111",
    icon: tag("02 / Software"),
  },
  {
    title: "Mobile, web & cloud",
    description:
      "Flutter with Firebase and Supabase, React with Vite and Tailwind, GitHub Actions and Azure basics.",
    bgColor: "#2F4BFF",
    textColor: "#FFFFFF",
    icon: tag("03 / Product"),
  },
]

export function Skills() {
  return (
    <section id="skills" className="border-b-[3px] border-line">
      <div className="mx-auto max-w-7xl px-4 pt-24 md:px-8">
        <div className="font-mono text-sm font-bold uppercase">
        </div>
        <h2 className="mt-2 font-display text-[clamp(48px,9vw,140px)] font-black uppercase leading-[0.9] tracking-tighter">
          <Kinetic text="What’s in the" />{" "}
          <span className="font-accent font-normal normal-case italic">
            <Kinetic text="toolbox?" delay={0.25} maskClassName="pr-[0.25em] -mr-[0.25em]" className="text-coral" />
          </span>
        </h2>
      </div>

      <ScrollSplitCard className="h-[380vh]" imageSrc={WIDE} cards={CARDS} />
    </section>
  )
}