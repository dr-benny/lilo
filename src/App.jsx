import { useEffect, useState } from 'react'
import CONFIG from './config.js'
import { Pig, RoseGlyph, usePrefersReducedMotion } from './art.jsx'
import Reveal from './Reveal.jsx'
import Wish from './Wish.jsx'
import Rose3D from './Rose.jsx'
import Sky from './Sky.jsx'
import Typewriter from './Typewriter.jsx'
import { initMusic, startMusic, toggleMute } from './music.js'

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')))
  } catch {
    return false
  }
}

function Divider() {
  return (
    <span className="divider" aria-hidden="true">
      <i />
      <RoseGlyph className="rose-glyph" />
      <i />
    </span>
  )
}

export default function App() {
  const reduced = usePrefersReducedMotion()
  const [webgl] = useState(hasWebGL)
  // ?open in the URL skips the gift intro (handy for sharing straight to the reveal).
  // Reduced-motion users also skip straight to the rose — no lid-flying animation.
  const [opened, setOpened] = useState(() =>
    new URLSearchParams(window.location.search).has('open') ||
    (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  )
  const [muted, setMuted] = useState(false)
  const [isFs, setIsFs] = useState(false)

  function openGift() {
    if (opened) return
    setOpened(true)
    startMusic()
  }

  function toggleFullscreen() {
    const el = document.documentElement
    const doc = document
    const active = doc.fullscreenElement || doc.webkitFullscreenElement
    if (!active) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen || el.webkitRequestFullScreen
      if (req) req.call(el)
    } else {
      const exit = doc.exitFullscreen || doc.webkitExitFullscreen
      if (exit) exit.call(doc)
    }
  }

  // preload the YouTube player so the track is ready the moment the gift opens
  useEffect(() => { initMusic() }, [])

  // keep the fullscreen button icon in sync with the actual state
  useEffect(() => {
    const onChange = () => setIsFs(!!(document.fullscreenElement || document.webkitFullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    document.addEventListener('webkitfullscreenchange', onChange)
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
      document.removeEventListener('webkitfullscreenchange', onChange)
    }
  }, [])

  useEffect(() => {
    const mark = () => document.body.classList.add('loaded')
    if (document.readyState === 'complete') mark()
    else window.addEventListener('load', mark)
    const to = setTimeout(mark, 2600)
    return () => { window.removeEventListener('load', mark); clearTimeout(to) }
  }, [])

  useEffect(() => { if (!webgl) document.documentElement.classList.add('no3d') }, [webgl])

  const tiltProps = reduced
    ? {}
    : {
        onPointerMove: (e) => {
          if (e.pointerType === 'touch') return
          const el = e.currentTarget
          const r = el.getBoundingClientRect()
          const px = (e.clientX - r.left) / r.width - 0.5
          const py = (e.clientY - r.top) / r.height - 0.5
          el.style.transform = `perspective(700px) rotateY(${px * 8}deg) rotateX(${-py * 8}deg) translateY(-8px)`
        },
        onPointerLeave: (e) => { e.currentTarget.style.transform = '' },
      }

  const { name, heroEyebrow, heroSub, letter, gallery, wish } = CONFIG

  return (
    <>
      {opened && <Sky reduced={reduced} />}

      {/* ===================== HERO ===================== */}
      <header className={`hero${opened ? '' : ' hero-gift'}`}>
        {opened && <p className="hero-eyebrow">{heroEyebrow}</p>}

        <div id="roseStage">
          <div id="roseFallback"><RoseGlyph className="rose-glyph" /></div>
          {webgl && <Rose3D reduced={reduced} opened={opened} />}
          {!opened && (
            <button className="gift-open" onClick={openGift} aria-label="Open your gift">
              <span className="gift-emoji" aria-hidden="true">🎁</span>
              <span>Open your gift</span>
            </button>
          )}
        </div>
        {opened && !reduced && (
          <p className="rose-hint" aria-hidden="true">drag to spin · tap the rose 💗</p>
        )}

        {opened && <h1 className="hero-name script">{name}</h1>}
        {opened && <p className="hero-sub">{heroSub}</p>}

        {opened && (
          <div className="scroll-cue" aria-hidden="true">
            <Pig className="pig-mini" />
            <small>scroll</small>
          </div>
        )}
      </header>

      {opened && <main>
        {/* ===================== LETTER ===================== */}
        <section className="section letter" aria-labelledby="letterHeading">
          <div className="wrap narrow">
            <Reveal>
              <div className="card">
                <span className="seal" aria-hidden="true"><RoseGlyph /></span>
                <div className="head">
                  <span className="eyebrow">{letter.eyebrow}</span>
                  <h2 id="letterHeading">{letter.heading}</h2>
                </div>
                <Typewriter paragraphs={letter.body} reduced={reduced} />
                <span className="pig-peek" aria-hidden="true"><Pig faceClass="pig-face" /></span>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===================== GALLERY ===================== */}
        <section className="section gallery" aria-labelledby="galleryHeading">
          <div className="wrap">
            <Reveal className="head">
              <span className="eyebrow">{gallery.eyebrow}</span>
              <h2 id="galleryHeading">{gallery.heading}</h2>
              <Divider />
            </Reveal>
            <Reveal className="gallery-grid">
              {gallery.photos.map((photo, i) => (
                <figure className="polaroid" tabIndex={0} key={i} {...tiltProps}>
                  <div className="frame">
                    {photo.src ? (
                      <img src={photo.src} alt={photo.caption || ''} loading="lazy" />
                    ) : (
                      <div className="ph"><span className="plus">+</span><small>Add photo</small></div>
                    )}
                  </div>
                </figure>
              ))}
            </Reveal>
          </div>
        </section>

        {/* ===================== WISH ===================== */}
        <Wish wish={wish} reduced={reduced} />
      </main>}

      {/* ===================== FOOTER ===================== */}
      {opened && (
        <footer className="footer">
          <p className="closing-script">{wish.footClosing}</p>
          <p className="sign">{wish.signature}</p>
          <div className="footer-pig" aria-hidden="true">
            <span className="balloon b1" />
            <span className="balloon b2" />
            <Pig faceClass="pig-face" />
          </div>
          <p className="credit">made with ♡</p>
        </footer>
      )}

      {/* fullscreen toggle (always available — for showing the page on iPad) */}
      <button
        className="fs-btn"
        onClick={toggleFullscreen}
        aria-label={isFs ? 'Exit fullscreen' : 'Enter fullscreen'}
      >
        {isFs ? (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 3v4a2 2 0 0 1-2 2H3M21 9h-4a2 2 0 0 1-2-2V3M15 21v-4a2 2 0 0 1 2-2h4M3 15h4a2 2 0 0 1 2 2v4" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 8V5a2 2 0 0 1 2-2h3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M21 16v3a2 2 0 0 1-2 2h-3" />
          </svg>
        )}
      </button>

      {/* music toggle (appears once the gift is opened) */}
      {opened && !reduced && (
        <button
          className="mute-btn"
          onClick={() => setMuted(toggleMute())}
          aria-label={muted ? 'Unmute music' : 'Mute music'}
        >
          {muted ? '🔇' : '🎵'}
        </button>
      )}
    </>
  )
}
