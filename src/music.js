// Plays a YouTube track (wave to earth – bad) from 3:08, started by the
// "open your gift" gesture. Uses the YouTube IFrame Player API so we can
// mute/unmute later. No autoplay before the user acts.

const VIDEO_ID = '6Q5xqNkCk7w'
const START = 189 // 3:09 in seconds

let player = null
let ready = false
let pendingPlay = false
let muted = false

function ensureHost() {
  let host = document.getElementById('yt-music-host')
  if (!host) {
    host = document.createElement('div')
    host.id = 'yt-music-host'
    // keep it present (some browsers won't play audio for display:none iframes) but out of sight
    host.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none'
    document.body.appendChild(host)
  }
  return host
}

function createPlayer() {
  if (player || !window.YT || !window.YT.Player) return
  player = new window.YT.Player(ensureHost(), {
    videoId: VIDEO_ID,
    playerVars: {
      autoplay: 0, start: START, controls: 0, disablekb: 1,
      modestbranding: 1, rel: 0, playsinline: 1, fs: 0,
    },
    events: {
      onReady: () => { ready = true; if (pendingPlay) doPlay() },
      onStateChange: (e) => {
        // loop: when the track ends, jump back to our start point and keep playing
        if (e.data === window.YT.PlayerState.ENDED) {
          try { player.seekTo(START, true); player.playVideo() } catch { /* ignore */ }
        }
      },
    },
  })
}

function loadApi() {
  if (window.YT && window.YT.Player) { createPlayer(); return }
  if (!document.getElementById('yt-iframe-api')) {
    const tag = document.createElement('script')
    tag.id = 'yt-iframe-api'
    tag.src = 'https://www.youtube.com/iframe_api'
    document.head.appendChild(tag)
  }
  const prev = window.onYouTubeIframeAPIReady
  window.onYouTubeIframeAPIReady = () => { if (prev) prev(); createPlayer() }
}

function doPlay() {
  if (!player) return
  try {
    player.seekTo(START, true)
    if (muted) player.mute()
    else { player.unMute(); player.setVolume(65) }
    player.playVideo()
  } catch { /* ignore */ }
}

// Preload the API + player on mount so playback is ready by click time.
export function initMusic() { loadApi() }

// Called from the "open your gift" gesture.
export function startMusic() {
  if (player && ready) doPlay()
  else { pendingPlay = true; loadApi() }
}

export function toggleMute() {
  muted = !muted
  if (player && ready) {
    if (muted) player.mute()
    else { player.unMute(); player.setVolume(65) }
  }
  return muted
}

export function isMuted() { return muted }
