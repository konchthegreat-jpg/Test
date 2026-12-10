# STEADY — project instructions

Working rules for any agent (Claude, Codex, Vibe, …) on this repository. Read this before
generating anything.

## What STEADY is

STEADY is a research project by AK (Vamik's friend). It is a search-and-rescue,
payload-delivering UAV whose wings rotate and morph into an airframe that combines a drone
body with propeller arms.

**Research question** (keep this exact framing in all material):

> How can control surfaces like morphing wings and thrust-vectoring propeller motors help in
> long-distance search-and-rescue and payload-delivery applications?

## Design envelope

| Dimension | Target | V10 status |
|---|---|---|
| Length | ≤ 500 mm | 424 mm ✓ |
| Width | ≤ 200 mm, less preferred | 609 mm fixed span ✗ — the wing-stow channel that enabled the fold was removed in V10; restore a fold (channel, or an outer-panel hinge) if the 20 cm limit still matters |
| Height (incl. motors) | < 300 mm | 111 mm ✓ |

When a change breaks the envelope, say so in the delivery notes. Never silently drop a
constraint. This is the standing pushback rule; see `STEADY_V10/BUILD_GUIDE.md` for the
recorded V10 pushbacks.

## Fabrication contract (every model deliverable)

- Hardware: **Ultimaker 3 or Ultimaker S5, PLA**.
- Deliver **print-ready 3MF files, never G-code**. One 3MF per part, each part already in its
  print pose, flat on the bed.
- Parts ship in **sections and modules** that follow the current design philosophy; keep the
  numbering scheme (`01_N1_Nose` … `34_Rear_Pusher_Prop`) stable across versions.
- **No supports**: every downward face ≤ 45° from vertical, +3° tolerance for angular faceting.
  Bridges allowed only with a short side ≤ 30 mm. Ledges ≤ 1.5 mm wide and small round
  undersides (hinge knuckles) count as printable.
- Joint fits 0.15 mm. Use teardrop bosses around spar/pin bores and under screw bosses,
  45° tapers behind joint bands, diamond-section wire channels in arms.
- Validate before delivery and ship the report with the pack. Zero required for all of:
  non-watertight parts, pairwise overlaps, floating parts, support-needing faces. Mirror
  symmetry deviation must stay under 1 %.
- These are **display-grade** parts unless a flight pass is explicitly requested: motor pod
  diameters, battery cradle, props and electronics placeholders do not scale to a flying
  airframe. Flag this in every pack; flight conversion needs motor mounts, battery bay, wire
  routing and a CG check.

## 3D model workflow

AK will request many 3D models. Keep the pipeline repeatable:

- Current version lives in `STEADY_V10/`: `print_3mf/` (the deliverable), `parts.json`
  (per-part orientation + assembled bounds), `source/` (build scripts), `sketches/`
  (dimensioned + print-bed views), `BUILD_GUIDE.md`, `validation_report.txt`.
- Bump the version folder (`STEADY_V11/`) for geometry changes; never overwrite an older pack.
- `parts.json` bounds are in **model space** (x nose→tail, y span, z up); the 3MFs are stored
  in print pose. To rebuild the assembled aircraft from the 3MFs, recover each part's
  orientation by matching the 24 rigid rotations + translation against its `parts.json` bounds
  (worst error must be < 0.15 mm), as done for `site/assets/steady_v10.glb`.
- Overall assembled bounds for V10: 424 × 608.8 × 110.6 mm.

## Website

`site/` is the product site. Its motion language comes from the Motion Design skill and the
Apple design lens:

- **Scroll-locked exploded view**: the canvas is fixed; scrolling drives one continuous
  camera move and the part explosion. The camera angle never reverses; explode progress is
  monotonic; groups stagger in evenly spaced windows (wings → trailing edges → arms → props →
  payload).
- **Palette** (from the project swatch, `image.png`): black `#121212`, white `#F0F1F2`,
  sky `#70A6C1`, blue `#315594`, navy `#2F3675`. No colors outside these.
- Text reveals word-by-word (blur → sharp, small rise, ~35–50 ms stagger). No bounces, no
  scale pops.
- `prefers-reduced-motion` disables smoothing, idle drift and prop spin.
- Part geometry is served from one GLB (`site/assets/steady_v10.glb`) rebuilt from the print
  pack — regenerate it whenever the pack changes, don't hand-edit.
- Honesty rule: the site describes a research concept. The V10 pack is display-grade; never
  present it as flight-proven or quote performance numbers that don't exist.

## Repository layout

```
image.png                      colour scheme swatch (black/white/blue)
Motion Design Skill.zip        the motion-design skill used for the site's motion language
STEADY_V10_print_pack.zip      zipped snapshot of the current pack
STEADY_V10/                    current pack: 3MFs, parts.json, source, sketches, validation
site/                          product website (index.html, styles.css, main.js, assets/)
CLAUDE.md                      this file
```

## Response style

- No greetings, no filler. Numbers over adjectives.
- Push back on design assignments that conflict with the envelope, printability, or the
  research question — before building, not after.
- Every model delivery states: validation results, print-time estimate, and any envelope
  conflicts.
