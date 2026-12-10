import { FaGithub, FaLinkedinIn, FaInstagram, FaEnvelope } from "react-icons/fa"
import { SiLeetcode } from "react-icons/si"
import { NAV } from "@/data/nav"
import { EMAIL, GITHUB_URL, INSTAGRAM_URL, LEETCODE_URL, LINKEDIN_URL } from "@/data/profile"
import { SITEMAP } from "@/data/nav"

const SOCIALS = [
  { label: "GitHub", href: GITHUB_URL, Icon: FaGithub },
  { label: "LinkedIn", href: LINKEDIN_URL, Icon: FaLinkedinIn },
  { label: "LeetCode", href: LEETCODE_URL, Icon: SiLeetcode },
  { label: "Instagram", href: INSTAGRAM_URL, Icon: FaInstagram },
  { label: "Email", href: `mailto:${EMAIL}`, Icon: FaEnvelope },
]

export function Footer() {
  return (
    <footer className="bg-[#111111] px-4 pb-8 pt-16 text-[#F3EEE3] md:px-8">
      <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="font-display text-6xl font-black uppercase tracking-tighter md:text-6xl">
            Ayan Roy<span className="text-sun">.</span>
          </p>
          <p className="mt-6 max-w-lg font-mono text-base leading-relaxed md:text-lg text-[#F3EEE3]/70">
            Embedded systems, backends and cloud pipelines, built from scratch and tested one module at a time.
          </p>
        </div>

        <nav className="md:col-span-4" aria-label="Sitemap">
          <p className="border-b border-[#F3EEE3]/20 pb-3 font-mono text-base font-bold uppercase text-sun md:text-lg">Sitemap</p>
          <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 font-mono text-base md:text-lg">
            {SITEMAP.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} className="transition-colors hover:text-sun">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <p className="border-b border-[#F3EEE3]/20 pb-3 font-mono text-base font-bold uppercase text-sun md:text-lg">Socials</p>
          <div className="mt-5 flex flex-wrap gap-5">
            {SOCIALS.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="transition-colors hover:text-sun"
              >
                <Icon className="size-8" />
              </a>
            ))}
          </div>
          <a href={`mailto:${EMAIL}`} className="mt-5 block break-all font-mono text-sm text-[#F3EEE3]/70 hover:text-sun">
            {EMAIL}
          </a>
        </div>
      </div>

      <div className="mx-auto mt-14 flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-[#F3EEE3]/20 pt-6 font-mono text-sm uppercase text-[#F3EEE3]/60">
        <span>© {new Date().getFullYear()} Ayan Roy // Built from scratch</span>
        <a
          href="#home"
          className="border-2 border-[#F3EEE3]/60 px-3 py-1 font-bold text-[#F3EEE3] transition-colors hover:bg-sun hover:text-black"
        >
          Back to top ↑
        </a>
      </div>
    </footer>
  )
}