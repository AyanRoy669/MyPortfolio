import { Kinetic } from "@/components/Kinetic"
import { Signature } from "@/components/ui/signature"
import { ABOUT_PHOTO } from "@/data/media"
import { BIO, FACTS, HOW_I_WORK } from "@/data/profile"
import { Tilt } from "@/components/Tilt"

export function About() {
  return (
    <section id="about" className="border-b-[3px] border-line px-4 py-24 md:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="font-mono text-sm font-bold uppercase" />
        <h2 className="mt-2 font-display text-[clamp(48px,9vw,140px)] font-black uppercase leading-[0.9] tracking-tighter">
          <Kinetic text="Behind the" />{" "}
          <span className="font-accent font-normal normal-case italic">
            <Kinetic text="build" delay={0.25} maskClassName="pr-[0.25em] -mr-[0.25em]" />
          </span>
        </h2>

        <div className="mt-14 grid items-start gap-14 md:grid-cols-12">
          {/* portrait */}
          <div className="relative mx-auto w-full max-w-md md:col-span-5">
            <Tilt max={6}>
              <div className="relative aspect-[4/5]">
                <div className="absolute inset-0 translate-x-4 translate-y-4 border-[3px] border-line bg-cobalt" />
                <div className="group absolute inset-0 overflow-hidden border-[3px] border-line bg-coral">
                  <img
                    src={ABOUT_PHOTO}
                    alt="Ayan Roy"
                    className="h-full w-full object-cover object-top grayscale transition-[filter,scale] duration-500 ease-out group-hover:scale-105 group-hover:grayscale-0 group-active:grayscale-0"
                  />
                </div>
                <span className="absolute -right-3 -top-4 rotate-6 border-[3px] border-line bg-paper px-3 py-1 font-mono text-xs font-bold text-ink shadow-brutal-sm">
                  VIT-AP / CSE
                </span>
              </div>
            </Tilt>
          </div>

          {/* words */}
          <div className="md:col-span-7">
            <div className="space-y-5 text-lg md:text-xl">
              {BIO.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            <dl className="mt-8 grid grid-cols-2 border-[3px] border-line">
              {FACTS.map(([label, value], i) => (
                <div
                  key={label}
                  className={`p-4 ${i % 2 === 0 ? "border-r-[3px] border-line" : ""} ${i > 1 ? "border-t-[3px] border-line" : ""}`}
                >
                  <dt className="font-mono text-xs font-bold uppercase text-coral">{label}</dt>
                  <dd className="mt-1 font-display text-lg font-black uppercase leading-tight">{value}</dd>
                </div>
              ))}
            </dl>

            {/* <div className="mt-8">
              <p className="font-mono text-xs font-bold uppercase text-coral">How I work</p>
              <ul className="mt-3 space-y-2">
                {HOW_I_WORK.map((line) => (
                  <li key={line} className="border-l-[3px] border-line pl-3">
                    {line}
                  </li>
                ))}
              </ul>
            </div> */}

            <Signature text="Ayan Roy" fontSize={64} inView duration={1.6} className="-my-6 mt-6 text-ink" />
          </div>
        </div>
      </div>
    </section>
  )
}