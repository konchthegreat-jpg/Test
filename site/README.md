# STEADY site

Single-page product site with a scroll-locked exploded view of the STEADY V10 airframe,
built from the real 34-part print pack.

## Run

Any static file server works — the page needs HTTP for the ES-module imports and the GLB.

```bash
cd site
npx serve .            # or: python3 -m http.server 8000
```

Open the printed URL (e.g. http://localhost:3000) in Chrome, Edge or Firefox.
Do not open `index.html` directly from disk — browsers block module imports and
binary asset loads from `file://`.

## How it works

- `assets/steady_v10.glb` — all 34 parts of the V10 pack reassembled in model space
  (x nose→tail, y span, z up) as named meshes. Regenerate it from a new print pack
  rather than editing: see CLAUDE.md at the repo root.
- `main.js` — scroll progress drives everything: one camera spline through three acts
  (explode → reassemble → 7-stop component tour), part explosion offsets, prop spin,
  part isolation fades, callout labels. All copy lives in `index.html`; all motion
  constants sit at the top of `main.js`.
- `styles.css` — palette tokens from the project swatch (paper #F0F1F2, ink #121212, blueprint blues); word-by-word reveal;
  `prefers-reduced-motion` honoured.
