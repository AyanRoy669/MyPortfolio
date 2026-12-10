// This file is the page's component organiser. Each import brings a component into this file.
// The App function then assembles them into the page's layout. This is the component that is rendered by main.tsx.
// The App component is the root of your React application. It is responsible for rendering the entire portfolio website.
//The @ is an alias configured in your Vite and TypeScript configuration files. It means "start looking inside src."
import { Header } from "@/components/Header"
import { Hero } from "@/components/Hero"
import { Ticker } from "@/components/Ticker"
import { About } from "@/components/About"
import { TechStack } from "@/components/TechStack"
import { Work } from "@/components/Work"
import { Interlude } from "@/components/Interlude"
import { Skills } from "@/components/Skills"
import { Journey } from "@/components/Journey"
import { Stats } from "@/components/Stats"
import { Contact } from "@/components/Contacts"
import { Footer } from "@/components/Footer"
import { PageTrail } from "@/components/PageTrail"
import { Preloader } from "@/components/Preloader"
import { BunnyCursor } from "@/components/bunny/BunnyCursor"

export default function App() { //This creates a React function component named App and exports it as the default export of this file.
  return (
    <> {/*fragment syntax. It allows you to return multiple elements from a component without adding an extra node to the DOM.
    A React component generally needs to return one enclosing JSX structure.
A fragment groups multiple elements without creating an extra HTML element.
For example, using a fragment avoids adding an unnecessary <div> around everything.*/}
      <Preloader />
      <PageTrail />
      <BunnyCursor />
      <Header />
      {/* - Preloader displays the opening loading animation.
- PageTrail provides the mouse-following pixel effect.
- Header provides the navigation.
They are outside the <main> element because they act as global page-level interface elements rather than being ordinary content sections. */}
      
      <main>{/*The <main> element identifies the primary content of the page. Inside it, you place the actual portfolio sections. 
      
The order in this file is also the order in which these sections appear vertically on the page:
1. Hero
2. Work
3. Interlude
4. Skills
5. Journey
6. About
7. Contact
This is important: the order in App.tsx controls the page order.
For example, moving <About /> above <Hero /> would move the About section above the Hero, unless some unusual CSS positioning changed the visual order.*/}
        
        <Hero />
        <Ticker text="/// Open for internships /// Embedded /// Backend /// Cloud ///" className="bg-ink text-paper" />
        <About />
        <TechStack />
        <Work />
        <Interlude />
        <Skills />
        <Journey />
        <Stats />
        <Contact />
      </main>
      <Footer />
    </>
  )
}

// The big idea: App.tsx does not need to know how the carousel works, how the portrait is positioned, or how the 3D bookshelf is rendered. It only needs to know which components should appear and in what order.
// That's one of the biggest benefits of React component architecture.