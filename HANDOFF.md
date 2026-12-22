# STEADY — Site Handoff

Everything an AI (or human) needs to understand, maintain, extend, or recreate the
STEADY web presence: what it is, why every design decision was made, the exact
specifications, the motion system, and a one-shot prompt that rebuilds the
front page from nothing.

---

## 1. What STEADY is

**STEADY** is a student-led engineering research project (by AK, Metea Valley
High School): a **sweep-wing, thrust-vectoring VTOL UAV** for search-and-rescue
payload delivery — a 424 mm airframe, 609 mm span, 34 printed parts, morphing
trailing edge, four vectoring motor pods plus a pusher, ventral drop door.

**Non-negotiable honesty rule** (appears verbatim on the site):
> Research concept · V10 is display-grade · flight hardware is a separate pass.

Never claim flight-proven, never invent test data, never draft grant answers.
This rule outranks marketing.

## 2. Repository map & delivery

| Location | What it is |
|---|---|
| `konchthegreat-jpg/Test` → `site/` | **The V10 scroll-film site** — index.html, styles.css, main.js, `assets/steady_v10.glb`, README. Live at `https://konchthegreat-jpg.github.io/Test/`. The canonical design. |
| `konchthegreat-jpg/Test` → `STEADY_V10_print_pack.zip`, `assembled_stl.zip` | Source CAD: 34 STLs + parts.json (names, bounds, volumes). |
| `konchthegreat-jpg/SteadySite` | The multi-page project site (research, log, anatomy, flight lab, proposals) built with its own Python builder. |
| `konchthegreat-jpg/Test` → `steadysite-port/` | The film front page, packaged ready-to-copy into SteadySite (README inside maps every file). |

**Delivery mechanics**
- Test: GitHub Actions `.github/workflows/deploy-site.yml` builds and deploys on
  every push to `main` that touches `site/**`. Cache-busting query on the module
  script must be bumped per change (`main.js?v=8` currently). Hard-refresh advice
  for the user: Ctrl+Shift+R.
- SteadySite: `python3 build.py --check` builds `src/` → `public/` and verifies
  every link/image/anchor. Deploys on push to `main` via its own Pages workflow.
  Never hand-edit `public/`; regenerate it.
- Session access gotcha: agent sessions are write-scoped per repo. The port
  lives in `steadysite-port/` because cross-repo pushes are refused at the proxy.

## 3. Design philosophy (the reasoning behind every choice)

1. **The aircraft is the page.** Text panels exist to caption the model, never
   to cover it. Concretely: the 3D canvas is a fixed, full-viewport layer that
   renders *above* the story panels and *below* the measurement chrome. A drone
   must never be hidden behind a text box — this was an explicit user demand and
   is enforced with z-index discipline (below).
2. **Engineering drawing, not landing page.** The visual language is a technical
   sheet: ink background with a faint drafting grid, a hairline sheet frame,
   an uppercase monospaced title block (drawing number, view label, sheet
   counter, progress rule), leader-line callouts, dimension lines with arrow
   terminals. Every text element reads as an annotation on a drawing.
3. **Scroll is the timeline.** One continuous scroll maps to one continuous
   camera spline through a three-act film. No scroll-jacking, no discrete slide
   snapping: the user is always in control; animation eases toward scroll
   position (lerp `dt·4.2`).
4. **Measured, not decorative.** Every number on screen is real (taken from
   parts.json: envelopes, volumes, print time, mass). Decorative copy was
   deliberately deleted. One-line bodies; spec cells carry only envelope +
   volume.
5. **Honesty above all** (see §1).
6. **Coordinate discipline.** Model space: x = nose→tail (mm), y = span, z = up.
   `camera.up = (0,0,1)`. Camera targets are part centroids, never (0,0,0).
7. **Deterministic anchors over eyeballing.** Camera keyframes, explode
   distances, progress breakpoints and tour stops are all explicit constants,
   chosen so acts land exactly on panels (`5/13`, `7.5/13`, …).
8. **Graceful degradation.** `prefers-reduced-motion` kills camera lerp and
   prop spin; `prefers-reduced-transparency` replaces glass with solid panels;
   callouts disappear under 720 px; WebGL failure surfaces a sticky boot-status
   error instead of a white screen.
9. **No comments in code, concise commits.** Code is self-describing; commit
   messages state the user-visible outcome ("Dark ink theme, drone above
   panels, nose-on start, props ride their mounts").
10. **Verify before claiming done.** Node DOM/GLTF sim harnesses (no headless
    browser available), `node --check` for syntax, link-checker for builds,
    numeric verification of camera bias (center NDC +0.20, nose nearer than
    tail).

## 4. The V10 film — exact specification

### 4.1 Stack
- Single page, no build step. three.js **r160** pinned via unpkg importmap
  (`three` → `build/three.module.js`, `three/addons/` → `examples/jsm/`).
- `GLTFLoader` + `RoomEnvironment` from addons. Nothing else. No fonts loaded
  (system font stack + ui-monospace). No tracking, no dependencies.

### 4.2 Design tokens (`styles.css :root`)
```css
--ink:   #121212;        /* page background */
--paper: #f0f1f2;        /* text */
--sky:   #70a6c1;        /* accent — eyebrows, callouts, links */
--blue:  #315594;        /* wings, rules, under-glow */
--navy:  #2f3675;        /* gradient ends */
--text-dim: rgba(240,241,242,.64);
--rule:        rgba(240,241,242,.14);   /* hairlines */
--rule-strong: rgba(240,241,242,.4);   /* frame edges */
--glass:       rgba(16,18,24,.48);      /* panel fill */
--glass-edge:  rgba(240,241,242,.16);   /* panel border */
--mono: ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace;
--font: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
        "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
--ease: cubic-bezier(.22, 1, .36, 1);
```
Body: `17px / 1.55`, `-webkit-font-smoothing: antialiased`, `overflow-x hidden`.
Background: ink plus a **drafting grid** — two layered 1 px line gradients at
`rgba(240,241,242,.045)` (28 px cells) and `.08` (140 px major grid).

### 4.3 Layer stack (z-index is law)
| z | Element | Notes |
|---|---|---|
| 5 | `#story` — the panels | normal document flow; drives scroll |
| 6 | `#stage` — fixed WebGL canvas, `inset:0`, `pointer-events:none` | the drone floats over every panel |
| 7 | `.callouts` — fixed leader-line labels | only element allowed over the model |
| 8 | `.frame` — fixed hairline sheet border (`inset:10px`) | |
| 9 | `.hud` (top bar) and `.titleblock` (bottom bar) | measurement chrome |
| 99 | `#boot-status` | sticky diagnostics, hidden after first successful frame |

### 4.4 Page chrome
- **HUD** (top): `STEADY` mark — 14px, weight 750, letter-spacing `.26em`;
  right side view label — mono 11px, `.14em`, uppercase, sky color. Bar:
  `rgba(18,18,18,.6)`, bottom hairline, padding `10px 22px`.
- **Title block** (bottom, drawing-sheet style): mono 10.5px, `.1em` uppercase,
  cells `8px 14px` separated by hairlines: drawing no. `STY-V10-GA`, progress
  percent, view title (flex-1, ellipsis), sheet counter `01 / 14` (tabular
  nums). A 3px progress rule sits on its top edge: gradient
  `navy → blue 55% → sky`, `transform: scaleX(progress)`.
- **Frame**: 1px `--rule-strong` border, fixed, 10px inset, `pointer-events:none`.

### 4.5 Panels (`#story`)
14 `<section class="panel">`, each `min-height:100vh`, flex-centered,
`padding: 14vh 8vw 16vh`, `pointer-events:none` (links re-enable it).
Each carries `data-view` (HUD label) and `data-title` (titleblock).
Alignment via `data-align`: left / right (`margin-right:auto` on `.copy`) /
center. The **copy card**:

```css
.copy { max-width:460px; padding:28px 32px 30px; border-radius:24px;
  background:var(--glass);
  backdrop-filter:blur(22px) saturate(1.5);
  border:1px solid var(--glass-edge);
  box-shadow:0 1px 2px rgba(0,0,0,.35), 0 16px 40px rgba(0,0,0,.4),
             inset 0 1px 0 rgba(240,241,242,.14); }
/* prefers-reduced-transparency → rgba(16,18,24,.96), no blur */
```

Typography inside a card:
- `.eyebrow` — mono 11px `.18em` uppercase, sky; 34×1px blue dash before;
  margin-bottom 14px.
- `.display` (hero only) — `clamp(42px, 6.5vw, 82px)`, lh 1.01, weight 750,
  tracking −0.03em.
- `.headline` — `clamp(24px, 3vw, 38px)`, lh 1.1, weight 700, −0.022em.
- `.lede` — 18px, dim, max 42ch. `.body` — 16px, dim, **one sentence only**.
- `.note` — measured strip: mono 11.5px `.08em` uppercase sky, hairlines
  above+below, items separated by hairlines.
- `.dimline` — hero dimension rule: 7px-tall arrow-terminated rules flanking
  `424 mm`.
- `.comp-specs` — 2-column mono grid, `10px 14px` cells, dt 9px `.18em`
  uppercase dim, dd 13.5px weight 600 tabular. **Only Envelope + Volume.**
- `.specs` (data list) — 4-column grid, max-width 720px, dt 9.5px mono, dd
  19px weight 650 tabular.

### 4.6 The 14 sheets (exact copy)
1. **hero** — eyebrow `STY-V10-GA · general arrangement`; display `Steady
   under pressure.`; dimline `424 mm`; lede `A search-and-rescue payload UAV
   by AK. Scroll to take it apart.`; scroll cue (animated sky line, 2.4s loop).
2. **question** (left) — `How do morphing wings and vectoring motors hold up on
   long rescue runs?` · note: Span 609 mm / Height 111 mm / 34 parts.
3. **wings** (right) — `One surface, the whole span.` · 4 mm spar / 3 TE strips
   / 0° dihedral.
4. **thrust** (left) — `Four pods and a pusher.` · 4 × pods / 1 × pusher /
   33 mm clearance.
5. **payload** (right) — `The load rides low.` · Drop door / Turn-button latch.
6. **print** (left) — `Every part support-free.` · 0 supports / ≈ 49 h / 443 g
   PLA.
7–13. **component tour** (7 stops): N1_Nose, W_Wing_Center,
   Right_Outer_Aileron, Front_Right_Arm_Upper, Payload_Door, R2_Tail_VTail,
   Rear_Pusher_Prop — each with one-line body + envelope/volume cells.
14. **specs** (center) — data list: 424 / 609 / 111 mm, 34 parts, 0 supports,
   ≈ 49 h, 443 g PLA, UM3 · S5; status line (§1); CTA `Return to sheet 01`.

### 4.7 3D model
- `assets/steady_v10.glb` — 3.1 MB, ~174k tris, built with trimesh from the 34
  assembled-pose STLs. Verified against `parts.json` bounds ≤ 0.05 mm.
- **Load-time recentering (critical):** every part's geometry is translated so
  its own bbox centroid is the origin (`home`), then `scene.attach(o)` +
  `o.position.copy(home)`. All explode offsets, tour camera targets and prop
  spin then work *about the part itself*. Skipping this made props orbit the
  world origin and tour targets point at (0,0,0) — the classic failure.
- Materials by name (`matFor`, flat-shaded, `metalness .12, roughness .55,
  envMapIntensity .4`): props `#24314f`, TE/ailerons `sky`, wings `blue`, arms
  `#274069`, door/tray/hatch `#3d4a78`, airframe `#d7dade`.
- Lighting: hemisphere (sky/`#0a0c10`, .55), key white 1.7 at (−700,800,650),
  fill `#dfe6ee` .55 at (600,150,500), rim sky .9 at (500,−250,−900);
  `RoomEnvironment` PMREM environment; **AgX tone mapping**, exposure 1.0.
- Renderer: `alpha:true`, pixel ratio ≤ 2, FOV 34, near 10 / far 8000.

### 4.8 Camera film (three acts, one spline)
- `camera.up=(0,0,1)`; **view bias** `setViewOffset(aspect·1000, 1000, −160, 0)`
  pushes the drone right of center (hero center lands at NDC ≈ +0.20) and it
  faces the viewer: hero keyframe `orbit(162°, 12°, r=1250, ty=10)` — nose
  (z 0.986) nearer than tail (0.990). `orbit(az°, el°, r, ty)` is spherical
  around the model center `(196, 0, 0)`.
- 13 keyframes → position + target CatmullRom curves, centripetal, 0.5.
  Scroll progress maps onto **piecewise-linear stops** so acts hit panels:
  `stops=[0, 5/13+.06, 7.5/13−.04, …tour midpoints…, 1]` with
  `P.explodeEnd=5/13`, `P.holdEnd=7/13`, `P.tourStart=7.5/13`,
  `P.tourEnd=12.5/13`. Keyframes: hero → exploded wide `orbit(32,8,1870)` →
  reassembled `orbit(14,10,1350)` → 7 tour stops (per-part dir/dist, e.g. nose
  `[-1,.35,.4]` d430) → pull-back `orbit(48,18,1900)`.
- Explode = `sstep(0.03, P.explodeEnd, p) * (1 − sstep(P.holdEnd−0.06,
  P.tourStart, p))` — apart through act 1, hold, reassemble entering the tour.

### 4.9 Explode choreography (the props rule)
Every part has `DIRS[name] = [unit dir, distance mm]` and a stagger window
`WINDOW(name) = [start, end]` over explode progress; motion uses smoothstep.

Windows: body/nose `[0.06,0.46]` · wings `[0.16,0.56]` · TE/ailerons
`[0.3,0.68]` · **arms `[0.38,0.76]` · props `[0.38,0.76]` (identical to arms)** ·
bay/door/tray `[0.56,0.92]`.

Coherence rules that were fought for:
- **Props ride their mounts.** Each of the four lift props shares its arm's
  exact vector `[[0, ±1, −0.32], 92]` and window; the pusher prop shares the
  R2 tail vector `[[1, 0, 0.35], 122]`. An exploding drone never leaves its
  propellers behind.
- Wings fan out with increasing distance root→inner→outer (82/112/142 mm),
  TEs at 132/152/172; door stack (door 112, button 142) leads the tray (82).
- Blue under-glow (radial canvas texture, sky .22 → navy) sits at
  `(196,0,−45)`, opacity `0.55·(1 − sstep(0,0.4,explode))` — fades as the
  aircraft comes apart.

### 4.10 Component tour
- Focus by nearest midpoint; all other parts fade to **opacity 0.06**
  (depthWrite off below 0.5), lerp `dt·5`; focus part full opacity.
- Prop spin: `0.7 + 3.8·sstep(tourStart, tourStart+0.1)` rad/s, forced to
  **8 rad/s** on the pusher stop (`focusIdx === TOUR.length−1`);
  `rotateOnAxis` about z for lift props, x for the pusher.
- HUD/titleblock labels crossfade by nearest sheet index.

### 4.11 Callouts, reveals, diagnostics
- 4 leader-line callouts (Morphing outer panel, Vectoring pod, Drop door,
  Pusher + V-tail): 3D-projected each frame, shown only when explode > 0.72,
  before the tour, viewport > 720 px, and only when the anchor is on-screen
  (|NDC| < 0.92/0.9). Dot + 36 px leader + mono 10.5px uppercase sky label.
- **Word reveal:** every `.reveal` is split into word spans — opacity 0,
  blur 6px, translateY(10px) → in with 0.5s `--ease` transitions staggered
  `0.035s/word` (0.05 for headlines), triggered by IntersectionObserver at
  threshold 0.3.
- Boot status: `window.__steady(msg)` writes a sticky chip (fixed bottom-left,
  mono 11px on `rgba(16,18,24,.9)`), reports engine/model/fetch %/errors and
  `N/34 parts`; hidden after the first rendered frame. This replaced all
  console debugging — no headless browser existed in development.

### 4.12 Responsive + a11y
- ≤ 720 px: panel padding `11vh 6vw 14vh`, copy full-width, specs 2-col,
  callouts hidden, optional chrome cells hidden.
- `prefers-reduced-motion`: no camera lerp (progress = scroll directly), no
  prop spin, no word-reveal transitions, cue animation off.
- `prefers-reduced-transparency`: solid panels, no backdrop-filter.
- The whole stage is decorative for AT: canvas + callouts `aria-hidden`.

## 5. The SteadySite multi-page site

- **Builder:** `build.py` (stdlib only). Pages = `src/pages/*.html` with front
  matter (`title, description, active, layout: page|app, scripts,
  nav_right, body_class, extra_head`); shared chrome in `src/partials/`
  (head/nav/footer); static in `src/static/`. `--check` verifies all links and
  anchors; `--serve` runs a local server. **Never edit `public/` by hand.**
- **Design system** (`theme.css`/`site.css`): dark `#050506`, liquid glass
  (`.glass` blur 26px saturate 170%), `--nav-h 56px`, DM Serif Display + DM
  Sans, scroll reveals, boot loader, lightbox, error trap (`#errTrap`), mobile
  menu. The film page disables the nav via `body.film` overrides in `film.css`.
- **Pages:** index (now the film), `research` (question/method),
  `log` (ISEF engineering log, 7 concepts / 9 whiteboards, generated from PDFs),
  `anatomy` (interactive 19-part CAD, wing stow drive), `flight` (full-screen
  flight-lab sim, layout: app), `proposals` (grants, $650 budget, timeline),
  `404`.
- **Accuracy rules (from its AGENTS.md — enforce these):** renders/concepts
  labeled conceptual; simulation labeled "not test data"; ISAS cap noted
  "$200 stated in description; confirm discrepancy"; no AI-drafted application
  answers; no apply buttons on closed/unconfirmed grants; "Last reviewed:
  December 3, 2026 · Verify before applying"; `data.js` is the single source
  of truth for grants/budget/timeline — never invent grants, amounts, dates.
- **Its 3D engine (separate from the film):** 19 binary STLs → `.smb` via
  `tools/convert_stl.py`; `models.js` maps axes (x length, y up, z span,
  mm→m) and chunks >62k-vertex meshes; `drone.js` assembles in CAD world
  positions, colors by module M1–M5, and animates the **morphing wing**
  (NACA-2412, 93° sweep about the M3 pivot axles, camber 1.2–2.8% chord) and
  **four fold-away tilt arms** (`setProps`, `setTilt` 0–83°, `setSpin`).
  Loading is async everywhere: `SteadyDrone.load().then(...)`. Flight sim:
  WASD camera-relative, Q/E yaw, R/Space/F altitude, G sweep, X payload drop.

## 6. Request log (the prompts that shaped this, as far as recorded)

Verbatim prompts from before the current session are not preserved; this log is
the recorded sequence of asks and what each produced.

1. "Darker colors — the site looks too AI-generated bright." → ink `#121212`
   rewrite, drafting grid, dark glass, airframe `#d7dade` / wings `#315594` /
   TE `#70A6C1` / props `#24314f`.
2. "The drone should start on the right of the screen facing the user." →
   z-up camera, `setViewOffset(−160)`, hero keyframe `orbit(162,12,1250,10)`;
   verified numerically, not by eye.
3. "Text boxes must never block the drone." → z-order law (§4.3).
4. "Shorten the text, scrap useless data." → one-line bodies, envelope+volume
   only, honesty line kept.
5. "The rear propeller must be anchored; props stay on motor mounts when
   exploding." → shared arm/tail vectors + matched windows (§4.9).
6. (This session) "Replace SteadySite's entire front page with exactly what
   you made." → port into SteadySite's build system; blocked by write scoping;
   delivered as `steadysite-port/` in the Test repo.

## 7. One-shot recreation prompt

Rebuilding the V10 scroll film from nothing requires the GLB asset (from the
print pack) plus this prompt:

```text
Build a single-page static site "STEADY V10 — general arrangement" in ./site
(index.html, styles.css, main.js, assets/steady_v10.glb) — a scroll-locked,
three-act WebGL film of a UAV presented as an engineering drawing sheet.
No build step; three.js r160 via unpkg importmap (GLTFLoader, RoomEnvironment
from addons). No fonts, no dependencies, no comments in code.

VISUAL SYSTEM: engineering drawing, not a landing page. Background #121212
with a faint drafting grid (1px lines, 28px minor / 140px major at 4.5%/8%
white alpha). Fixed hairline frame inset 10px. Top HUD (mono, uppercase,
letter-spacing .14em+) and bottom drawing-style title block (drawing no
STY-V10-GA, live view title, sheet counter NN / 14, 3px navy→blue→sky
progress rule). Palette: text #f0f1f2 (dim .64), accent sky #70a6c1, blue
#315594, navy #2f3675, hairlines white .14/.4, glass rgba(16,18,24,.48) with
backdrop-filter blur(22px) saturate(1.5) and a 1px .16-white edge, radius 24px
(solid fallback for prefers-reduced-transparency). System font stack
17px/1.55 + ui-monospace for all labels/measurements.

LAYERS: #story (14 full-viewport panels, z-5) < #stage (fixed full-viewport
WebGL canvas, z-6, pointer-events:none — the aircraft renders ABOVE every
panel, never behind a text box) < callouts (z-7) < frame/hud/titleblock
(z-8/9). Panels: flex-centered, padding 14vh 8vw 16vh, copy card max-width
460px padding 28px 32px 30px; data-align left/right/center. Copy: mono
eyebrow with 34px blue dash; display clamp(42px,6.5vw,82px)/1.01/750/−.03em;
headline clamp(24px,3vw,38px)/700/−.022em; ONE-sentence body 16px dim;
measured note strips (mono 11.5px uppercase, hairline-separated items).
Word-level reveal: split .reveal text into spans, blur(6px)+translateY(10px)
→ in at .5s cubic-bezier(.22,1,.36,1), stagger .035s/word (.05 headlines),
IntersectionObserver threshold .3.

CONTENT (14 sheets, real numbers only): hero "Steady under pressure." +
424 mm dimension line + "A search-and-rescue payload UAV by AK. Scroll to
take it apart." → design question (morphing wings + vectoring motors on long
rescue runs; span 609 / height 111 mm / 34 parts) → wing section B-B (one
surface whole span; 4 mm spar, 3 TE strips, 0° dihedral) → thrust C-C (four
pods + pusher, 33 mm clearance) → payload D-D (drop door, turn-button latch) →
print note (34 parts, 0 supports, ≈49 h, 443 g PLA) → 7 component stops with
envelope/volume spec cells → data list (424/609/111 mm, 34 parts, 0 supports,
≈49 h, 443 g PLA, UM3·S5) + honesty line "Research concept · V10 is
display-grade · flight hardware is a separate pass."

3D: load assets/steady_v10.glb (34 named parts, model space x nose→tail mm,
y span, z up; aircraft center ≈(196,0,0)). camera.up=(0,0,1), FOV 34,
AgX tone mapping, pixelRatio ≤2, alpha canvas. Per-part: recentre geometry on
its own bbox centroid (translate, scene.attach, position.copy(home)) — all
motion then works about the part itself. Materials flatShaded
(metalness .12, roughness .55, envMapIntensity .4): airframe #d7dade, wings
#315594, TE/ailerons #70a6c1, props #24314f, arms #274069, door/tray #3d4a78.
Lighting: hemisphere sky/#0a0c10 .55, white key 1.7 (−700,800,650), fill
#dfe6ee .55, sky rim .9 from behind, RoomEnvironment PMREM.
Choreography: scroll progress (lerped dt·4.2) drives ONE position+target
CatmullRom pair (centripetal, 0.5) through 13 keyframes with piecewise-linear
progress stops — hero orbit(162°,12°,1250) with setViewOffset(−160) so the
drone sits right-of-center facing the viewer → exploded wide orbit(32,8,1870)
→ reassembled orbit(14,10,1350) → one stop per tour part (dir+dist per part,
target = part home) → pull-back orbit(48,18,1900). Explode = smoothstep
(0.03→5/13) × (1 − smoothstep(7/13−.06 → 7.5/13)); each part translates along
its dir by dist×window(explode) with staggered windows: body .06–.46, wings
.16–.56, TE .30–.68, ARMS AND PROPS .38–.76 (props MUST share their arm's
exact vector [[0,±1,−.32],92] and the pusher prop the tail's [[1,0,.35],122]
so propellers ride their mounts), bay .56–.92. Component tour 7.5/13→12.5/13:
nearest midpoint in focus, all others fade to opacity .06; prop spin
0.7→4.5 rad/s ramping at tour start, 8 rad/s on the pusher stop. Blue radial
under-glow (sky .22 → navy 0) under the model, opacity .55×(1−explode .4).
4 leader-line callouts (dot + 36px rule + mono label), 3D-projected, visible
only explode>.72, pre-tour, >720px, on-screen. Bottom title block tracks
sheet NN/14 + view title; HUD shows view label.

A11Y/ROBUSTNESS: prefers-reduced-motion kills lerp/spin/reveals; whole stage
aria-hidden; WebGL failure + load errors report through a sticky #boot-status
chip driven by window.__steady() (engine loaded → fetch % → N/34 parts →
hidden after first rendered frame); ≤720px drops callouts and optional cells.
Deliverables must pass: node --check on main.js, and a Node DOM+GLTF sim
(module body runs, load callback fires, all 34 parts registered).
```

## 8. Verification checklist (how to prove a change is good)

1. `node --check` every JS file; `python3 build.py --check` in SteadySite.
2. Node sim harness (no headless Chrome in the dev environment): load
   index.html in a minimal DOM shim, confirm `MODULE BODY OK` and `LOAD
   CALLBACK OK` with all 34 parts registered.
3. Grep-level coherence checks: every prop's DIRS entry equals its arm's (or
   tail's) vector; prop WINDOW == arm WINDOW; view-bias present; `camera.up`
   set.
4. Numeric camera checks (hero center NDC ≈ +0.20; nose nearer than tail).
5. After deploy: hard-refresh, watch the boot-status chip complete, scrub the
   full scroll — props must remain on their mounts at maximum explode.
