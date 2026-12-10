import { useEffect, useState } from "react" //useState stores information that can change while the component is alive. When state changes, React can render the component again using the new values.
//useEffect lets the component run side effects, such as starting timers or changing browser styles.
import { motion } from "framer-motion" //motion is Framer Motion's animated version of normal HTML elements.
import { PROJECTS } from "@/data/media" //PROJECTS is imported from your data file. The loader cycles through those images rather than hardcoding image paths.

const DURATION = 2200 // how long the counter runs (ms)
const FLIP_MS = 150   // how long each image shows (ms)
const DEV = false      // set to false before publishing so returning visitors skip the intro

type Phase = "count" | "hide" | "split" //is a union type. It means that a variable of type Phase is only allowed to contain one of those three strings.
//This prevents accidental values such as "finished" or "loading" being passed into the animation logic.

//The component's state :
export function Preloader() {
  const [skip] = useState( //skip decides whether the preloader should be skipped. It is true if the user has already seen the preloader or if they have requested reduced motion in their system settings.
    () =>
      matchMedia("(prefers-reduced-motion: reduce)").matches || //checks whether the visitor has requested reduced motion in their operating system or browser settings.
      (!DEV && !!sessionStorage.getItem("preSeen")) //checks whether the preloader has already been seen in the current browser session, but only when DEV is false.
  )//The !! converts the value to a boolean. If the item exists, it returns true; if it doesn't exist, it returns false.
  
  const [done, setDone] = useState(skip)//done is true when the preloader has finished and should be removed from the DOM. It starts as true if skip is true, meaning the preloader should be skipped. ; It initially uses the value of skip. If the preloader should be skipped, done starts as true.
  const [phase, setPhase] = useState<Phase>("count") //phase is a string that can only be one of the three values defined in the Phase type. It starts as "count", meaning the preloader is in the counting phase. The other two phases are "hide" and "split", which control different parts of the animation.
//   Controls which stage of the animation is active:
// - "count": show the image and number.
// - "hide": shrink and fade the image.
// - "split": move the top and bottom panels apart.
  
  const [count, setCount] = useState(0)//count Stores the percentage displayed on screen, from 0 to 100.
  const [frame, setFrame] = useState(0)// frame Stores the index of the current image being displayed. It starts at 0, meaning the first image in the PROJECTS array. Tracks which project image should be visible.

  //The useEffect hook runs the animation logic when the component is mounted. It sets up timers and animation frames to update the state over time, creating the preloader animation. When the component is unmounted, it cleans up the timers and restores the page's scroll behavior.
  useEffect(() => {
    const root = document.documentElement
    if (skip) {//If skip is true, the preloader should be skipped. In that case, it immediately adds the "hero-in" class to the root element and returns early, skipping the rest of the animation logic.
      //When the intro should be skipped, it adds the class that reveals the hero and exits the effect early.
      root.classList.add("hero-in")
      return
    }
    if (!DEV) sessionStorage.setItem("preSeen", "1")//If DEV is false, it sets a sessionStorage item named "preSeen" to "1". This marks that the preloader has been seen in this session, so it won't show again if the user refreshes the page.
    root.style.overflow = "hidden" // lock scroll while the loader plays
    // /That avoids the visitor scrolling the actual page while the preloader is covering it.
    

    const timers: number[] = []
    let raf = 0
    const flip = window.setInterval(() => setFrame((f) => f + 1), FLIP_MS)// flip is a timer that increments the frame state every FLIP_MS milliseconds. This changes which image is displayed in the preloader.
    //This is the functional form of a React state update. React supplies the latest previous value, and the callback returns the next value.
    //This is safer than relying on a potentially old captured value.
    const t0 = performance.now()// t0 Stores the timestamp when the animation starts. It is used to calculate how much time has passed and how far along the counting animation should be.; it is the animatin timer, This records a high-resolution starting timestamp.

    const tick = (now: number) => {
// now - t0 calculates how much time has passed.
// Dividing by DURATION gives progress as a value between approximately 0 and 1.
// Math.min(..., 1) prevents progress from exceeding 1.
// Multiplying by 100 converts the progress into a percentage.
// Math.round() rounds it to an integer.

      const p = Math.min((now - t0) / DURATION, 1)
      setCount(Math.round(p * 100))
      if (p < 1) {
        raf = requestAnimationFrame(tick)
        return
      }
// requestAnimationFrame asks the browser to call the function again before its next repaint.
// It is commonly used for smooth visual updates because it follows the browser's rendering cycle.
// When the progress reaches 1, the animation moves to the next phase:

      window.clearInterval(flip) //The image rotation stops, and the image card begins to disappear.
      setPhase("hide") // the image card shrinks away
      timers.push(
        //Then the nested timeouts schedule the next stages:
        window.setTimeout(() => {
          setPhase("split") // the word splits open
          timers.push(window.setTimeout(() => root.classList.add("hero-in"), 350)) // hero builds in
          timers.push(
            window.setTimeout(() => {
              root.style.overflow = ""
              setDone(true)
            }, 1500)
          )
        }, 450)
        //The nested timers create a sequence without having to run all the animation stages at the same time.
      )
    }
    raf = requestAnimationFrame(tick)

// The cleanup function runs when the component is unmounted. It cancels the animation frame, clears the image flip interval, clears any remaining timeouts, and restores the page's scroll behavior.
// This is the cleanup function returned from useEffect.
// Why is cleanup necessary?
// Imagine the component disappears while its timer is still running. Without cleanup, that timer might continue attempting to update a component that is no longer mounted.
// Likewise, you do not want an unfinished animation to leave the whole page with scrolling disabled.
// So cleanup cancels the animation frame, interval and all timeouts, and restores the overflow style.
// This is a fundamental React habit: whenever an effect creates something that continues running outside React, you should consider how it will be cleaned up.
      return() => {
      cancelAnimationFrame(raf)
      window.clearInterval(flip)
      timers.forEach(window.clearTimeout)
      root.style.overflow = ""
    }
  }, [skip])

  // The render condition and the image index :
  //Once the loading animation has finished, the preloader returns null.
  //In React, returning null means "render nothing."
  if (done) return null//If done is true, the preloader has finished and should be removed from the DOM. In that case, the component returns null, meaning it renders nothing. This effectively removes the preloader from the page once its animation is complete.

  const current = frame % PROJECTS.length// current calculates which image from the PROJECTS array should be displayed based on the current frame. It uses the modulo operator to loop back to the first image after reaching the last one, creating a continuous cycle through the images.
  //The modulo operator % keeps the frame index within the valid image range. This makes the image rotation loop back to the first image.
  

  return (
    <div className="fixed inset-0 z-[100]" aria-hidden="true">
{/* fixed fixes the element relative to the browser window.
inset-0 places all four edges at zero, so it covers the viewport.
z-[100] gives it a high stacking order, placing it above ordinary page content.
aria-hidden="true" marks this purely visual element as hidden from assistive technologies. */}
      
      {/* The two halves of the screen that split apart during the animation. Each half is a motion.div that animates its vertical position based on the current phase. The top half moves up, and the bottom half moves down when the phase is "split". Each half contains a span with the text "Ayan Roy" styled to be large and bold. */}
      {/* The top and bottom panels are generated from an array */}
      {(["top", "bottom"] as const).map((side) => (//This is a useful React pattern: instead of writing nearly identical JSX twice, you loop over two values and render one panel for each.
//as const tells TypeScript to preserve the literal types "top" and "bottom" instead of widening them to a general string type.
        
        <motion.div
          key={side}
          className={`absolute inset-x-0 h-1/2 overflow-hidden bg-paper ${
            side === "top" ? "top-0 border-b-[3px]" : "bottom-0 border-t-[3px]"
          } border-line`}
           animate={{ y: phase === "split" ? (side === "top" ? "-101%" : "101%") : "0%" }}//+++This uses nested conditional expressions.
// - If the phase is not "split", the panel stays at 0%.
// - If it is "split", the top panel moves up by 101% of its own height.
// - The bottom panel moves down by 101%.
// The extra 1% helps ensure the panels move completely outside the viewport.
// So it is full size and visible during the counter phase, then shrinks slightly and fades out in the next phase.          
          transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
        >
          {/* each half shows its half of a full-screen-tall box, so the cut lines up exactly */}
          <div
            className={`absolute inset-x-0 grid h-[200%] place-items-center ${
              side === "top" ? "top-0" : "bottom-0"
            }`}
          >
            <span className="whitespace-nowrap font-display text-[clamp(70px,18vw,280px)] font-black uppercase leading-none tracking-tighter text-ink">Ayan Roy</span>
          </div>
        </motion.div>
      ))}

      <motion.div
        className="absolute left-1/2 top-1/2 z-10 aspect-[3/4] w-[min(52vw,340px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden border-[3px] border-line bg-sun shadow-brutal"
        animate={{ scale: phase === "count" ? 1 : 0.85, opacity: phase === "count" ? 1 : 0 }}
        transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
      >
        {PROJECTS.map((p, i) => (
          <img
            key={p.src}
            src={p.src}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            style={{ opacity: i === current ? 1 : 0 }}
          />
        ))}
      </motion.div>

      <motion.div
        className="absolute bottom-5 left-6 z-10 font-display text-[clamp(28px,5vw,56px)] font-black tabular-nums text-ink"
        animate={{ opacity: phase === "count" ? 1 : 0 }}
      >
        {String(count).padStart(3, "0")} {/*The count is displayed as a three-digit number, padded with leading zeros if necessary. For example, 5 becomes "005", and 42 becomes "042". This ensures a consistent visual format during the counting animation. This converts the number to a string and pads it to three characters. */}
      </motion.div>
    </div>
  )
}
// Examples:
// - 4 becomes 004.
// - 35 becomes 035.
// - 100 stays 100.
// This is why the counter looks like a three-digit digital display.

// What you should take away from this file: your preloader is not one single animation. It's a small state machine. React state decides which stage is active, browser timers decide when to change stages, and Framer Motion interpolates the visual properties.