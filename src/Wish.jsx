import { useRef, useState } from 'react'
import Reveal from './Reveal.jsx'

const BURST_COLORS = ['#EE6C99', '#FBB6CE', '#FFD9E4', '#D34C7C', '#F7A8C4', '#EAC97E']

export default function Wish({ wish, reduced }) {
  const [blown, setBlown] = useState(false)
  const cakeRef = useRef(null)
  const burstRef = useRef(null)

  function burst(cx, cy) {
    if (reduced) return
    const layer = burstRef.current
    if (!layer) return
    for (let i = 0; i < 52; i++) {
      const s = document.createElement('span')
      s.className = 'confetti-petal'
      s.style.background = BURST_COLORS[i % BURST_COLORS.length]
      const sz = 8 + Math.random() * 10
      s.style.width = s.style.height = sz + 'px'
      layer.appendChild(s)
      const ang = Math.random() * Math.PI * 2
      const dist = 90 + Math.random() * 300
      const dur = 1500 + Math.random() * 1500
      const dx = Math.cos(ang) * dist
      const dy = Math.sin(ang) * dist - 140 - Math.random() * 160
      s.animate(
        [
          { transform: `translate(${cx}px,${cy}px) rotate(0deg) scale(.3)`, opacity: 1 },
          { transform: `translate(${cx + dx}px,${cy + dy}px) rotate(${Math.random() * 720 - 360}deg) scale(1)`, opacity: 1, offset: 0.7 },
          { transform: `translate(${cx + dx}px,${cy + dy + 260}px) rotate(${Math.random() * 720}deg) scale(.9)`, opacity: 0 },
        ],
        { duration: dur, easing: 'cubic-bezier(.2,.6,.2,1)', fill: 'forwards' }
      )
      setTimeout(() => s.remove(), dur + 60)
    }
  }

  function makeWish() {
    if (blown) return
    setBlown(true)
    const r = cakeRef.current?.getBoundingClientRect()
    if (r) burst(r.left + r.width / 2, r.top + 18)
  }

  return (
    <section className="section wish" aria-labelledby="wishHeading">
      <div className="wrap narrow">
        <Reveal className="head" as="div">
          <span className="eyebrow">{wish.eyebrow}</span>
          <h2 id="wishHeading">{wish.heading}</h2>
        </Reveal>

        <Reveal>
          <button className="cake-btn" onClick={makeWish} aria-label="Blow out the birthday candles">
            <div ref={cakeRef} className={`cake${blown ? ' out' : ''}`}>
              <div className="candles">
                {[0, 1, 2].map((i) => (
                  <span className="candle" key={i}>
                    <span className="wick" />
                    <span className="smoke" />
                    <span className="flame" />
                  </span>
                ))}
              </div>
              <div className="tier top" />
              <div className="tier bottom" />
              <div className="plate" />
            </div>
          </button>

          <p className="wish-hint" style={{ opacity: blown ? 0 : 1 }}>{wish.hint}</p>

          <div className={`wish-reveal${blown ? ' show' : ''}`} aria-live="polite">
            <p className="after">{wish.after}</p>
          </div>
        </Reveal>
      </div>

      <div ref={burstRef} className="burst-layer" aria-hidden="true" />
    </section>
  )
}
