// Header.tsx — navigation, active section and scroll progress
// Your header does more than display navigation links. It also:
// - Appears after the visitor scrolls down.
// - Highlights the section currently being viewed.
// - Displays a mobile menu on smaller screens.
// - Shows a progress bar that grows as the visitor scrolls.
import { useEffect, useState } from "react" // useEffect is a React hook that lets you perform side effects in function components. It runs after the component renders and can be used for tasks like data fetching, subscriptions, or manually changing the DOM.
//useState stores values that change, such as whether the menu is open.
//useEffect runs browser-related logic, such as registering a scroll event listener.
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "framer-motion"
// The Framer Motion imports each have a different purpose:
// Import	              Purpose
// motion	              Turns normal elements into animated elements.
// AnimatePresence	    Allows exit animations when elements are removed from the React render tree.
// useScroll	          Tracks scroll position and scroll progress.
// useSpring	          Makes a changing animation value move smoothly, with spring-like motion.
// useMotionValueEvent	Runs a callback when a Framer Motion value changes.
import { ThemeToggle } from "@/components/ThemeToggle"
import { NAV, SECTION_IDS } from "@/data/nav"

const IDS = SECTION_IDS

function useActiveSection(ids: string[]) { //This is a custom React hook. A custom hook is a function that uses React hooks to package reusable behaviour. Its name starts with use, which is the React convention. Here it returns the currently active section ID. Initially, the active section is the first ID, which is "home"
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    const onScroll = () => {//The effect creates a function called onScroll. This function will run whenever the visitor scrolls.
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40 //These browser properties mean:
// - window.innerHeight: visible height of the browser window.
// - window.scrollY: how far the visitor has scrolled vertically.
// - document.documentElement.scrollHeight: the total height of the page.
// When the bottom of the visible window gets within 40 pixels of the page's bottom, atBottom becomes true.
      let current = ids[0] //The function starts by assuming the Home section is active.

      ids.slice(0, -1).forEach((id) => { //slice(0, -1) creates a copy of the array without the last item. In your case, it excludes Contact. forEach() then checks each remaining section.
        const el = document.getElementById(id) //finds the HTML element with that section ID. ; For example, when id is "work", it searches for: <section id="work">
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) current = id //getBoundingClientRect().top returns the section's top position relative to the browser viewport. ; the comparison checks if the section's top is above 40% of the viewport height. If it is, that section is considered active, and current is updated to that ID.
      })
       if (atBottom) current = ids[ids.length - 1] // Contact lights up at the very bottom
//       forces the last navigation item, Contact, to become active when the visitor reaches the bottom of the page.
// Why exclude Contact from the normal loop? Because the code deliberately uses the page-bottom check to activate it. This is a simple approach, although it means Contact won't be highlighted just because its heading enters the upper 40% of the viewport.
      
      setActive(current) //updates React state. React then renders the navigation again with the new active item.
    }

// The first call checks the active section immediately, without waiting for the visitor to scroll.
// The second line registers a browser scroll listener.
// passive: true tells the browser that this listener will not call preventDefault() to block scrolling. This gives the browser more freedom to process scrolling smoothly.
// The cleanup function removes the listener when the component is removed.
// This is important because otherwise every new mount could add another listener, causing unnecessary repeated work.
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [ids])
  return active//the hook returns the currently active section ID. The Header component uses this to highlight the correct navigation link.
}
//The Header component's own state :
export function Header() {//There are two state values:
// - show: should the header be visible?
// - open: should the mobile menu be expanded?
// active comes from the custom hook we just examined.
  const [show, setShow] = useState(false)
  const [open, setOpen] = useState(false)
  const active = useActiveSection(IDS)

  const { scrollY, scrollYProgress } = useScroll() //This gives us two scroll values:
// - scrollY: the current vertical scroll distance.
// - scrollYProgress: the overall scroll progress from 0 to 1.
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 }) //This takes the raw scroll progress and smooths it using spring physics.
// The values control the spring's behaviour:
// - stiffness controls how strongly it moves toward the target.
// - damping controls how much oscillation is reduced.
// - restDelta defines how close it must get to the target before considering itself settled.
  
  useMotionValueEvent(scrollY, "change", (v) => {
    setShow(v > 120)
    if (v <= 120) setOpen(false)
  })
  //Whenever the scroll position changes:
// - If the visitor has moved more than 120 pixels down, show the header.
// - Otherwise, hide it.
// - Also close the mobile menu when the page returns close to the top.
// This gives you a header that stays out of the way during the initial hero view but becomes available while scrolling.

  return (
    //A normal <header> becomes <motion.header> so Framer Motion can animate it.
// initial={false} tells Framer Motion not to apply a separate initial animation state.
// The animate property changes the vertical position:
// - y: 0: header is in its normal position.
// - y: "-110%": header moves up by 110% of its own height, hiding it above the viewport.
    // The spring transition makes this movement feel less mechanical.
    
    <motion.header
      initial={false}
      animate={{ y: show ? 0 : "-110%" }}
      transition={{ type: "spring", stiffness: 260, damping: 30 }}
      className="fixed inset-x-0 top-0 z-50 border-b-[3px] border-line bg-paper"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <a
          href="#home"
          className="border-[3px] border-line bg-sun px-3 py-1 font-display text-lg font-black tracking-tight text-black shadow-brutal-sm"
        >
          AYAN.ROY
        </a>

        {/*desktop navigation*/}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main"> {/*The nav element is hidden on small screens and becomes a flex container on medium and larger screens. It contains the main navigation links. The aria-label="Main" attribute provides an accessible name for the navigation region, helping screen readers identify it as the primary navigation menu.
        hidden md:flex means the desktop navigation is hidden by default and becomes a flex container at the medium breakpoint.*/}
          {NAV.map((n) => ( //generates one anchor for each navigation item.
            <a
              key={n.id}//The key prop gives React a stable identity for each generated element. It helps React track items when lists are rendered or updated.
              href={`#${n.id}`}//creates the anchor destination. For example, "work" becomes "#work".
              className={`px-3 py-1.5 font-mono text-sm font-bold uppercase transition-colors ${
                n.match.includes(active) ? "bg-ink text-paper" : "hover:bg-sun hover:text-black" //ternary operator checks if the current navigation item is the active one. If it is, it applies a dark background and light text. If not, it applies hover styles that change the background and text color when the user hovers over the link.
                //condition ? value-if-true : value-if-false ====> If the navigation item matches the active section, it receives the dark background and light text. Otherwise, it gets the hover styling.
              }`}
            >
              {n.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <a
            href="#contact"
            className="hidden border-[3px] border-line bg-coral px-4 py-2 font-display text-sm font-black uppercase text-black shadow-brutal-sm transition-all active:translate-x-[3px] active:translate-y-[3px] active:shadow-none md:inline-block"
          >
            Hire me
          </a>
          <button
            onClick={() => setOpen((o) => !o)}// toggles the open state when clicked. It uses a functional update to ensure it always gets the latest state value, flipping it between true and false.
            aria-expanded={open}//The aria-expanded attribute indicates whether the mobile menu is currently expanded (true) or collapsed (false). This improves accessibility by informing assistive technologies about the menu's state.
            className="border-[3px] border-line px-3 py-2 font-mono text-xs font-bold uppercase md:hidden"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
//             This is a common pattern.
// open && (...) means "render the menu only when open is true."
// AnimatePresence lets the menu animate out when React removes it.
// The initial, animate, and exit values control its entrance and exit:
// - Enter from slightly above with zero opacity.
// - Move to its normal position and full opacity.
// - When closed, fade out and move slightly upward.
// The link's onClick={() => setOpen(false)} closes the menu once an item is selected.
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="border-t-[3px] border-line bg-paper px-4 py-3 md:hidden"
          >
            {NAV.map((n) => (
              <a
                key={n.id}
                href={`#${n.id}`}
                onClick={() => setOpen(false)}
                className={`block border-b-2 border-line/20 px-2 py-3 font-mono text-sm font-bold uppercase ${
                  n.match.includes(active) ? "bg-ink text-paper" : ""
                }`}
              >
                {n.label}
              </a>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>

      {/* scroll progress */}
      <motion.div style={{ scaleX }} className="absolute inset-x-0 -bottom-[3px] h-[6px] origin-left bg-coral" />{/*This is a progress bar that grows as the visitor scrolls down the page. It uses Framer Motion's motion.div to animate its horizontal scale based on the scroll position. The scaleX value is derived from the smoothed scroll progress, and the origin-left ensures that it expands from left to right. The styling positions it at the bottom of the header, with a height of 6 pixels and a coral background color.
This creates the thin progress indicator below the header.
The scaleX value grows as page scroll progress increases.
origin-left makes the transformation start from the left edge. Without that, the bar would scale from its centre.
Summary: Header.tsx combines a custom scroll-tracking hook, React state, browser events, responsive Tailwind classes and Framer Motion to build one responsive navigation system.*/}
    </motion.header>
  )
}