import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createClock } from './clock-fixture.mjs';

const buttons = {play: 'start', step: 'step', reset: 'reset'};
const text = (clock, id) => clock.get(id).textContent;
const voiced = {samam: 950, beat: 650, sub: 420};

for (const beats of [6, 7, 8]) {
  for (const n of [3, 4, 5, 7, 9]) {
    for (const m of [1, 2, 4]) {
      test(`${beats} beats × ${n} nadai × ${m} speed: geometry, manual steps and audio at three tempos`, async () => {
        const clock = createClock();
        clock.set('tala', beats);
        clock.set('nadai', n);
        clock.set('speed', m);
        const unit = n * m, total = beats * unit;
        const spokes = clock.get('wheel').children.filter(node =>
          node.tag === 'line' && ['#a4773d', '#64748b'].includes(node.attributes.stroke));
        assert.equal(spokes.length, total);
        for (let p = 0; p <= total; p++) {
          const pos = p % total;
          assert.ok(text(clock, 'readout').startsWith(
            `Beat ${1 + Math.floor(pos / unit)}/${beats} · subdivision ${pos % unit + 1}/${unit} · full cycle ${pos + 1}/${total}`));
          assert.equal(text(clock, 'readout').includes('SAMAM'), pos === 0);
          if (p !== total) clock.click(buttons.step);
        }
        for (const bpm of [20, 65, 240]) {
          clock.set('bpm', bpm);
          const offset = clock.notes.length;
          const start = (clock.context?.currentTime ?? 0) + .03;
          await clock.click(buttons.play);
          const period = 60 / bpm / unit;
          clock.advanceTo(start + total * period + .0001);
          const notes = clock.notes.slice(offset, offset + total + 1);
          assert.equal(notes.length, total + 1);
          for (const [p, note] of notes.entries()) {
            const kind = p % total === 0 ? 'samam' : p % unit === 0 ? 'beat' : 'sub';
            assert.equal(note.hz, voiced[kind]);
            assert.ok(Math.abs(note.at - (start + p * period)) < 1e-8);
          }
          assert.match(text(clock, 'readout'), /SAMAM/);
          await clock.click(buttons.play);
        }
      });
    }
  }
}

test('seven-unit phrases continue through samam in manual and timed playback', async () => {
  const c = createClock();
  c.set('tala', 6); c.set('nadai', 3); c.set('motif', 6);
  for (let i = 0; i < 18; i++) c.click('step');
  assert.match(text(c, 'readout'), /SAMAM/);
  assert.match(text(c, 'phraseReadout'), /Ta · unit 5\/7 · continuation/);
  c.click('reset'); c.set('phraseAudio', 'on'); c.set('bpm', 240);
  await c.click('start');
  const p = 60 / 240 / 3;
  c.advanceTo(.03 + 18 * p + .0001);
  assert.match(text(c, 'phraseReadout'), /Ta · unit 5\/7 · continuation/);
  c.advanceTo(.03 + 21 * p + .0001);
  assert.match(text(c, 'phraseReadout'), /unit 1\/7 · phrase start/);
  assert.deepEqual(c.notes.filter(note => Math.abs(note.at - (.03 + 21 * p)) < 1e-8).map(n => n.hz), [650,650]);
});

test('reference and phrase offsets move independently and karvai stays silent on the phrase layer', async () => {
  const c = createClock();
  c.set('offset', 5); c.set('custom', '. Ta Ki'); c.set('phraseOffset', 1);
  assert.match(text(c, 'readout'), /SAMAM · offset 5 \(56.25°\)/);
  assert.match(text(c, 'phraseReadout'), /Ki · unit 3\/3/);
  const amber = c.get('wheel').children.find(node => node.attributes.class === 'nadai-active');
  assert.ok(Math.abs(+amber.attributes.x1 - (210 + Math.sin(2 * Math.PI * 5 / 32) * 108)) < 1e-6);
  c.click('step');
  assert.match(text(c, 'phraseReadout'), /silence · unit 1\/3/);
  assert.match(text(c, 'sol'), /karvai/);
  c.set('audio', 'beat'); c.set('phraseAudio', 'on');
  await c.click('start'); c.advanceTo(.9);
  assert.deepEqual(c.notes.filter(n => n.at < .9).map(n => n.hz), [950]);
  c.set('custom', '   '); assert.match(text(c, 'phraseReadout'), /No phrase/);
  assert.ok(!text(c, 'sol').includes('undefined'));
});

test('all click filters and overlapping phrase accents keep their V4 sound assignments', async () => {
  for (const [mode, expected] of [['all',[950,420,420,420,650]], ['beat',[950,650]], ['sub',[420,420,420]]]) {
    const c = createClock();
    c.set('audio', mode); c.set('bpm', 60);
    await c.click('start'); c.advanceTo(1.031);
    assert.deepEqual(c.notes.filter(n => n.at <= 1.031).map(n => n.hz), expected);
  }
  const c = createClock();
  c.set('custom', 'Ta . Ki'); c.set('phraseOffset', 2); c.set('bpm', 60);
  c.set('audio','beat'); c.set('phraseAudio','on');
  await c.click('start'); c.advanceTo(1.3);
  assert.deepEqual(c.notes.map(n => n.hz), [950,650,650,650]);
  const accents = c.notes.filter(n => Math.abs(n.at - .53) < 1e-9 || Math.abs(n.at - 1.28) < 1e-9);
  assert.equal(accents.length, 2);
});

test('lookahead never advances the displayed pulse early; pause cancels future clicks and resumes on the next unit', async () => {
  const c = createClock();
  c.set('nadai', 9); c.set('speed', 4); c.set('bpm', 240);
  await c.click('start');
  assert.ok(c.notes.length > 8);
  assert.match(text(c, 'readout'), /full cycle 1\/288 · SAMAM/);
  c.advanceTo(.039);
  assert.match(text(c, 'readout'), /full cycle 2\/288/);
  await c.click('start');
  assert.equal(c.intervals.size, 0); assert.equal(c.frames.size, 0);
  assert.ok(c.notes.filter(n => n.at > .039).every(n => n.end === .039 && n.disconnected));
  c.advanceTo(.5);
  assert.match(text(c, 'readout'), /full cycle 2\/288/);
  await c.click('start'); c.advanceTo(.531);
  assert.match(text(c, 'readout'), /full cycle 3\/288/);
  c.click('step'); assert.match(text(c, 'readout'), /full cycle 4\/288/);
  c.click('reset'); assert.match(text(c, 'readout'), /full cycle 1\/288/);
});

test('phone interruptions, late callbacks and quick repeated Play taps leave one or zero active transports', async () => {
  const c = createClock({deferAudio: true, prefixedAudio: true});
  const first = c.click('start');
  await c.click('start');
  const second = c.click('start');
  c.releaseAudio(); await Promise.all([first,second]);
  assert.equal(c.intervals.size, 1); assert.equal(c.frames.size, 1);
  c.set('bpm', 240); c.set('speed', 4); c.set('nadai', 9);
  await c.click('start');
  const previousCount = c.notes.length;
  c.jumpTo(10);
  const afterStall = c.notes.slice(previousCount);
  assert.ok(afterStall.length > 0 && afterStall.length <= 18);
  assert.ok(afterStall.every(n => n.at >= 10));
  c.document.hidden = true; c.document.listeners.visibilitychange();
  assert.equal(c.intervals.size, 0); assert.equal(c.frames.size, 0);
  c.document.hidden = false;
  await c.click('start');
  c.context.state = 'interrupted'; c.context.onstatechange();
  assert.match(text(c,'start'), /Play/); assert.equal(c.intervals.size, 0);
  await c.click('start'); c.window.listeners.pagehide();
  assert.equal(c.intervals.size, 0);
});

test('numeric limits, decimals, empty input and unavailable audio', async () => {
  const c = createClock({rejectAudio:true});
  for (const [id,input,expected] of [['bpm','',65],['bpm',4,20],['bpm',300,240],
    ['bpm',72.5,72.5],['offset',-1,0],['offset',3.7,3],['phraseOffset',1001,999]]) {
    c.set(id,input); assert.equal(c.get(id).value, String(expected));
  }
  await c.click('start');
  assert.match(text(c,'start'), /Play/); assert.match(text(c,'audioHint'), /could not start/);
  c.click('step'); assert.match(text(c,'readout'), /full cycle 2\/32/);
});

test('all eight linked archive files retain their original GitHub object IDs', () => {
  const dir = new URL('../history/',import.meta.url);
  const history = readFileSync(new URL('index.html',dir),'utf8');
  const originals = {
    'laya-clock.html':'85d57e26135b2146d4eb08ada88ebf2c7b5b1356',
    'laya-clock(1).html':'85d57e26135b2146d4eb08ada88ebf2c7b5b1356',
    'laya-clock-illuminated.html':'69dfb29333838046a573ed862115fc6c4b64e1e6',
    'laya-clock-motifs.html':'631b230cf7442a906a3f754a7024e583fd794328',
    'laya-clock-v3-fixed.html':'0f5c2ec909de30e298c6e54870043908c53be7bd',
    'laya-clock-v4-full-cycle.html':'0c6d6e3cc31c536fefb31956615e7ba030f16919',
    'laya-clock-v5-korvai.html':'a86cb6de887ff7c0e6d15ea0d96a26f925ec3c16',
    'laya-clock-v6-structured.html':'8ff66e47f26963dc6b968d1f6062f198439e222e'
  };
  assert.deepEqual(readdirSync(dir).sort(),[...Object.keys(originals),'index.html'].sort());
  for (const [name, id] of Object.entries(originals)) {
    const bytes = readFileSync(new URL(name,dir));
    const sha = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    assert.equal(sha,id,name);
    assert.ok(history.includes('href="' + name + '"'));
  }
});
