import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import type { IconType } from "react-icons"
import { FaCodeBranch, FaFire, FaFolderOpen, FaGithub, FaStar, FaTrophy, FaUserFriends } from "react-icons/fa"
import { SiLeetcode } from "react-icons/si"
import { Kinetic } from "@/components/Kinetic"
import {
  GITHUB_URL, GITHUB_USER, LEETCODE_API, LEETCODE_FALLBACK, LEETCODE_URL, LEETCODE_USER,
} from "@/data/profile"
import { Tilt } from "@/components/Tilt"

type Cell = { date: string; count: number; level: number }
type GhProfile = { public_repos: number; followers: number; created_at: string }
type Leet = typeof LEETCODE_FALLBACK & { calendar: Record<string, number> }

const getJson = (url: string) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(String(r.status))
    return r.json()
  })

const LEVEL = ["bg-[#1b1b1b]", "bg-[#0e4429]", "bg-[#006d32]", "bg-[#26a641]", "bg-[#39ff6a]"]
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const leetConfigured = LEETCODE_USER !== "your-leetcode-username"
const GREEN = "#22FF77"
const ORANGE = "#FFA116"
// every accent colour inside a column comes from these two CSS variables
const theme = (hex: string) => ({ "--a": hex, "--a40": `${hex}66` }) as CSSProperties
const levelOf = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4)

/* ---------- data ---------- */

function useGithub(user: string) {
  const [profile, setProfile] = useState<GhProfile | null>(null)
  const [days, setDays] = useState<Cell[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let alive = true
    Promise.allSettled([
      getJson(`https://api.github.com/users/${user}`),
      getJson(`https://github-contributions-api.jogruber.de/v4/${user}?y=last`),
    ]).then(([p, c]) => {
      if (!alive) return
      if (p.status === "fulfilled") setProfile(p.value)
      if (c.status === "fulfilled") setDays(c.value.contributions ?? [])
      setLoaded(true)
    })
    return () => {
      alive = false
    }
  }, [user])

  return { profile, days, loaded }
}

function useLeet() {
  const [stats, setStats] = useState<Leet>({ ...LEETCODE_FALLBACK, calendar: {} })
  const [live, setLive] = useState(false)

  useEffect(() => {
    if (!leetConfigured) return
    let alive = true
    getJson(`${LEETCODE_API}/${LEETCODE_USER}`)
      .then((d) => {
        if (!alive || typeof d.totalSolved !== "number") return
        let calendar: Record<string, number> = {}
        try {
          const raw = typeof d.submissionCalendar === "string" ? JSON.parse(d.submissionCalendar) : d.submissionCalendar
          if (raw && typeof raw === "object") calendar = raw
        } catch {
          // no calendar available
        }
        setStats({
          solved: d.totalSolved,
          easy: d.easySolved ?? 0,
          medium: d.mediumSolved ?? 0,
          hard: d.hardSolved ?? 0,
          totalEasy: d.totalEasy ?? LEETCODE_FALLBACK.totalEasy,
          totalMedium: d.totalMedium ?? LEETCODE_FALLBACK.totalMedium,
          totalHard: d.totalHard ?? LEETCODE_FALLBACK.totalHard,
          ranking: d.ranking ?? 0,
          calendar,
        })
        setLive(true)
      })
      .catch(() => {
        // keep the saved numbers
      })
    return () => {
      alive = false
    }
  }, [])

  return { stats, live }
}

// the last 52 weeks of LeetCode submissions as heatmap cells
function leetCells(calendar: Record<string, number>): Cell[] {
  const now = new Date()
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return Array.from({ length: 364 }, (_, i) => {
    const t = today - (363 - i) * 86400000
    const count = Number(calendar[String(t / 1000)] ?? 0)
    return { date: new Date(t).toISOString().slice(0, 10), count, level: levelOf(count) }
  })
}

/* ---------- small pieces ---------- */

function ColumnTitle({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-3 border-b-[3px] border-line pb-3">
      <span className="grid size-10 place-items-center bg-[color:var(--a)] text-xl text-black">{icon}</span>
      <h3 className="font-display text-3xl font-black uppercase tracking-tight">{title}</h3>
    </div>
  )
}

function Card({ children }: { children: ReactNode }) {
  return (
    <Tilt className="mt-6" max={3}>
      <article className="border-[3px] border-line bg-[#0A0A0A] p-5 text-[#F3EEE3] shadow-lift transition-shadow duration-300 md:p-6">
        {children}
      </article>
    </Tilt>
  )
}

function Identity({ icon, name, sub, big, bigLabel }: { icon: ReactNode; name: string; sub: string; big: string; bigLabel: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#F3EEE3]/15 pb-5">
      <div className="flex items-center gap-3">
        <span className="text-3xl text-[#22FF77]">{icon}</span>
        <div>
          <p className="font-display text-xl font-black md:text-2xl">{name}</p>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#22FF77]">{sub}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-display text-2xl font-black text-[#22FF77] md:text-3xl">{big}</p>
        <p className="font-mono text-[10px] uppercase opacity-60">{bigLabel}</p>
      </div>
    </div>
  )
}

function Panel({ label, status, children }: { label: string; status?: string; children: ReactNode }) {
  return (
    <div className="mt-5 border-2 border-[color:var(--a40)] p-4">
      <div className="mb-3 flex justify-between font-mono text-[10px] font-bold uppercase text-[#22FF77]">
        <span>{label}</span>
        {status && <span>{status}</span>}
      </div>
      {children}
    </div>
  )
}

function Badge({ label, ok, Icon, big }: { label: string; ok: boolean; Icon: IconType; big?: boolean }) {
  return (
    <div className={`flex flex-col items-center gap-1 text-center ${ok ? "" : "opacity-30"}`}>
      <span
        className={`grid place-items-center rounded-full border-2 border-[color:var(--a)] text-[#22FF77] ${
          big ? "size-16 text-2xl" : "size-11 text-base"
        }`}
      >
        <Icon />
      </span>
      <span className="font-mono text-[10px] font-bold uppercase">{label}</span>
    </div>
  )
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border-2 border-[color:var(--a40)] p-4">
      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#22FF77]">{label}</p>
      <p className="mt-1 font-display text-3xl font-black">{value}</p>
    </div>
  )
}

function Terminal({ cmd, href, cta }: { cmd: string; href: string; cta: string }) {
  return (
    <div className="mt-5 flex items-center justify-between gap-3 border-2 border-[color:var(--a40)] bg-black px-3 py-2 font-mono text-xs">
      <span className="text-[color:var(--a)]">
        $ {cmd} <span className="animate-pulse">_</span>
      </span>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="border border-[color:var(--a)] px-2 py-1 font-bold uppercase text-[#22FF77] transition-colors hover:bg-[color:var(--a)] hover:text-black"
      >
        {cta} →
      </a>
    </div>
  )
}

function Heat({ cells }: { cells: Cell[] }) {
  const first = cells[0]
  if (!first) return null
  const pad = new Date(first.date).getUTCDay() // start the first column on the right weekday
  const padded: (Cell | null)[] = [...Array<null>(pad).fill(null), ...cells]
  const weeks: (Cell | null)[][] = []
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7))

  let lastMonth = -1
  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex w-max gap-[3px]">
        <div className="mr-1 grid grid-rows-[14px_repeat(7,11px)] gap-[3px] font-mono text-[9px] leading-[11px] opacity-60">
          <span />
          {["", "Mon", "", "Wed", "", "Fri", ""].map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        {weeks.map((week, wi) => {
          const firstDay = week.find(Boolean)
          const month = firstDay ? new Date(firstDay.date).getUTCMonth() : lastMonth
          const label = month !== lastMonth ? MONTHS[month] : ""
          lastMonth = month
          return (
            <div key={wi} className="grid grid-rows-[14px_repeat(7,11px)] gap-[3px]">
              <span className="whitespace-nowrap font-mono text-[9px] leading-[14px] opacity-60">{label}</span>
              {Array.from({ length: 7 }, (_, di) => {
                const c = week[di]
                return c ? (
                  <span key={di} title={`${c.count} on ${c.date}`} className={`size-[11px] ${LEVEL[c.level]}`} />
                ) : (
                  <span key={di} className="size-[11px]" />
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Ring({ value, max }: { value: number; max: number }) {
  const C = 2 * Math.PI * 46
  const frac = Math.min(1, value / Math.max(1, max))
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 110 110" className="size-28 -rotate-90" aria-hidden="true">
        <circle cx="55" cy="55" r="46" fill="none" stroke="#2a2a2a" strokeWidth="8" />
        <circle
          cx="55" cy="55" r="46" fill="none" stroke="#FFA116" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={`${frac * C} ${C}`}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-3xl font-black">{value}</span>
    </div>
  )
}

/* ---------- the section ---------- */

export function Stats() {
  const { profile, days, loaded } = useGithub(GITHUB_USER)
  const { stats, live } = useLeet()

  const repos = profile?.public_repos ?? 0
  const followers = profile?.followers ?? 0
  const total = days.reduce((n, d) => n + d.count, 0)
  const joined = profile
    ? new Date(profile.created_at).toLocaleDateString("en", { month: "short", year: "numeric" })
    : "—"

  // simple rules: edit the thresholds to taste
  const trophies = [
    { label: "First repo", ok: repos >= 1, Icon: FaFolderOpen },
    { label: "5+ repos", ok: repos >= 5, Icon: FaCodeBranch },
    { label: "10+ repos", ok: repos >= 10, Icon: FaFolderOpen },
    { label: "First follower", ok: followers >= 1, Icon: FaUserFriends },
    { label: "Active year", ok: total >= 100, Icon: FaFire },
  ]
  const ghRank = repos >= 10 ? "Open Sourcer" : repos >= 5 ? "Builder" : repos >= 1 ? "Rookie" : "Newcomer"

  const lcBadges = [
    { label: "First solve", ok: stats.solved >= 1, Icon: FaStar },
    { label: "50 solved", ok: stats.solved >= 50, Icon: FaFire },
    { label: "100 solved", ok: stats.solved >= 100, Icon: FaTrophy },
    { label: "Hard solver", ok: stats.hard >= 1, Icon: FaCodeBranch },
  ]
  const activeBadge = [...lcBadges].reverse().find((b) => b.ok) ?? { label: "Getting started", Icon: FaStar }

  const rows = [
    { label: "Easy", solved: stats.easy, total: stats.totalEasy, color: "#00B8A3" },
    { label: "Medium", solved: stats.medium, total: stats.totalMedium, color: "#FFC01E" },
    { label: "Hard", solved: stats.hard, total: stats.totalHard, color: "#EF4743" },
  ]
  const lcTotal = stats.totalEasy + stats.totalMedium + stats.totalHard

  return (
    <section id="stats" className="border-b-[3px] border-line px-4 py-24 md:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="font-mono text-sm font-bold uppercase">
        </div>
        <h2 className="mt-2 font-display text-[clamp(48px,9vw,140px)] font-black uppercase leading-[0.9] tracking-tighter">
          <Kinetic text="Coding" />{" "}
          <span className="font-accent font-normal normal-case italic">
            <Kinetic text="stats" delay={0.25} maskClassName="pr-[0.25em] -mr-[0.25em]" />
          </span>
        </h2>

        <div className="mt-14 grid items-start gap-12 lg:grid-cols-2">
          {/* GITHUB */}
          <div style={theme(GREEN)}>
            <ColumnTitle icon={<FaGithub />} title="GitHub" />
            <Card>
              <Identity
                icon={<FaGithub />}
                name={GITHUB_USER}
                sub="Embedded + backend"
                big={days.length ? String(total) : "—"}
                bigLabel="Contributions"
              />

              <Panel label="TROPHY_ROOM" status={loaded ? "LOADED" : "LOADING"}>
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <p className="mb-2 font-mono text-[10px] uppercase opacity-60">Highest rank</p>
                    <Badge label={ghRank} ok Icon={FaTrophy} big />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="mb-2 font-mono text-[10px] uppercase opacity-60">Achievements</p>
                    <div className="flex flex-wrap gap-4">
                      {trophies.map((t) => (
                        <Badge key={t.label} {...t} />
                      ))}
                    </div>
                  </div>
                </div>
              </Panel>

              <div className="mt-5 grid grid-cols-2 gap-4">
                <Tile label="Repositories" value={profile ? repos : "—"} />
                <Tile label="Followers" value={profile ? followers : "—"} />
                <Tile label="Contributions" value={days.length ? total : "—"} />
                <Tile label="Joined" value={joined} />
              </div>

              <Panel label="MATRIX_OUTPUT">
                {days.length ? <Heat cells={days} /> : <p className="text-sm opacity-60">Live data unavailable right now.</p>}
              </Panel>

              <Terminal cmd="gh --stats" href={GITHUB_URL} cta="VIEW_GH" />
            </Card>
          </div>

          {/* LEETCODE */}
          <div style={theme(ORANGE)}>
            <ColumnTitle icon={<SiLeetcode />} title="LeetCode" />
            <Card>
              <Identity
                icon={<SiLeetcode />}
                name={leetConfigured ? LEETCODE_USER : "not set"}
                sub="Problem solver"
                big={stats.ranking ? `#${stats.ranking.toLocaleString()}` : "—"}
                bigLabel="Ranking"
              />

              <Panel label="PERFORMANCE_BADGES" status={live ? "LOADED" : leetConfigured ? "SAVED" : "OFFLINE"}>
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <p className="mb-2 font-mono text-[10px] uppercase opacity-60">Active badge</p>
                    <Badge label={activeBadge.label} ok Icon={activeBadge.Icon} big />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="mb-2 font-mono text-[10px] uppercase opacity-60">History awards</p>
                    <div className="flex flex-wrap gap-4">
                      {lcBadges.map((b) => (
                        <Badge key={b.label} {...b} />
                      ))}
                    </div>
                  </div>
                </div>
              </Panel>

              <div className="mt-5 border-2 border-[#FFA116]/60 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="flex items-center gap-2 font-display text-xl font-black">
                    <SiLeetcode className="text-[#FFA116]" /> {leetConfigured ? LEETCODE_USER : "not set"}
                  </p>
                  <p className="font-display text-lg font-black">{stats.ranking ? `#${stats.ranking.toLocaleString()}` : "—"}</p>
                </div>

                <div className="mt-4 flex items-center gap-5">
                  <Ring value={stats.solved} max={lcTotal} />
                  <div className="flex-1 space-y-3">
                    {rows.map((r) => (
                      <div key={r.label}>
                        <div className="flex justify-between text-sm font-bold">
                          <span>{r.label}</span>
                          <span>
                            {r.solved} / {r.total}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 bg-[#2a2a2a]">
                          <div
                            className="h-full"
                            style={{ width: `${Math.min(100, (r.solved / Math.max(1, r.total)) * 100)}%`, background: r.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="mt-5 text-sm font-bold">Heatmap (Last 52 Weeks)</p>
                <div className="mt-2">
                  <Heat cells={leetCells(stats.calendar)} />
                </div>
              </div>

              {!leetConfigured && (
                <p className="mt-3 font-mono text-[11px] opacity-60">Set LEETCODE_USER in profile.ts to go live.</p>
              )}

              <Terminal cmd="leetcode --u" href={leetConfigured ? LEETCODE_URL : "https://leetcode.com"} cta="VIEW_LC" />
            </Card>
          </div>
        </div>
      </div>
    </section>
  )
}