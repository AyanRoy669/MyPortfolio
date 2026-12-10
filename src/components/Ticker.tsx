export function Ticker({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div aria-hidden="true" className={`overflow-hidden border-y-[3px] border-line py-2 ${className}`}>
      <div className="flex w-max animate-marquee whitespace-nowrap font-mono text-sm font-bold uppercase">
        {[0, 1].map((k) => (
          <span key={k} className="px-2">
            {`${text} `.repeat(6)}
          </span>
        ))}
      </div>
    </div>
  )
}