import { Component, type ReactNode } from "react"

type Props = { fallback: ReactNode; children: ReactNode }

// If anything inside throws (for example WebGL is unavailable), show the fallback instead of a blank page
export class SafeBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}