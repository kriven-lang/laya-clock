// Audio already queued stays put. Change the slope at the first unscheduled
// instant, retaining fractional beats and the old timing for the visual cursor.
export function beatClock(start, bpm) {
  const segments = [{at:start, beat:0, seconds:60/bpm}]
  function position(time) {
    const s = segments.findLast(s => s.at <= time) || segments[0]
    return s.beat + (time - s.at) / s.seconds
  }
  function timeFor(beat) {
    const s = segments.findLast(s => s.beat <= beat) || segments[0]
    return s.at + (beat - s.beat) * s.seconds
  }
  function change(now, scheduledUntil, bpm) {
    const at = Math.max(start, scheduledUntil, now)
    const beat = position(at)
    while (segments.length > 1 && segments[1].at <= now) segments.shift()
    if (segments.at(-1).at === at) segments.pop()
    segments.push({at,beat,seconds:60/bpm})
  }
  return {position,timeFor,change}
}

export function holdToRepeat(button, step) {
  let timer, pointer, key
  function stop() {
    clearTimeout(timer)
    timer = pointer = key = undefined
  }
  function repeat() {
    if (button.disabled) return stop()
    step()
    if (!button.disabled) timer = setTimeout(repeat, 85)
    else stop()
  }
  function start() {
    step()
    if (!button.disabled) timer = setTimeout(repeat, 400)
    else stop()
  }
  button.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || timer != null || button.disabled) return
    pointer = e.pointerId
    button.setPointerCapture(pointer)
    start()
  }
  button.onpointermove = e => {
    if (e.pointerId !== pointer) return
    const r = button.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) stop()
  }
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = e => {
    if (e.pointerId === pointer) stop()
  }
  button.oncontextmenu = e => e.preventDefault()
  button.onkeydown = e => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    if (!e.repeat && timer == null) { key = e.key; start() }
  }
  button.onkeyup = e => { if (key === e.key) stop() }
  // Pointer and keyboard presses are handled above. Keep assistive clicks.
  button.onclick = e => { if (e.detail === 0 && !button.disabled) step() }
  button.onblur = stop
  window.addEventListener('blur', stop)
  window.addEventListener('pagehide', stop)
  document.addEventListener('visibilitychange', stop)
}
