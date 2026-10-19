# AGENTS.md

Personal site for GM Manny, live at https://themannyverse.com.

## Stack
Plain static files. No build, no framework, no npm. GitHub Pages serves this folder. The owner edits `content/gms/*.md`.

## Commands
Preview from this folder: `python -m http.server` then open http://localhost:8000. Opening `index.html` as a file leaves the page empty.

Parser checks: `node --test`.

## Content
One Markdown file per GM in `content/gms/`. Sidebar order is `content/gms/order.txt`. Site name, accent, default theme, and the footer links are `content/site.json`. See README.md. Do not invent visible copy. Do not fill in the stub GM files.

## Git
Work on a branch. `main` deploys. Push `main` only when the owner approves. Never force-push. Never run `gh workflow run`. There is no CNAME file. Do not add one, and do not change the GitHub Pages custom domain.

## Verify
Serve the folder and check 1440, 900, and 390, in dark and light. No horizontal scroll. A broken GM file must log a console error and leave the other GMs up.
