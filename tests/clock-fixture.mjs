import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Run the production script and its actual input handlers with a deterministic
// audio clock. Keep browser layout and real Web Audio checks in the browser.
const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = new vm.Script(source.match(/<script>([\s\S]*?)<\/script>/)[1],
  { filename: 'dist/index.html' });

class Element {
  constructor() {
    this.attributes = {};
    this.children = [];
    this.listeners = {};
    this.value = '';
    this.textContent = '';
  }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  removeAttribute(key) { delete this.attributes[key]; }
  appendChild(child) { this.children.push(child); }
  replaceChildren() { this.children = []; }
  addEventListener(event, listener) { this.listeners[event] = listener; }
}

export function createClock({deferAudio = false, rejectAudio = false, prefixedAudio = false} = {}) {
  const controls = new Map();
  for (const match of source.matchAll(/<(\w+)\b([^>]*?\bid="([^"]+)"[^>]*)>/g)) {
    const [, tag, attrs, id] = match;
    const element = new Element();
    if (tag === 'input') {
      for (const attr of ['min', 'max', 'value']) {
        element[attr] = attrs.match(new RegExp(attr + '="([^"]*)"'))?.[1] ?? '';
      }
    } else if (tag === 'select') {
      const options = source.slice(match.index + match[0].length).split('</select>')[0];
      element.value = options.match(/<option value="([^"]+)"/)?.[1] ?? '0';
    }
    controls.set(id, element);
  }
  const get = id => controls.get(id);
  get('audioHint').textContent = 'Tap Play to enable audio.';
  const document = Object.assign(new Element(), {
    hidden: false,
    getElementById: get,
    createElementNS: (_, tag) => Object.assign(new Element(), {tag})
  });
  const window = new Element();
  const notes = [];
  const intervals = new Map(), frames = new Map();
  let now = 0, serial = 0, context, release;
  const gate = deferAudio ? new Promise(resolve => { release = resolve; }) : Promise.resolve();
  class AudioClock {
    constructor() { context = this; this.destination = {}; this.state = 'suspended'; }
    async resume() {
      if (rejectAudio) throw Error('Audio unavailable');
      await gate;
      this.state = 'running';
    }
    get currentTime() { return now; }
    createGain() {
      return { gain: {setValueAtTime() {}, exponentialRampToValueAtTime() {}},
        connect() { return this; }, disconnect() {} };
    }
    createOscillator() {
      const note = {ended: false, disconnected: false};
      return {
        frequency: {
          setValueAtTime(hz) { note.hz = hz; },
          exponentialRampToValueAtTime() {}
        },
        connect(node) { return node; },
        disconnect() { note.disconnected = true; },
        start(at) { note.at = at; notes.push(note); },
        stop(at = now) { note.end = at; },
        set onended(fn) { note.onended = fn; }
      };
    }
  }
  window[prefixedAudio ? 'webkitAudioContext' : 'AudioContext'] = AudioClock;
  script.runInNewContext({
    document, window,
    setInterval(fn, ms) {
      const id = ++serial;
      intervals.set(id, {fn, interval: ms / 1000, next: now + ms / 1000});
      return id;
    },
    clearInterval: id => intervals.delete(id),
    requestAnimationFrame(fn) { const id = ++serial; frames.set(id, fn); return id; },
    cancelAnimationFrame: id => frames.delete(id)
  });

  function update() {
    for (const t of intervals.values()) {
      if (t.next <= now + 1e-10) { t.next = now + t.interval; t.fn(); }
    }
    const callbacks = [...frames.values()];
    frames.clear();
    for (const f of callbacks) f();
    for (const note of notes) {
      if (!note.ended && note.end <= now) { note.ended = true; note.onended?.(); }
    }
  }

  return {
    get, notes, document, window, intervals, frames,
    get context() { return context; },
    set(id, value) {
      get(id).value = String(value);
      get(id).listeners[id === 'custom' ? 'input' : 'change']();
    },
    click(id) { return get(id).onclick(); },
    releaseAudio() { release(); },
    advanceTo(time) {
      while (now + .005 < time) { now += .005; update(); }
      now = time;
      update();
    },
    jumpTo(time) { now = time; update(); }
  };
}
