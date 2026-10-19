# The Mannyverse

This is the website at [themannyverse.com](https://themannyverse.com). It is a list of GMs. Click a name on the left, and that person's page shows on the right.

You change a page by editing one text file. You do not need to write code, and there is no build step.

## 1. Edit a GM's page

Open `content/gms/<name>.md`. Manny's page is `content/gms/manny.md`. Change the words, save, and refresh the preview.

The top of the file is a small header between two `---` lines. `name` is what shows in the list. `avatar` is the picture.

The first paragraph under the header is the tagline, the line under the person's name.

```markdown
---
name: Manny
avatar: images/gms/manny.webp
---

Professional GM, Artist, Nerd, Hubby.

## About
Weekly online Shadowdark, Mothership, and Mythic Bastionland.

## Contact
- [Join the Discord](https://discord.gg/w74xbPHEC4)
- [Email](mailto:you@example.com)
```

A link is written `[words people click](https://the-address)`. One link per line, with a dash in front.

## 2. Add a new GM

1. Put a square picture in `images/gms/`. Name it with a short slug: lowercase, dashes instead of spaces. `Dungeon Joe` becomes `dungeon-joe.webp`.
2. Copy `content/gms/_example.md` to `content/gms/dungeon-joe.md`. Change the name, and write the page. The avatar line should be `images/gms/dungeon-joe.webp`.
3. Add one line to `content/gms/order.txt`:

```text
dungeon-joe
```

The order in that file is the order in the sidebar. Save all three, and refresh.

## 3. Add a campaign, a creation, or a social link

Paste these under the matching heading. Keep the heading words (`## Games`, `## Creations`, `## Socials`, `## Support`) or the page will show them as plain text instead of cards and buttons.

A campaign:

```markdown
### Mythic Bastionland | New Company Forming
- System: Mythic Bastionland
- When: Sat, 8:00 AM MYT
- Price: $15
- Status: Open seats
- Held on: [StartPlaying](https://startplaying.games/)

A sentence or two about the table.
```

`Status: Open seats` gets a coloured badge. `Status: Full` or `Status: Ended` fades the card. Any of those bullets can be left out.

A creation (a zine, an adventure, anything with a link). The picture and the description are optional. Leave out the pieces you don't have, including the extra `|`.

```markdown
- [While You Sleep](https://gm-manny.itch.io/while-you-sleep) | itch.io | images/creations/while-you-sleep-cover.webp
- [Fiddler In The Bush](https://gm-manny.itch.io/fiddler-in-the-bush) | itch.io | images/creations/fiddler-in-the-bush-cover.webp | A 2nd-level adventure for Shadowdark RPG.
```

A social link, and a support link:

```markdown
- [Instagram](https://www.instagram.com/christiangermaine/)
- [Stripe](https://book.stripe.com/9B600jblT26f3yY9CD4AU00) | Pay by card
```

The icon is picked from the address (Discord, StartPlaying, Instagram, X, Facebook, Bluesky, Mastodon, YouTube, Twitch, itch.io, DriveThruRPG, Patreon, Ko-fi, GitHub). Anything else gets a plain link icon.

Any other `##` heading, such as `## Systems I run`, is shown as normal text. Write whatever you like under it.

An empty heading is hidden. Fill it in and it appears.

## 4. Hide something, or remove a GM

Wrap the bit you want to hide in an HTML comment. It stays in the file, and it does not show on the site.

```markdown
<!--
- [Old game](https://example.com)
-->
```

To take a person off the site, delete their line in `content/gms/order.txt`. You can leave their file where it is.

## 5. Colours and fonts

The blue is `accent` in `content/site.json`. Change that one value, save, and refresh.

Fonts are at the top of `css/style.css`:

- `--font-display` is the wordmark, the names in the list, and the headings. It is IM Fell English.
- `--font-body` is everything you read. It is Newsreader, a stand-in for the serif in the Claude chat window.

If you meant the monospace from the Claude terminal, change the body line to this. The font file is already in the `fonts` folder, so this one line is the whole change:

```css
--font-body: "JetBrains Mono", ui-monospace, monospace;
```

The dark and light colours are the blocks under that, in the same file. New visitors start in dark mode. The button at the bottom of the list switches dark, light, and auto (auto follows the computer). The choice is remembered in the browser.

To make a brand new visit open in light mode, change `defaultTheme` in `content/site.json` to `light`, and change `data-theme="dark"` on the first line of `index.html` to `data-theme="light"`.

## 6. Preview on your computer

Open a terminal in this folder and run:

```bash
python -m http.server
```

Then open [http://localhost:8000](http://localhost:8000).

Use that address. Double-clicking `index.html` leaves the page empty, because the browser will not load the text files that way.

Stop the preview with Ctrl+C.

## 7. Publish

When the preview looks right, from this folder:

```bash
git add -A
git commit -m "Update the GM pages"
git push origin main
```

`main` is the live branch. Pushing it publishes the site. Give it a minute or two, then refresh [themannyverse.com](https://themannyverse.com). There is nothing to build.

Do not force-push. Do not delete the `.nojekyll` file. The custom domain is set in GitHub's Pages settings, not in a file in this folder. Leave that setting alone.

The old addresses `/games/` and `/art-zines/` send people back to the home page.

Visit counts still go to the existing GoatCounter site, code `manny`, from `goatcounter` in `content/site.json`. Delete that line to turn the counter off.

## 8. Pictures, and if something looks broken

Avatars: square, about 400 by 400 pixels. PNG, JPG, and WEBP all work. The file name has to match the `avatar:` line. `images/gms/manny.webp` is the path you write in the header, and the file has to sit at that path.

Creation covers: about 800 pixels on the long side is plenty. The two zine covers already on the site are 800 by 1131.

If a picture is missing, the list shows a circle with the person's initials instead of a broken image.

If a person is missing, or a section did not show up:

- The header needs a `name:` line, and both `---` lines.
- The slug in `order.txt`, the file name, and the picture name all have to match.
- A link needs both the `[words](address)` shape. An address with a space in it will not work.
- A campaign title is a `###` line, three hashes, under `## Games`.
- A hidden comment (`<!-- -->`) is doing what it should: that bit stays off the page.
- Press F12, open Console, and read the red line. It names the file and what is wrong with it. One bad file does not take down the others.
