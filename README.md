# Laya Clock

An interactive Carnatic tala and nadai practice clock.

## Production

The production app is `index.html`, based on **V4 · Full-cycle subdivision geometry**. Experimental V5 and V6 remain archived under `history/` and are not used for production.

## History

The `history/` directory preserves seven distinct HTML versions plus the second original file (`laya-clock(1).html`), which is byte-identical to `laya-clock.html`.

## Run locally

Serve the repository root over HTTP and open `index.html` in a modern browser. Press Play to enable audio. Keep the tab active for best timing.

## Deployment

GitHub Pages serves the repository root from the `main` branch.
## Notation journal
The V4 homepage links to journal.html. Use 2x(...) or 4x(...) for faster groups, 1/2x(...) or 1/4x(...) for slower ones. A dot follows local speed. R1 and R1/2 use tala beats. Takes live in browser storage. The lyaj chunk in WAV stores the score without practice notes. Run node --test tests/*.test.mjs.

## Structured composer
Use Free text to type or dictate. Review the standard notation preview, fix highlighted fragments and press Convert to replace the score. Undo restores the previous score. Alternatively use the pads, select a tile for replacement, or tap End to append. Playback follows the shared tala, nadai and tempo. The clock's separate practice speed multiplier stays on the clock. The metronome accents the cycle and anga boundaries. The five nadais apply to each of 35 Suladi talas. The two Chapu options use simplified count grids.

## Integrated practice and composition
The clock, glossary and journal share one page. The previous journal URL redirects to the composer. See SAMPLES.md for audio attribution and share-alike terms. Each saved take and WAV score stores its stroke assignments. Run node --test tests/*.test.mjs to include recording checks.

## Live practice controls

- Tap + or − for one BPM, or hold for continuous changes after 400 ms. Both sets of buttons control the same 20–240 BPM tempo. The metronome and the korvai retain beat position. Audio already scheduled (up to 130 ms) stays in place.
- The pitch slider tunes new drum hits, leaving ringing strokes, the click and the beat grid alone. Hear Nam previews the reference recording without adding a tile. Original returns to untransposed audio, also the default for older takes. A fresh page starts at 5 kattai (G).
- The 13 stops use the [South Indian pitch chart](https://karunyamusicals.com/wp-content/uploads/2020/03/FrequencyChartforMusic.pdf) convention from low B (½) to B (7), with 3 (E) directly followed by 4 (F). The recorded Nam resonance near 382.75 Hz is mapped to B3–B4 at A4 = 440 Hz. All samples use the same playback-rate ratio. Changing pitch also changes decay length and timbre.
- Saved takes and WAV files capture the current tempo and pitch as fixed settings. They do not record a history of live adjustments. The WAV score stores pitch as a zero-based semitone index from the lower B, or null for Original.
