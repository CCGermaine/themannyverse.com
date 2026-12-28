# The Mannyverse

This is the website at [themannyverse.com](https://themannyverse.com) — plain static files served straight by GitHub Pages, with no build step and no frameworks.

## How the folder is organized

- `index.html` — The main landing page, built from Manny's hand-inked black-and-white artwork.
- `css/style.css` — Layout, sizing, spacing, and hover/focus styles.
- `assets/` — Transparent hand-inked WebP artwork (plus smaller responsive copies for fast loading).
- `content/links.json` — Single master list of active links, artwork slots, and links waiting on future drawings.
- `docs/dropped-links.md` — Readable log of older site links not yet carried over because they still need clickable artwork.
- `404.html` — Missing-page fallback styled to match the main site.
- `test/site.test.js` — Automated safety checks (`node --test`).
- `games/` and `art-zines/` — Tiny redirect pages sending old bookmarks back to `/`.

## Preview on your computer

Run this from the project folder:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Press Ctrl+C to stop.

## Check everything before publishing

```bash
node --test
```

This confirms every link and image matches `content/links.json`, every referenced file exists on disk, basic accessibility attributes are present, and `docs/dropped-links.md` stays in sync.

## Adding a new clickable drawing later

1. Drop the new transparent WebP file into `assets/`.
2. Add its entry under `"navLinks"` in `content/links.json` (and remove it from `"droppedLinks"` / `docs/dropped-links.md` if it was waiting there).
3. Add the matching `<li><a><img></a></li>` inside `<ul class="portal-list">` in `index.html` and adjust its width ratio in `css/style.css`.
4. Run `node --test` and preview locally before publishing.

## Publishing

`main` is the live branch — GitHub Pages deploys automatically whenever `main` is pushed. Keep work on a feature branch until the preview looks right.

Do **not** delete `.nojekyll` and do **not** add a `CNAME` file (the custom domain is configured in GitHub Pages settings).
