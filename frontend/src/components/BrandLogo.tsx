interface BrandLogoProps {
  size?: 'sm' | 'md'
  showTagline?: boolean
}

export const BrandLogo = ({ size = 'md', showTagline = false }: BrandLogoProps) => {
  const iconClass = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7'
  const textClass = size === 'sm' ? 'text-sm' : 'text-[15px]'

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        className={`${iconClass} shrink-0`}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="7" fill="#2563EB" />
        <rect x="7" y="9" width="18" height="16" rx="3" stroke="#FFFFFF" strokeWidth="2" />
        <path
          d="M11.5 6.5V11M20.5 6.5V11M7 14H25"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="13" cy="19.5" r="1.5" fill="#FFFFFF" />
        <rect x="17" y="18" width="4" height="3" rx="0.75" fill="#BFDBFE" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`${textClass} font-semibold tracking-tight text-zinc-900`}>
          BookTime
        </span>
        {showTagline && (
          <span className="text-[11px] text-zinc-500 mt-0.5 font-normal">
            Meetings, made simple.
          </span>
        )}
      </span>
    </span>
  )
}
