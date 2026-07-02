import { useRef, useState, useEffect } from 'react'

// Types the letter out, paragraph by paragraph, when it scrolls into view.
export default function Typewriter({ paragraphs, reduced, speed = 30 }) {
  const [counts, setCounts] = useState(() => paragraphs.map(() => 0))
  const ref = useRef(null)
  const started = useRef(false)

  useEffect(() => {
    if (reduced) { setCounts(paragraphs.map((p) => p.length)); return }
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting && !started.current) { started.current = true; run() }
      }),
      { threshold: 0.3 }
    )
    io.observe(el)
    let id
    function run() {
      let pi = 0
      let ci = 0
      id = setInterval(() => {
        if (pi >= paragraphs.length) { clearInterval(id); return }
        ci++
        setCounts((prev) => { const n = [...prev]; n[pi] = ci; return n })
        if (ci >= paragraphs[pi].length) { pi++; ci = 0 }
      }, speed)
    }
    return () => { io.disconnect(); if (id) clearInterval(id) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="letter-body" ref={ref}>
      {paragraphs.map((p, i) => {
        const shown = counts[i]
        const typing = shown > 0 && shown < p.length
        return (
          <p key={i}>
            {p.slice(0, shown)}
            {typing ? <span className="caret" aria-hidden="true" /> : null}
          </p>
        )
      })}
    </div>
  )
}
