import { useMemo } from 'react'

const HEART = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 21s-7.5-4.7-10-9.3C.3 8.4 2 5 5.4 5c2 0 3.4 1.2 4.6 2.8C11.2 6.2 12.6 5 14.6 5 18 5 19.7 8.4 18 11.7 17.5 16.3 12 21 12 21z" />
  </svg>
)
const PETAL = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2c4 3 7 7 7 11a7 7 0 0 1-14 0c0-4 3-8 7-11Z" />
  </svg>
)

// Ambient petals + hearts drifting down behind the whole page.
export default function Sky({ reduced }) {
  const items = useMemo(
    () => Array.from({ length: 18 }, (_, i) => {
      const heart = i % 3 === 0
      return {
        heart,
        left: Math.random() * 100,
        size: (heart ? 13 : 15) + Math.random() * 11,
        dur: 12 + Math.random() * 14,
        delay: -Math.random() * 24,
        op: 0.28 + Math.random() * 0.34,
        drift: Math.random() * 90 - 45,
        color: heart ? 'var(--rose)' : 'var(--blush)',
      }
    }),
    []
  )
  if (reduced) return null
  return (
    <div className="sky" aria-hidden="true">
      {items.map((it, i) => (
        <span
          key={i}
          className="sky-item"
          style={{
            left: `${it.left}%`,
            width: it.size,
            height: it.size,
            color: it.color,
            opacity: it.op,
            animationDuration: `${it.dur}s`,
            animationDelay: `${it.delay}s`,
            '--drift': `${it.drift}px`,
          }}
        >
          {it.heart ? HEART : PETAL}
        </span>
      ))}
    </div>
  )
}
