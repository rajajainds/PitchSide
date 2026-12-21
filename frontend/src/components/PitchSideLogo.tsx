export function PitchSideMark({
  size = 28,
  className = '',
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`.trim()}
    >
      <rect width="32" height="32" rx="8" fill="#0F4C81" />
      <rect x="10.5" y="6.5" width="11" height="19" rx="2.5" stroke="#22D3EE" strokeWidth="1.6" />
      <line x1="13" y1="12" x2="13" y2="21.5" stroke="#FFFFFF" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="16" y1="10.5" x2="16" y2="21.5" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
      <line x1="19" y1="12" x2="19" y2="21.5" stroke="#FFFFFF" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="12.5" y1="10" x2="19.5" y2="10" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function PitchSideLogo({
  size = 26,
  textClassName = 'text-[15px] sm:text-base',
}: {
  size?: number
  textClassName?: string
}) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 sm:gap-2">
      <PitchSideMark size={size} className="sm:h-7 sm:w-7" />
      <span className={`truncate font-extrabold tracking-tight text-kb-text ${textClassName}`}>
        Pitch<span className="text-kb-primary">Side</span>
      </span>
    </span>
  )
}
