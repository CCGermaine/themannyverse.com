const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")

globalThis.marked = require("../js/vendor/marked.min.js")
globalThis.marked.use({ gfm: true, breaks: true })
const gm = require("../js/app.js")

const root = path.join(__dirname, "..")

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8")
}

test("a GM file needs a name in the header", () => {
  assert.throws(() => gm.parseFront("---\navatar: images/gms/phil.webp\n---\n\nHi\n"), /missing "name" in header/)
  assert.throws(() => gm.parseFront("just words\n"), /missing header/)
})

test("comments hide a section and the tagline is the first paragraph", () => {
  const parsed = gm.splitBody(`
Hello there.

## About
<!-- secret bio -->

## Games
### Real game
- System: Shadowdark
`)
  assert.equal(parsed.tagline, "Hello there.")
  assert.equal(parsed.sections.length, 1)
  assert.equal(parsed.sections[0].heading, "Games")
})

test("Manny's panel stays his, and a stub stays empty", async () => {
  const manny = gm.parseFront(read("content/gms/manny.md"))
  const marshall = gm.parseFront(read("content/gms/marshall.md"))
  const mannyHtml = await gm.panelHtml({ file: "content/gms/manny.md", meta: manny.meta, body: manny.body })
  const marshallHtml = await gm.panelHtml({ file: "content/gms/marshall.md", meta: marshall.meta, body: marshall.body })
  assert.match(mannyHtml, /Professional GM, Artist, Nerd, Hubby\./)
  assert.match(mannyHtml, /Mythic Bastionland \| New Company Forming/)
  assert.match(mannyHtml, /badge-open/)
  assert.match(mannyHtml, /startplaying\.games\/adventure\/cmuii6bsh00fzl504ak9smaip/)
  assert.match(mannyHtml, /While You Sleep/)
  assert.match(mannyHtml, /Fiddler In The Bush/)
  assert.doesNotMatch(mannyHtml, /Marshall/)
  assert.match(marshallHtml, /<h1>Marshall<\/h1>/)
  assert.doesNotMatch(marshallHtml, /<h2>/)
  assert.doesNotMatch(marshallHtml, /Mythic Bastionland/)
  assert.doesNotMatch(marshallHtml, /example\.com/)
})

test("status words and link lines", () => {
  assert.equal(gm.statusMode("Open seats"), "open")
  assert.equal(gm.statusMode("Table full"), "dim")
  assert.equal(gm.statusMode("Ended"), "dim")
  assert.equal(gm.statusMode("2 to start"), "plain")
  const item = gm.parseLinkItem("- [Fiddler In The Bush](https://gm-manny.itch.io/fiddler-in-the-bush) | itch.io | images/creations/fiddler-in-the-bush-cover.webp | A 2nd-level adventure for Shadowdark RPG.")
  assert.equal(item.parts[0], "itch.io")
  assert.equal(item.parts[1], "images/creations/fiddler-in-the-bush-cover.webp")
  assert.match(item.parts[2], /2nd-level/)
  assert.equal(gm.safeUrl("javascript:alert(1)"), "")
  assert.equal(gm.safeUrl("mailto:"), "mailto:")
})

test("icons follow the domain", () => {
  assert.equal(gm.iconKey("https://discord.gg/w74xbPHEC4", "Discord"), "discord")
  assert.equal(gm.iconKey("https://startplaying.games/gm/manny", "StartPlaying"), "dice")
  assert.equal(gm.iconKey("https://x.com/ChristianCGer", "X"), "x")
  assert.equal(gm.iconKey("https://twitter.com/ChristianCGer", "X"), "x")
  assert.equal(gm.iconKey("https://gm-manny.itch.io/", "itch.io"), "itch")
  assert.equal(gm.iconKey("https://github.com/CCGermaine?tab=repositories", "GitHub"), "github")
  assert.equal(gm.iconKey("https://example.com", "Site"), "link")
  assert.equal(gm.initials("Dungeon Joe"), "DJ")
  assert.equal(gm.initials("Manny"), "M")
})

test("each new glow colour is far enough from the last, and the name stays readable", () => {
  let prev = 10
  for (let i = 0; i < 40; i++) {
    const next = gm.nextHue(prev)
    assert.ok(gm.hueDistance(next, prev) >= 60, `${next} too close to ${prev}`)
    prev = next
  }
  for (let hue = 0; hue < 360; hue++) {
    for (const light of [false, true]) {
      const color = gm.glowText(hue, light)
      const match = color.match(/hsl\((\d+) 100% (\d+)%\)/)
      assert.ok(match, color)
      const rgb = gm.hslToRgb(Number(match[1]), 100, Number(match[2]))
      const bg = light ? [255, 255, 255] : [0, 0, 0]
      const pill = light ? [231, 232, 233] : [23, 23, 24]
      assert.ok(gm.contrast(rgb, bg) >= 4.5, color + " on page")
      assert.ok(gm.contrast(rgb, pill) >= 4.5, color + " on pill")
    }
  }
})

test("sidebar order is the five GMs and there is no CNAME file", () => {
  const order = read("content/gms/order.txt").trim().split(/\n/)
  assert.deepEqual(order, ["manny", "marshall", "phil", "dungeon-joe", "dave"])
  assert.equal(fs.existsSync(path.join(root, "CNAME")), false)
})
