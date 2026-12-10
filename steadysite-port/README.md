# STEADY SITE — V10 scroll-film front page port

Ready-to-copy files for the `konchthegreat-jpg/SteadySite` repository.
Copy each file to the **same relative path** in SteadySite (its structure is
identical: `src/` source, `public/` built output, `build.py` builder).

| File in this folder | Goes to SteadySite | What it is |
|---|---|---|
| `src/pages/index.html` | `src/pages/index.html` | **Replaces** the old front page with the V10 scroll film |
| `src/static/assets/css/film.css` | `src/static/assets/css/film.css` | Film stylesheet (dark ink, liquid glass) |
| `src/static/assets/js/film.js` | `src/static/assets/js/film.js` | Scroll-locked three.js film (GLB path already repointed) |
| `src/static/assets/js/film-boot.js` | `src/static/assets/js/film-boot.js` | Boot status loader |
| `src/static/assets/models/steady_v10.glb` | `src/static/assets/models/steady_v10.glb` | The V10 model (3.1 MB) |
| `public/…` | `public/…` (same relative paths) | Built output, mirrors the `src/` changes |

After copying the `src/` files you can regenerate `public/` yourself with
`python3 build.py` — or just copy the `public/` files here, which already match.

The site nav is intentionally hidden on the film front page (it carries its own
chrome); all other pages are untouched. Deploy is automatic on push to `main`.
