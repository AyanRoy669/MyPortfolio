import { Kinetic } from "@/components/Kinetic"

// Each box has its own hover colour. Edit names and colours freely (keep the full class strings).
const STACK = [
//   { kind: "Language", name: "Python", hover: "hover:bg-[#FFD60A] hover:text-black" },
  { kind: "Language", name: "Java", hover: "hover:bg-[#FF5C39] hover:text-black" },
//   { kind: "Language", name: "C++", hover: "hover:bg-[#2F4BFF] hover:text-white" },
//   { kind: "Language", name: "JavaScript", hover: "hover:bg-[#3DDC97] hover:text-black" },
//   { kind: "Language", name: "Dart", hover: "hover:bg-[#00D1FF] hover:text-black" },
//   { kind: "Framework", name: "Flask", hover: "hover:bg-[#B388FF] hover:text-black" },
//   { kind: "Framework", name: "FastAPI", hover: "hover:bg-[#FF8FD8] hover:text-black" },
  { kind: "Framework", name: "Spring Boot", hover: "hover:bg-[#9BE564] hover:text-black" },
  { kind: "Library", name: "React", hover: "hover:bg-[#5EEAD4] hover:text-black" },
  { kind: "Mobile", name: "Flutter", hover: "hover:bg-[#67E8F9] hover:text-black" },
  { kind: "Styling", name: "CSS", hover: "hover:bg-[#FDBA74] hover:text-black" },
  { kind: "Backend", name: "Node.js", hover: "hover:bg-[#D9F99D] hover:text-black" },
  { kind: "Data", name: "PostgreSQL", hover: "hover:bg-[#93C5FD] hover:text-black" },
//   { kind: "Data", name: "SQLite", hover: "hover:bg-[#FCA5A5] hover:text-black" },
//   { kind: "Backend", name: "Firebase", hover: "hover:bg-[#FFA600] hover:text-black" },
  { kind: "Backend", name: "Supabase", hover: "hover:bg-[#34D399] hover:text-black" },
  { kind: "Version", name: "Git & GitHub", hover: "hover:bg-[#C4B5FD] hover:text-black" },
  { kind: "CI/CD", name: "GitHub Actions", hover: "hover:bg-[#FDA4AF] hover:text-black" },
  { kind: "Ops", name: "Docker", hover: "hover:bg-[#7C3AED] hover:text-white" },
]

export function TechStack() {
  return (
    <section id="stack" className="border-b-[3px] border-line px-4 py-24 md:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="font-mono text-sm font-bold uppercase">
        </div>
        <h2 className="mt-2 font-display text-[clamp(48px,9vw,140px)] font-black uppercase leading-[0.9] tracking-tighter">
          <Kinetic text="Tech" />{" "}
          <span className="font-accent font-normal normal-case italic">
            <Kinetic text="stack" delay={0.25} maskClassName="pr-[0.25em] -mr-[0.25em]" className="text-[#12B84F] dark:text-[#22FF77]" />          </span>
        </h2>

        <ul className="mt-12 grid grid-cols-2 border-l-[3px] border-t-[3px] border-line md:grid-cols-4">
          {STACK.map((s) => (
            <li
              key={s.name}
              className={`group border-b-[3px] border-r-[3px] border-line px-4 py-6 text-ink transition-colors duration-200 ${s.hover}`}
            >
            <p className="font-mono text-[11px] font-bold uppercase text-[#12B84F] transition-colors group-hover:text-current dark:text-[#22FF77]">&gt;_ {s.kind}</p>              <p className="mt-2 font-display text-xl font-black uppercase leading-tight md:text-2xl">{s.name}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}