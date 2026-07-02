// Hand-drawn SVG art: the kawaii pig and the stylised rose glyph.

export function Pig({ className = '', faceClass = '' }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
      <g className={faceClass}>
        <path d="M31 42 Q17 12 46 30 Q45 42 31 42Z" fill="#F291B6" />
        <path d="M89 42 Q103 12 74 30 Q75 42 89 42Z" fill="#F291B6" />
        <path d="M35 38 Q27 22 44 32 Z" fill="#E86A98" />
        <path d="M85 38 Q93 22 76 32 Z" fill="#E86A98" />
        <ellipse cx="60" cy="69" rx="41" ry="36" fill="#F7A8C4" />
        <ellipse cx="36" cy="78" rx="10" ry="6.5" fill="#F06CA0" opacity=".5" />
        <ellipse cx="84" cy="78" rx="10" ry="6.5" fill="#F06CA0" opacity=".5" />
        <ellipse cx="60" cy="82" rx="17" ry="11.5" fill="#F191B4" />
        <ellipse cx="53" cy="82" rx="2.6" ry="3.4" fill="#C85C86" />
        <ellipse cx="67" cy="82" rx="2.6" ry="3.4" fill="#C85C86" />
        <ellipse cx="47" cy="63" rx="4.6" ry="6.2" fill="#5A2740" />
        <ellipse cx="73" cy="63" rx="4.6" ry="6.2" fill="#5A2740" />
        <circle cx="45.4" cy="60.7" r="1.7" fill="#fff" />
        <circle cx="71.4" cy="60.7" r="1.7" fill="#fff" />
        <path d="M50 95 Q60 101 70 95" fill="none" stroke="#C85C86" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

export function RoseGlyph({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="currentColor"
        opacity=".22"
        d="M24 6c5 0 9 3.6 9 8.4 0 1.9-.7 3.5-1.8 4.8 3 .3 5.8 2.7 5.8 6.2 0 3.9-3.4 6.6-7.4 6.6-.6 0-1.2-.1-1.7-.2 1 1.2 1.6 2.7 1.6 4.4 0 3.9-3.4 6.8-7.5 6.8s-7.5-2.9-7.5-6.8c0-1.7.6-3.2 1.6-4.4-.5.1-1.1.2-1.7.2-4 0-7.4-2.7-7.4-6.6 0-3.5 2.8-5.9 5.8-6.2C13.7 17.9 13 16.3 13 14.4 13 9.6 19 6 24 6Z"
      />
      <path
        fill="currentColor"
        d="M24 12c3.3 0 6 2.3 6 5.3 0 1.4-.6 2.6-1.5 3.5 2.2 0 4.3 1.7 4.3 4.2 0 2.6-2.2 4.4-4.9 4.4-.9 0-1.7-.2-2.4-.6.8.9 1.3 2 1.3 3.3 0 2.6-2.2 4.6-4.9 4.6s-4.9-2-4.9-4.6c0-1.3.5-2.4 1.3-3.3-.7.4-1.5.6-2.4.6-2.7 0-4.9-1.8-4.9-4.4 0-2.5 2.1-4.2 4.3-4.2-.9-.9-1.5-2.1-1.5-3.5C18 14.3 20.7 12 24 12Z"
      />
      <circle cx="24" cy="24" r="3.4" fill="#fff" opacity=".55" />
    </svg>
  )
}

export function usePrefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
