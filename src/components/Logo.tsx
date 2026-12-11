import { art } from '../assets/art'

/** The app icon (notebook + tilde speech bubble), as a small rounded tile. */
export function LogoMark({ className = 'size-10' }: { className?: string }) {
  return <img src={art.icon} alt="" className={`rounded-[22%] shadow-card ${className}`} draggable={false} />
}

export function Wordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <div className="leading-tight">
        <div className="font-serif text-lg font-semibold tracking-tight">Español</div>
        <div className="text-xs font-medium uppercase tracking-[0.14em] text-ink-soft">for Dummies</div>
      </div>
    </div>
  )
}
