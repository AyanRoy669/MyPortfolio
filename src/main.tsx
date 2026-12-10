import { StrictMode } from 'react'
// StrictMode is a development helper provided by React.
// It helps identify certain problems, such as unsafe patterns and effects that are not cleaned up correctly.
// It does not add a visible element to your website.
// One thing to know: in development, Strict Mode can intentionally run some component and effect logic more than once to expose bugs. This is why proper cleanup matters for timers, event listeners and animations. It does not mean your production website normally runs every effect twice.
import { createRoot } from 'react-dom/client' //createRoot creates the connection between React and a real HTML element.
// Think of it as telling React:
// "Here is the place in the HTML document where you are responsible for rendering the interface."
import './index.css' //This imports your main stylesheet.
//Because it is imported at the application entry point, its global styles are available throughout the app.
import App from './App.tsx'//This brings in the component that assembles your portfolio.

createRoot(document.getElementById('root')!).render(//searches the HTML document for the element whose ID is root; createRoot(...) creates a React root attached to that element. .render(...) tells React what interface to display inside it
  //The exclamation mark ! is a TypeScript non-null assertion. It tells TypeScript:
// "I know this element exists, so treat it as non-null."
// It does not create the element or check that it exists at runtime. That element is provided by index.html.
  <StrictMode>
    <App /> {/*JSX syntax for rendering your App React component. That one component eventually brings in the entire portfolio. */}
  </StrictMode>,
)