import * as React from "react";

/**
 * A numbered laboratory tray in brushed steel, seen from above, with its number engraved
 * in the rim: the physical object that Dentrack's digital trays mirror.
 * Pure SVG (no images), so it is sharp at any size and in both themes.
 */
export function EngravedTray({ number = "024", className, title }: { number?: string; className?: string; title?: string }) {
  const id = React.useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 560 420" overflow="visible" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eef2f5" />
          <stop offset="0.45" stopColor="#cfd7de" />
          <stop offset="0.7" stopColor="#e4e9ee" />
          <stop offset="1" stopColor="#aeb8c2" />
        </linearGradient>
        <linearGradient id={`${id}-well`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9c3cc" />
          <stop offset="0.25" stopColor="#d7dee4" />
          <stop offset="1" stopColor="#e9eef2" />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {/* brushed grain: horizontal noise */}
        <filter id={`${id}-brush`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.012" numOctaves="2" seed="7" result="n" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.16" />
          </feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id={`${id}-drop`} x="-25%" y="-25%" width="150%" height="170%">
          <feDropShadow dx="0" dy="22" stdDeviation="20" floodColor="#020a14" floodOpacity="0.5" />
        </filter>
        <clipPath id={`${id}-clip`}>
          <rect x="20" y="20" width="520" height="320" rx="40" />
        </clipPath>
      </defs>

      {/* body */}
      <g filter={`url(#${id}-drop)`}>
        <rect x="20" y="20" width="520" height="320" rx="40" fill={`url(#${id}-steel)`} />
      </g>
      <g clipPath={`url(#${id}-clip)`}>
        <rect x="20" y="20" width="520" height="320" fill="#fff" filter={`url(#${id}-brush)`} />
        <rect x="-80" y="20" width="300" height="320" fill={`url(#${id}-sheen)`} transform="skewX(-18)" opacity="0.7" />
      </g>
      {/* rim edge */}
      <rect x="21" y="21" width="518" height="318" rx="39" fill="none" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="2" />
      <rect x="20" y="20" width="520" height="320" rx="40" fill="none" stroke="#7f8b97" strokeOpacity="0.55" />

      {/* engraved number: a dark cut with a light lower edge */}
      <g fontFamily="var(--font-display), ui-sans-serif, system-ui" fontWeight="700" fontSize="58" letterSpacing="2">
        <text x="57" y="95" fill="#ffffff" fillOpacity="0.85">#{number}</text>
        <text x="56" y="93" fill="#5b6672">#{number}</text>
      </g>

      {/* two wells: upper and lower arch */}
      {[{ x: 56, mark: "UPPER" }, { x: 290, mark: "LOWER" }].map((w, i) => (
        <g key={w.mark}>
          <rect x={w.x} y="120" width="214" height="190" rx="26" fill={`url(#${id}-well)`} stroke="#8d99a5" strokeOpacity="0.5" />
          <rect x={w.x + 1} y="121" width="212" height="188" rx="25" fill="none" stroke="#000" strokeOpacity="0.08" strokeWidth="4" />
          <path
            d={i === 0
              ? `M${w.x + 52} 268 C ${w.x + 52} 170, ${w.x + 162} 170, ${w.x + 162} 268`
              : `M${w.x + 52} 160 C ${w.x + 52} 262, ${w.x + 162} 262, ${w.x + 162} 160`}
            fill="none" stroke="#9fd9d5" strokeWidth="20" strokeLinecap="round" opacity="0.9"
          />
          <path
            d={i === 0
              ? `M${w.x + 52} 268 C ${w.x + 52} 170, ${w.x + 162} 170, ${w.x + 162} 268`
              : `M${w.x + 52} 160 C ${w.x + 52} 262, ${w.x + 162} 262, ${w.x + 162} 160`}
            fill="none" stroke="#2fb3aa" strokeWidth="2.5" strokeDasharray="6 7" strokeLinecap="round" opacity="0.8"
          />
          <text x={w.x + 107} y="298" textAnchor="middle" fontSize="11" fontWeight="600" letterSpacing="3" fill="#6b7784" fontFamily="var(--font-sans), ui-sans-serif">{w.mark}</text>
        </g>
      ))}
    </svg>
  );
}
