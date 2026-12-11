/** Placeholder brand mark (notebook + speech bubble with a tilde). Replaced when the real icon arrives. */
export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <rect x="96" y="150" width="240" height="280" rx="28" fill="#1F2A44" />
      <rect x="118" y="170" width="196" height="240" rx="14" fill="#F7F1E5" />
      <g stroke="#1F2A44" strokeOpacity=".22" strokeWidth="10" strokeLinecap="round">
        <path d="M146 232h140M146 276h140M146 320h100M146 364h120" />
      </g>
      <path d="M262 150h36v300l-18-18-18 18z" fill="#E9A23B" />
      <path d="M352 80a96 96 0 1 1-55 175l-49 21 17-46A96 96 0 0 1 352 80z" fill="#C8553D" />
      <path d="M306 186c14-22 32-22 46 0s32 22 46 0" fill="none" stroke="#F7F1E5" strokeWidth="20" strokeLinecap="round" />
    </svg>
  )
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
