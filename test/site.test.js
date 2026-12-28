const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")

const root = path.join(__dirname, "..")

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8")
}

function exists(rel) {
  const clean = rel.replace(/^\//, "").split("?")[0]
  return fs.existsSync(path.join(root, clean))
}

function isSafeUrl(url) {
  return (
    url.startsWith("https://") ||
    url.startsWith("mailto:") ||
    url.startsWith("/")
  )
}

test("content/links.json is valid and uses safe URLs", () => {
  const manifest = JSON.parse(read("content/links.json"))
  assert.ok(manifest.site?.title, "missing site.title")
  assert.ok(Array.isArray(manifest.navLinks) && manifest.navLinks.length > 0)
  assert.ok(Array.isArray(manifest.droppedLinks))

  for (const link of manifest.navLinks) {
    assert.ok(link.id, "navLink missing id")
    assert.ok(link.label, `${link.id} missing label`)
    assert.ok(isSafeUrl(link.url), `${link.id} unsafe url: ${link.url}`)
    assert.ok(exists(link.image), `${link.id} missing image: ${link.image}`)
    assert.ok(Number.isInteger(link.width) && link.width > 0)
    assert.ok(Number.isInteger(link.height) && link.height > 0)
    for (const s of link.srcset || []) {
      assert.ok(exists(s.src), `${link.id} missing srcset image: ${s.src}`)
    }
  }

  for (const slot of [manifest.wordmark, manifest.artwork.creature, manifest.artwork.skull, manifest.artwork.hand]) {
    assert.ok(exists(slot.image), `missing artwork image: ${slot.image}`)
    for (const s of slot.srcset || []) {
      assert.ok(exists(s.src), `missing artwork srcset image: ${s.src}`)
    }
  }

  const seq = manifest.animations?.communityHoverSequence || []
  assert.deepEqual(
    seq.map((item) => item.id),
    ["arrow-anim-1", "arrow-anim-2", "arrow-anim-3", "arrow-anim-4", "eyes-white-skull"]
  )
  for (const item of seq) {
    assert.ok(exists(item.image), `missing animation image: ${item.image}`)
  }
  const d20 = manifest.animations?.d20Eye
  assert.ok(d20, "missing animations.d20Eye in content/links.json")
  assert.equal(d20.sides, 20)
  assert.ok(exists(d20.idleAsset), `missing D20 idle asset: ${d20.idleAsset}`)
  for (let n = 1; n <= 20; n++) {
    assert.ok(exists(`${d20.assetDir}/${n}.webp`), `missing D20 asset: ${d20.assetDir}/${n}.webp`)
  }
})

test("D20 eye roller stays within 1..20, uses 3x steep slowdown, and distinguishes single digits", () => {
  const d20 = require("../js/d20-eye.js")
  assert.equal(d20.SIDES, 20)
  assert.equal(d20.STEP_DELAYS_MS.length, 16)
  const totalMs = d20.STEP_DELAYS_MS.reduce((sum, ms) => sum + ms, 0)
  assert.ok(totalMs >= 1950 && totalMs <= 2150, `expected ~2040ms (3x), got ${totalMs}ms`)
  for (let i = 1; i < d20.STEP_DELAYS_MS.length; i++) {
    assert.ok(d20.STEP_DELAYS_MS[i] >= d20.STEP_DELAYS_MS[i - 1], "delays must monotonically slow down")
  }
  assert.ok(d20.STEP_DELAYS_MS[0] <= 32, "roll must start very fast")
  assert.ok(d20.STEP_DELAYS_MS[d20.STEP_DELAYS_MS.length - 1] >= 400, "roll must brake steeply before landing")
  assert.equal(d20.isSingleDigit(1), true)
  assert.equal(d20.isSingleDigit(9), true)
  assert.equal(d20.isSingleDigit(10), false)
  assert.equal(d20.isSingleDigit(20), false)
  // Verify bounds with deterministic edge values
  assert.equal(d20.rollDie(() => 0), 1)
  assert.equal(d20.rollDie(() => 0.999999), 20)
  // Verify random rolls and sequence constraints
  for (let i = 0; i < 40; i++) {
    const seq = d20.pickRollSequence(d20.STEP_DELAYS_MS.length + 1)
    assert.equal(seq.length, 17)
    for (let j = 0; j < seq.length; j++) {
      assert.ok(Number.isInteger(seq[j]) && seq[j] >= 1 && seq[j] <= 20, `out of range: ${seq[j]}`)
      if (j > 0) assert.notEqual(seq[j], seq[j - 1], `duplicate adjacent frame: ${seq}`)
    }
  }
})

test("community hover animation steps forward and reverses cleanly", () => {
  const anim = require("../js/community-anim.js")
  assert.equal(anim.MAX_FRAME, 5)
  assert.equal(anim.nextFrame(0, 5), 1)
  assert.equal(anim.nextFrame(1, 5), 2)
  assert.equal(anim.nextFrame(2, 5), 3)
  assert.equal(anim.nextFrame(3, 5), 4)
  assert.equal(anim.nextFrame(4, 5), 5)
  assert.equal(anim.nextFrame(5, 5), 5)
  assert.equal(anim.nextFrame(5, 0), 4)
  assert.equal(anim.nextFrame(4, 0), 3)
  assert.equal(anim.nextFrame(3, 0), 2)
  assert.equal(anim.nextFrame(2, 0), 1)
  assert.equal(anim.nextFrame(1, 0), 0)
  assert.equal(anim.nextFrame(0, 0), 0)
})

test("index.html matches content/links.json and meets core accessibility checks", () => {
  const manifest = JSON.parse(read("content/links.json"))
  const html = read("index.html")

  assert.match(html, /<html lang="en">/, "missing lang attribute on html")
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1\.0">/)
  assert.match(html, /class="skip-link\b/)
  assert.doesNotMatch(html, /data-theme=/, "unexpected theme toggle left on index.html")
  assert.doesNotMatch(html, /theme\.js/, "unexpected theme.js script left on index.html")

  const h1Matches = html.match(/<h1\b/g) || []
  assert.equal(h1Matches.length, 1, "index.html must contain exactly one <h1>")

  for (const link of manifest.navLinks) {
    assert.ok(html.includes(`href="${link.url}"`), `missing href in index.html: ${link.url}`)
    assert.ok(html.includes(`src="${link.image}`), `missing img src in index.html: ${link.image}`)
  }

  // Ensure the three clickable destinations appear in natural DOM order (Community -> TTRPGs -> Art on palm)
  const positions = manifest.navLinks.map((link) => html.indexOf(`href="${link.url}"`))
  assert.ok(positions.every((pos) => pos !== -1), "missing active link href in index.html")
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b), "nav link DOM order does not match content/links.json")
  assert.match(html, /class="community-unit"[\s\S]*class="community-img"[\s\S]*class="skull-img"/, "Community and white skull must share one unison link")
  assert.match(html, /class="hand-portal"[\s\S]*class="palm-link"[^>]*href="https:\/\/gm-manny\.itch\.io\/"/, "Art link must sit inside the hand-portal overlay")
  assert.match(html, /<link rel="stylesheet" href="css\/style\.css\?v=[^"]+">/, "css/style.css must include a ?v= cache-buster")
  assert.match(html, /<script src="js\/community-anim\.js\?v=[^"]+" defer><\/script>/, "community-anim.js must include a ?v= cache-buster")
  assert.match(html, /<script src="js\/d20-eye\.js\?v=[^"]+" defer><\/script>/, "d20-eye.js must include a ?v= cache-buster")
  assert.match(html, /class="d20-eye-roll"[^>]*src="assets\/eye-roll\.webp"/, "missing idle eye-roll.webp asset")
  assert.match(html, /<button[^>]*id="d20-eye"[^>]*aria-label="Roll a D20"/, "D20 eye must be an accessible button")
  assert.match(html, /id="d20-status"[^>]*aria-live="polite"/, "D20 eye must announce rolls politely")

  const animPositions = manifest.animations.communityHoverSequence.map((item) => html.indexOf(`src="${item.image}"`))
  assert.ok(animPositions.every((pos) => pos !== -1), "missing animation frame img in index.html")
  assert.deepEqual(animPositions, [...animPositions].sort((a, b) => a - b), "animation frame DOM order must match sequence")

  // Every <img> must have alt, width, and height
  const imgs = html.match(/<img\b[^>]*>/g) || []
  assert.ok(imgs.length >= 6, "expected wordmark, 3 links, creature, and hand images")
  for (const tag of imgs) {
    assert.match(tag, /\balt="[^"]*"/, `img missing alt attribute: ${tag}`)
    assert.match(tag, /\bwidth="\d+"/, `img missing width attribute: ${tag}`)
    assert.match(tag, /\bheight="\d+"/, `img missing height attribute: ${tag}`)
  }

  // Every referenced local src / srcset path exists on disk
  for (const match of html.matchAll(/\b(?:src|href)="(assets\/[^"]+)"/g)) {
    assert.ok(exists(match[1]), `broken asset reference in index.html: ${match[1]}`)
  }
  for (const match of html.matchAll(/\b(?:imagesrcset|srcset)="([^"]+)"/g)) {
    for (const part of match[1].split(",")) {
      const file = part.trim().split(/\s+/)[0]
      assert.ok(exists(file), `broken srcset asset in index.html: ${file}`)
    }
  }
})

test("404.html references valid assets and matches pure dark styling", () => {
  const html = read("404.html")
  assert.match(html, /<html lang="en">/)
  assert.equal((html.match(/<h1\b/g) || []).length, 1)
  assert.doesNotMatch(html, /theme\.js/)
  for (const match of html.matchAll(/\bsrc="(\/assets\/[^"]+)"/g)) {
    assert.ok(exists(match[1]), `broken asset reference in 404.html: ${match[1]}`)
  }
})

test("docs/dropped-links.md stays in sync with content/links.json", () => {
  const manifest = JSON.parse(read("content/links.json"))
  const log = read("docs/dropped-links.md")

  for (const entry of manifest.droppedLinks) {
    assert.ok(
      log.includes(entry.url),
      `dropped link missing from docs/dropped-links.md: ${entry.label} (${entry.url})`
    )
  }
})

test("official logo icons and web manifest are valid and present", () => {
  const manifestData = JSON.parse(read("site.webmanifest"))
  const links = JSON.parse(read("content/links.json"))
  assert.equal(manifestData.name, "The Mannyverse")
  assert.equal(manifestData.theme_color, "#000000")
  assert.equal(manifestData.background_color, "#000000")
  for (const icon of manifestData.icons) {
    assert.ok(exists(icon.src), `missing manifest icon: ${icon.src}`)
  }
  for (const iconPath of Object.values(links.site.icons || {})) {
    assert.ok(exists(iconPath), `missing site icon: ${iconPath}`)
  }
  assert.equal(exists("favicon.svg"), false, "old M favicon.svg should stay removed")
})

test("GitHub Pages safeguards remain intact", () => {
  assert.equal(exists("CNAME"), false, "do not add a CNAME file")
  assert.equal(exists(".nojekyll"), true, ".nojekyll must stay present")
  assert.equal(exists("games/index.html"), true)
  assert.equal(exists("art-zines/index.html"), true)
})
