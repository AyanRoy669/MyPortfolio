import { useRef, useState } from "react"
import { PORTRAIT, RESUME } from "@/data/media"
import { motion, useScroll, useTransform } from "framer-motion"
import { FlippingWordSwap } from "@/components/ui/flipping-word-swap"
import { FillButton } from "@/components/FillButton"
import { Tilt } from "@/components/Tilt"
// useRef stores references to DOM elements.
// useState stores whether the portrait image has loaded successfully.
// PORTRAIT provides the image path from your media data file.
// motion makes elements animatable.
// useScroll tracks scroll progress through the Hero.
// useTransform maps one animation value into another.
// FlippingWordSwap animates between two words.
// LiquidGlass adds the glass effect.
// FillButton is your reusable animated link-button component.
const COPIES = [0, 1, 2, 3, 4]//COPIES is used to render five copies of your name. This creates a long line of repeated text for the oversized background effect.
//const TICKER = "/// OPEN FOR INTERNSHIPS /// EMBEDDED /// BACKEND /// CLOUD /// "//TICKER stores the message displayed in the scrolling band.
const rowClass = "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-none gap-[4vw] whitespace-nowrap font-display text-[clamp(120px,26vw,420px)] font-black uppercase leading-none tracking-tighter"//rowClass defines the styling for the oversized name rows, centering them and applying font styles. ; This is a reusable Tailwind class string for the oversized background name. ; Instead of repeating a long set of classes twice, you store them once and reuse them.

export function Hero() {
  const ref = useRef<HTMLElement>(null)//ref is a reference to the Hero section's DOM element. It allows you to track its position and size for scroll-based animations. ref will point to the entire Hero section.
  const [portraitOk, setPortraitOk] = useState(true)//portraitOk tracks whether the portrait image has loaded successfully. If it fails to load, you can display a fallback instead. It starts as true, assuming the image will load correctly. portraitRef will point to the portrait's wrapper element.
  //Why use a ref for the portrait? Because the Liquid Glass component receives: mouseContainer={portraitRef} This tells the glass effect to use the portrait area as its mouse interaction region. portraitOk controls whether the actual portrait image or a fallback is rendered.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] }) //tracking scroll progress through the Hero section. scrollYProgress is a value from 0 to 1 representing how far the user has scrolled through the Hero section. It starts at 0 when the top of the Hero is at the top of the viewport and reaches 1 when the bottom of the Hero reaches the top of the viewport.
//   This is a very important concept.
// Unlike the header's useScroll(), this one tracks the scroll progress of a specific element: your Hero section.
// The target is the section referenced by ref.
// The offset describes the points that define the progress range:
// - "start start": the top of the Hero meets the top of the viewport.
// - "end start": the bottom of the Hero meets the top of the viewport.
// Between those points, scrollYProgress changes from 0 to 1.
  const row1X = useTransform(scrollYProgress, [0, 1], ["0vw", "-45vw"]) // useTransform maps a source value to another range.
  const row2X = useTransform(scrollYProgress, [0, 1], ["0vw", "45vw"]) // The general syntax for useTransform is: useTransform(source, inputRange, outputRange)
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-25%"])
  const portraitY = useTransform(scrollYProgress, [0, 1], ["0%", "-8%"])
// means:
// - At scroll progress 0, horizontal position is 0vw.
// - At scroll progress 1, horizontal position is -45vw.
// - Between those values, Framer Motion calculates the intermediate position.
// You have two background rows:
// - row1X moves left.
// - row2X moves right.
// The text moves upward by 25%, while the portrait moves upward by only 8%.
  // That difference in movement speed creates the parallax illusion. Elements appear to occupy different visual depths.
  

  return (
    <section id="home" ref={ref} className="relative min-h-svh overflow-hidden">
{/* relative: establishes a positioning context for absolutely positioned children.
min-h-svh: gives the section at least the height of the small viewport unit, which helps account for mobile browser UI.
overflow-hidden: hides the portions of oversized moving text that extend beyond the section.
border-b-[3px]: adds the bottom border.
      layer 1: giant name, centered, panning in opposite directions on scroll */}

      <div aria-hidden="true" className=" reveal-fade">
        {/* The background name uses two layers.
        The first : */}
        <motion.div style={{ x: row1X }} className={`${rowClass} text-transparent [-webkit-text-stroke:3px_var(--line)]`}>
          {COPIES.map((i) => <span key={i}>Ayan Roy</span>)} {/*This creates an outlined name repeated five times. The text is transparent, but the CSS text stroke makes its outline visible.*/}
        </motion.div>

        {/* The second layer: */}
        <motion.div style={{ x: row2X }} className={`${rowClass} text-ink/5`}>
          {COPIES.map((i) => <span key={i}>Ayan Roy</span>)}
        </motion.div>
        {/* This creates the second row using very low-opacity ink colour.
Since the rows move in opposite directions, they create a layered visual effect while the visitor scrolls.
aria-hidden="true" is used because these background copies are decorative rather than meaningful content. */}
      </div>

      {/* layer 2 and 3: text (fast) and portrait (slow) */}
      <div className="relative z-10 mx-auto grid min-h-svh max-w-7xl grid-cols-1 items-center gap-12 px-4 pb-28 pt-28 md:grid-cols-12 md:px-8">
{/* relative z-10: positions the content above the decorative background.
mx-auto: horizontally centres the container.
grid: uses CSS Grid for layout.
max-w-7xl: prevents the content from stretching too widely on large screens.
grid-cols-1: uses one column by default.
md:grid-cols-12: switches to a 12-column grid at the medium breakpoint. */}
        <motion.div style={{ y: textY }} className="md:col-span-7"> {/* The text takes 7 columns*/ }
          <div className="reveal mb-6 [--d:.3s]">
            <span className="inline-block -rotate-2 cursor-default border-[3px] border-line bg-sun px-3 py-1 font-mono text-xs font-bold text-black shadow-brutal-sm transition-[filter,rotate] duration-200 hover:rotate-0 hover:invert">
              ● OPEN FOR INTERNSHIPS
            </span>
          </div>

          <h1 className="font-display text-[clamp(44px,8vw,120px)] font-black uppercase leading-[0.9] tracking-tighter pointer-events-auto reveal [--d:.45s]">
            I build systems that
            <FlippingWordSwap //The FlippingWordSwap component animates between WATCH and LISTEN.
              word1="WATCH"
              word2="LISTEN"
              className="block text-cobalt"
              toClassName="text-coral"
              duration={400}
              stagger={44}
              style={{ fontSize: "clamp(44px, 8vw, 120px)", fontWeight: 900, lineHeight: 0.9, letterSpacing: "-0.04em" }}
              // word1 and word2: the two words being swapped.
              // duration: how long the character flip takes.
              // stagger: the delay between individual character animations.
              // className: styling for the first word.
              // toClassName: styling for the second word.
              // The style prop supplies responsive font sizing and heading typography to the component.
              // The overall idea is that the Hero statement remains readable, while the final action word changes to make the introduction more dynamic.
            />
          </h1>

          <p className="mt-6 max-w-xl text-lg font-medium reveal [--d:.6s]"> {/*The reveal and [--d:.6s] classes are custom CSS animation hooks. The second sets a custom CSS variable used as an animation delay. */}
            B.Tech CSE student interested in FullStack Development, Mobile Applications, Backends, and Cloud Pipelines.
          </p>

          <div className="mt-8 flex flex-wrap gap-4 pointer-events-auto reveal [--d:.75s]">
            <FillButton
              href="#work"
              bunny="button"
              className="bg-ink text-paper hover:text-black active:text-black [--fill:#FFD60A] [--fill-active:#FF5C39]"
            >
              View work
            </FillButton>
            <FillButton
              href="#contact"
              bunny="contact"
              className="bg-paper text-ink hover:text-white active:text-black [--fill:#2F4BFF] [--fill-active:#FFD60A]"
            >
              Get in touch
            </FillButton>
            <FillButton
              href={RESUME}
              download
              bunny="download"
              className="bg-sun text-black hover:text-black active:text-white [--fill:#FF5C39] [--fill-active:#2F4BFF]"
            >
              Download CV
            </FillButton>
          </div>
        </motion.div>

        <motion.div style={{ y: portraitY }} className="relative mx-auto w-full max-w-md md:col-span-5 reveal [--d:.5s]">
          <Tilt max={6}><div className="relative aspect-[4/5]">
            {/* offset colour block + framed panel */}
            <div className="absolute inset-0 translate-x-4 translate-y-4 border-[3px] border-line bg-coral" /> { /* The first block is shifted slightly right and down. The second sits directly over it. */ }
            <div className="absolute inset-0 border-[3px] border-line bg-sun" />

            {portraitOk ? (
              <img
                src={PORTRAIT}
                alt="Portrait of Ayan Roy"
                onError={() => setPortraitOk(false)}
                className="absolute bottom-0 left-1/2 h-[112%] max-w-none -translate-x-1/2 object-contain object-bottom"
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center font-display text-8xl font-black text-black/15">AR</div>
            )}
            {/* This is conditional rendering.
            If portraitOk is true, React renders the image.
            If the image fails to load, the browser fires onError, which changes the state to false. React then replaces the missing image with the letters AR.
            That is a useful fallback because a broken image path won't leave an empty portrait frame. */}
            <span className="absolute -left-3 -top-4 -rotate-6 border-[3px] border-line bg-paper px-3 py-1 font-mono text-xs font-bold text-ink shadow-brutal-sm">
              AYAN.JPG
            </span>
          </div></Tilt>
        </motion.div>
      </div>
    </section>
  )
}// Summary: the Hero is a combination of normal React layout, a 12-column responsive grid, scroll-linked transforms, a third-party glass effect, an animated word component and a CSS marquee. The most important concept here is that Framer Motion does not need to know the exact scroll distance in pixels: it maps the Hero's progress to the visual changes you define.