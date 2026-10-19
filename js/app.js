/* Renders the GM directory. Edit content/gms, not this file. */
(function () {
  "use strict"

  var THEME_KEY = "mv-theme"
  var THEMES = ["dark", "light", "auto"]
  var renderToken = 0
  var site = null
  var gms = []
  var defaultDescription = ""

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    })
  }

  function safeUrl(url) {
    var value = String(url || "").trim()
    if (/^https?:\/\//i.test(value)) return value
    if (/^mailto:/i.test(value)) return value
    if (/^[A-Za-z0-9._~/-]+$/.test(value) && value.indexOf("..") === -1) return value
    return ""
  }

  function parseFront(text) {
    var match = String(text).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
    if (!match) throw new Error("missing header")
    var meta = {}
    var lines = match[1].split(/\r?\n/)
    for (var i = 0; i < lines.length; i++) {
      if (!lines[i].trim()) continue
      var row = lines[i].match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
      if (!row) throw new Error('bad header line "' + lines[i].trim() + '"')
      meta[row[1]] = row[2].trim()
    }
    if (!meta.name) throw new Error('missing "name" in header')
    return { meta: meta, body: text.slice(match[0].length) }
  }

  function stripComments(text) {
    return String(text).replace(/<!--[\s\S]*?-->/g, "")
  }

  function splitBody(body) {
    var clean = stripComments(body).replace(/^\uFEFF/, "")
    var lines = clean.split(/\r?\n/)
    var pre = []
    var i = 0
    while (i < lines.length && !/^##\s+/.test(lines[i])) {
      pre.push(lines[i])
      i++
    }
    var lead = pre.join("\n").trim()
    var paragraphs = lead ? lead.split(/\n\s*\n/) : []
    var sections = []
    while (i < lines.length) {
      var heading = lines[i].replace(/^##\s+/, "").trim()
      i++
      var buf = []
      while (i < lines.length && !/^##\s+/.test(lines[i])) {
        buf.push(lines[i])
        i++
      }
      var content = buf.join("\n").trim()
      if (heading && content) sections.push({ heading: heading, content: content })
    }
    return { tagline: paragraphs[0] ? paragraphs[0].trim() : "", extra: paragraphs.slice(1).join("\n\n"), sections: sections }
  }

  function sectionKind(heading) {
    var key = heading.trim().toLowerCase()
    if (key === "about" || key === "contact" || key === "socials" || key === "games" || key === "creations" || key === "support") return key
    return "markdown"
  }

  function listLines(content) {
    return content.split(/\r?\n/).map(function (line) { return line.trim() }).filter(function (line) {
      return /^[-*]\s+/.test(line)
    })
  }

  function parseLinkItem(line) {
    var match = String(line).trim().match(/^[-*]\s+\[([^\]]*)\]\(([^)\s]+)\)\s*(.*)$/)
    if (!match) return null
    var rest = match[3].trim().replace(/^\|\s*/, "")
    var parts = rest ? rest.split("|").map(function (part) { return part.trim() }) : []
    return { title: match[1].trim(), url: match[2].trim(), parts: parts }
  }

  function canonicalLabel(label) {
    var key = label.toLowerCase()
    var map = { system: "System", when: "When", price: "Price", status: "Status", "held on": "Held on" }
    return map[key] || label
  }

  function parseGames(content) {
    var chunks = String(content).split(/\n(?=### )/)
    var cards = []
    for (var i = 0; i < chunks.length; i++) {
      var chunk = chunks[i].trim()
      if (chunk.indexOf("### ") !== 0) continue
      var lines = chunk.split(/\r?\n/)
      var title = lines[0].replace(/^###\s+/, "").trim()
      var stats = []
      var prose = []
      var seenProse = false
      for (var n = 1; n < lines.length; n++) {
        var bullet = lines[n].match(/^[-*]\s+(System|When|Price|Status|Held on):\s*(.*)$/i)
        if (bullet && !seenProse) {
          stats.push({ label: canonicalLabel(bullet[1]), value: bullet[2].trim() })
        } else if (lines[n].trim()) {
          seenProse = true
          prose.push(lines[n])
        }
      }
      if (title) cards.push({ title: title, stats: stats, prose: prose.join("\n").trim() })
    }
    return cards
  }

  function statusMode(value) {
    var text = String(value || "").toLowerCase()
    if (/\b(full|ended)\b/.test(text)) return "dim"
    if (/\bopen\b/.test(text)) return "open"
    return "plain"
  }

  function inlineLink(value) {
    var match = String(value).match(/\[([^\]]*)\]\(([^)\s]+)\)/)
    if (!match) return { text: value, url: "" }
    return { text: match[1], url: match[2] }
  }

  function monogram(name) {
    var words = String(name || "").trim().split(/\s+/).filter(Boolean)
    if (!words.length) return "M"
    if (words[0].toLowerCase() === "the" && words[1]) return words[1].charAt(0).toUpperCase()
    return words[0].charAt(0).toUpperCase()
  }

  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean)
    if (!parts.length) return "?"
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
  }

  function hostOf(url) {
    try {
      return new URL(url, "https://themannyverse.com").hostname.toLowerCase().replace(/^www\./, "")
    } catch (err) {
      return ""
    }
  }

  function hostIs(host, domain) {
    return host === domain || host.slice(-(domain.length + 1)) === "." + domain
  }

  function iconKey(url, label) {
    var host = hostOf(url)
    var name = String(label || "").trim().toLowerCase()
    if (hostIs(host, "discord.gg") || hostIs(host, "discord.com")) return "discord"
    if (hostIs(host, "startplaying.games")) return "dice"
    if (hostIs(host, "instagram.com")) return "instagram"
    if (host === "x.com" || hostIs(host, "x.com") || hostIs(host, "twitter.com")) return "x"
    if (hostIs(host, "facebook.com") || hostIs(host, "fb.com") || hostIs(host, "fb.me")) return "facebook"
    if (hostIs(host, "bsky.app")) return "bluesky"
    if (host.indexOf("mastodon") !== -1 || name === "mastodon" || hostIs(host, "mas.to") || hostIs(host, "mstdn.social") || hostIs(host, "fosstodon.org") || hostIs(host, "hachyderm.io")) return "mastodon"
    if (hostIs(host, "youtube.com") || hostIs(host, "youtu.be")) return "youtube"
    if (hostIs(host, "twitch.tv")) return "twitch"
    if (hostIs(host, "itch.io")) return "itch"
    if (hostIs(host, "drivethrurpg.com")) return "book"
    if (hostIs(host, "patreon.com")) return "patreon"
    if (hostIs(host, "ko-fi.com")) return "kofi"
    if (hostIs(host, "github.com")) return "github"
    return "link"
  }

  function svg(inner) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + inner + "</svg>"
  }

  function icon(name) {
    var s = 'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"'
    var paths = {
      link: '<path ' + s + ' d="M10 13a5 5 0 0 0 7.07.07l1.77-1.77a5 5 0 0 0-7.07-7.07L10.7 5.3"/><path ' + s + ' d="M14 11a5 5 0 0 0-7.07-.07L5.16 12.7a5 5 0 0 0 7.07 7.07l1.06-1.06"/>',
      x: '<path ' + s + ' d="M6 6l12 12M18 6 6 18"/>',
      instagram: '<rect ' + s + ' x="4" y="4" width="16" height="16" rx="5"/><circle ' + s + ' cx="12" cy="12" r="3.4"/><circle cx="17.4" cy="6.6" r="0.9" fill="currentColor"/>',
      youtube: '<rect ' + s + ' x="3" y="6.5" width="18" height="11" rx="3"/><path d="M11 9.5v5l4.2-2.5L11 9.5Z" fill="currentColor"/>',
      github: '<circle ' + s + ' cx="6" cy="6" r="2.1"/><circle ' + s + ' cx="6" cy="18" r="2.1"/><circle ' + s + ' cx="18" cy="12" r="2.1"/><path ' + s + ' d="M6 8.1v7.8M8.1 6H13a5 5 0 0 1 5 5v0"/>',
      dice: '<rect ' + s + ' x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.05" fill="currentColor"/><circle cx="15" cy="9" r="1.05" fill="currentColor"/><circle cx="9" cy="15" r="1.05" fill="currentColor"/><circle cx="15" cy="15" r="1.05" fill="currentColor"/>',
      discord: '<path ' + s + ' d="M7.2 8.2c1.7-.9 3.4-1.3 4.8-1.3s3.1.4 4.8 1.3l.5 5.8c-1.3.9-2.8 1.5-5.3 1.5s-4-.6-5.3-1.5l.5-5.8Z"/><circle cx="9.5" cy="12" r="0.9" fill="currentColor"/><circle cx="14.5" cy="12" r="0.9" fill="currentColor"/>',
      facebook: '<path d="M14 8.2h2.1V5.2H14c-2.2 0-3.8 1.7-3.8 3.9v1.7H8v2.8h2.2V20h3V13.6h2.3l.7-2.8H13.2V9.3c0-.7.4-1.1.8-1.1Z" fill="currentColor"/>',
      bluesky: '<path ' + s + ' d="M6.8 8.2c1.6 2.2 3.2 4.6 5.2 6.6 2-2 3.6-4.4 5.2-6.6 1 2.3 1.3 4.6.2 7.1-1 2.2-3.2 3.2-5.4 2.1-2.2 1.1-4.4.1-5.4-2.1-1.1-2.5-.8-4.8.2-7.1Z"/>',
      mastodon: '<path ' + s + ' d="M6.5 7.5h11V14c0 3.1-2.1 4.6-5.2 4.6h-.4c-1.6 0-2.7-.4-3.6-1.1"/><path ' + s + ' d="M9 11.2V8.4M12 11.2V8.4M15 11.2V8.4"/>',
      twitch: '<path ' + s + ' d="M5.5 5h12.2v8.6L14.5 17H11l-2 2H8v-2H5.5V5Z"/><path ' + s + ' d="M10 8.2v4.2M14 8.2v4.2"/>',
      itch: '<rect ' + s + ' x="4" y="6" width="16" height="12" rx="3"/><path ' + s + ' d="M8 12.2c1 .9 2.3 1.3 4 1.3s3-.4 4-1.3"/>',
      book: '<path ' + s + ' d="M5 6h6.2A2.3 2.3 0 0 1 13.5 8.3V19H7.2A2.2 2.2 0 0 0 5 16.8V6Z"/><path ' + s + ' d="M13.5 8.3A2.3 2.3 0 0 1 15.8 6H19v11.2A2.3 2.3 0 0 1 16.7 19H13.5"/>',
      patreon: '<circle ' + s + ' cx="12" cy="12" r="6.2"/>',
      kofi: '<path ' + s + ' d="M6 9h9.5v3.2a3.8 3.8 0 0 1-3.8 3.8H9.8A3.8 3.8 0 0 1 6 12.2V9Z"/><path ' + s + ' d="M15.5 10.2H17a2 2 0 0 1 0 4h-1.5"/><path ' + s + ' d="M8 19.2h6"/>'
    }
    return svg(paths[name] || paths.link)
  }

  function hueDistance(a, b) {
    var d = Math.abs(a - b) % 360
    return Math.min(d, 360 - d)
  }

  function nextHue(prev) {
    if (prev === null || isNaN(prev)) return Math.floor(Math.random() * 360)
    var hue = 0
    for (var i = 0; i < 12; i++) {
      hue = Math.floor(Math.random() * 360)
      if (hueDistance(hue, prev) >= 60) return hue
    }
    return (prev + 120) % 360
  }

  function hslToRgb(h, s, l) {
    s /= 100
    l /= 100
    var c = (1 - Math.abs(2 * l - 1)) * s
    var hp = h / 60
    var x = c * (1 - Math.abs((hp % 2) - 1))
    var r = 0
    var g = 0
    var b = 0
    if (hp < 1) { r = c; g = x }
    else if (hp < 2) { r = x; g = c }
    else if (hp < 3) { g = c; b = x }
    else if (hp < 4) { g = x; b = c }
    else if (hp < 5) { r = x; b = c }
    else { r = c; b = x }
    var m = l - c / 2
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
  }

  function channel(c) {
    c /= 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }

  function lum(rgb) {
    return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2])
  }

  function contrast(a, b) {
    var hi = Math.max(lum(a), lum(b))
    var lo = Math.min(lum(a), lum(b))
    return (hi + 0.05) / (lo + 0.05)
  }

  function glowText(hue, lightTheme) {
    var bg = lightTheme ? [255, 255, 255] : [0, 0, 0]
    var pill = lightTheme ? [231, 232, 233] : [23, 23, 24]
    var start = lightTheme ? 42 : 60
    var end = lightTheme ? 16 : 84
    var step = lightTheme ? -1 : 1
    for (var L = start; lightTheme ? L >= end : L <= end; L += step) {
      var rgb = hslToRgb(hue, 100, L)
      if (contrast(rgb, bg) >= 4.5 && contrast(rgb, pill) >= 4.5) return "hsl(" + hue + " 100% " + L + "%)"
    }
    return "hsl(" + hue + " 100% " + end + "%)"
  }

  function markdownToHtml(md) {
    var parser = globalThis.marked
    if (!parser || typeof parser.parse !== "function") return "<p>" + esc(md) + "</p>"
    return parser.parse(md)
  }

  function plainText(md) {
    return String(md || "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`>#]/g, "").replace(/\s+/g, " ").trim()
  }

  function externalAnchor(href, className, inner) {
    var url = safeUrl(href)
    if (!url) return ""
    var blank = /^https?:\/\//i.test(url)
    var attrs = 'href="' + esc(url) + '"'
    if (blank) attrs += ' target="_blank" rel="noopener noreferrer"'
    return '<a class="' + className + '" ' + attrs + ">" + inner + "</a>"
  }

  function measureImage(src) {
    if (typeof Image === "undefined") return Promise.resolve(null)
    return new Promise(function (resolve) {
      var img = new Image()
      img.onload = function () { resolve({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 }) }
      img.onerror = function () { resolve(null) }
      img.src = src
    })
  }

  async function linkButtons(items, withImage) {
    var html = '<ul class="linktree">'
    for (var i = 0; i < items.length; i++) {
      var item = items[i]
      var note = withImage ? item.parts.slice(2).join(" | ") : item.parts.filter(Boolean).join(" | ")
      var platform = withImage ? (item.parts[0] || "") : ""
      var image = withImage ? safeUrl(item.parts[1] || "") : ""
      var img = ""
      if (image) {
        var size = await measureImage(image)
        if (size) {
          img = '<img src="' + esc(image) + '" alt="' + esc(item.title) + '" width="' + size.w + '" height="' + size.h + '" loading="lazy">'
        }
      }
      var copy = '<span class="linkbtn-copy"><span class="linkbtn-title">' + esc(item.title) + "</span>"
      if (platform) copy += '<span class="linkbtn-platform">' + esc(platform) + "</span>"
      if (note) copy += '<span class="linkbtn-note">' + esc(note) + "</span>"
      copy += "</span>"
      var klass = "linkbtn" + (img ? "" : " no-img")
      html += "<li>" + externalAnchor(item.url, klass, img + copy) + "</li>"
    }
    return html + "</ul>"
  }

  function reportLine(file, line) {
    console.error(file + ': could not read the line "' + line + '"')
  }

  async function sectionHtml(section, file) {
    var kind = sectionKind(section.heading)
    var heading = "<h2>" + esc(section.heading) + "</h2>"
    if (kind === "about" || kind === "markdown") {
      return "<section>" + heading + '<div class="prose">' + markdownToHtml(section.content) + "</div></section>"
    }
    if (kind === "contact" || kind === "socials") {
      var lines = listLines(section.content)
      var links = []
      for (var i = 0; i < lines.length; i++) {
        var item = parseLinkItem(lines[i])
        if (!item || !item.title || !safeUrl(item.url)) {
          reportLine(file, lines[i])
          continue
        }
        links.push(item)
      }
      if (!links.length) return ""
      if (kind === "contact") {
        var contact = '<ul class="contact">'
        for (var c = 0; c < links.length; c++) {
          contact += "<li>" + externalAnchor(links[c].url, "btn", esc(links[c].title)) + "</li>"
        }
        return "<section>" + heading + contact + "</ul></section>"
      }
      var social = '<ul class="socials">'
      for (var s = 0; s < links.length; s++) {
        var key = iconKey(links[s].url, links[s].title)
        social += "<li>" + externalAnchor(links[s].url, "social", icon(key) + "<span>" + esc(links[s].title) + "</span>") + "</li>"
      }
      return "<section>" + heading + social + "</ul></section>"
    }
    if (kind === "games") {
      var cards = parseGames(section.content)
      if (!cards.length) return ""
      var games = '<div class="games">'
      for (var g = 0; g < cards.length; g++) {
        var card = cards[g]
        var dim = false
        var body = ""
        var held = ""
        for (var st = 0; st < card.stats.length; st++) {
          var stat = card.stats[st]
          if (stat.label === "Held on") {
            var heldLink = inlineLink(stat.value)
            var heldUrl = safeUrl(heldLink.url)
            if (heldUrl) held = externalAnchor(heldUrl, "btn btn-accent", esc(heldLink.text || "Open"))
            else if (stat.value) body += '<div class="stat"><dt>Held on</dt><dd>' + esc(stat.value) + "</dd></div>"
            continue
          }
          if (stat.label === "Status") {
            var mode = statusMode(stat.value)
            if (mode === "dim") dim = true
            var badge = mode === "open" ? "badge badge-open" : "badge"
            body += '<div class="stat"><dt>Status</dt><dd><span class="' + badge + '">' + esc(stat.value) + "</span></dd></div>"
            continue
          }
          body += '<div class="stat"><dt>' + esc(stat.label) + "</dt><dd>" + esc(stat.value) + "</dd></div>"
        }
        games += '<article class="game' + (dim ? " is-dim" : "") + '"><h3>' + esc(card.title) + "</h3>"
        if (body) games += "<dl>" + body + "</dl>"
        if (held) games += held
        if (card.prose) games += '<div class="prose">' + markdownToHtml(card.prose) + "</div>"
        games += "</article>"
      }
      return "<section>" + heading + games + "</div></section>"
    }
    var rows = []
    var rawLines = listLines(section.content)
    for (var r = 0; r < rawLines.length; r++) {
      var parsed = parseLinkItem(rawLines[r])
      if (!parsed || !parsed.title || !safeUrl(parsed.url)) {
        reportLine(file, rawLines[r])
        continue
      }
      rows.push(parsed)
    }
    if (!rows.length) return ""
    var buttons = await linkButtons(rows, kind === "creations")
    return "<section>" + heading + buttons + "</section>"
  }

  async function panelHtml(gm) {
    var parsed = splitBody(gm.body)
    var html = '<article class="panel"><header class="gm-head"><h1>' + esc(gm.meta.name) + "</h1>"
    if (parsed.tagline) html += '<p class="tagline">' + esc(plainText(parsed.tagline)) + "</p>"
    html += "</header>"
    if (parsed.extra) html += '<div class="prose">' + markdownToHtml(parsed.extra) + "</div>"
    for (var i = 0; i < parsed.sections.length; i++) {
      html += await sectionHtml(parsed.sections[i], gm.file)
    }
    return html + "</article>"
  }

  function notFoundHtml(first) {
    var back = first
      ? '<p><a class="btn" href="#/' + encodeURIComponent(first.slug) + '">Back to ' + esc(first.meta.name) + "</a></p>"
      : ""
    return '<article class="panel"><h1>GM not found</h1><p>Nothing is listed under that name.</p>' + back + "</article>"
  }

  function clean(html) {
    var purify = globalThis.DOMPurify
    if (!purify || typeof purify.sanitize !== "function") return html
    return purify.sanitize(html, {
      USE_PROFILES: { html: true, svg: true },
      ADD_ATTR: ["target", "rel", "loading"]
    })
  }

  function dressLinks(root) {
    var anchors = root.querySelectorAll("a[href]")
    for (var i = 0; i < anchors.length; i++) {
      var href = anchors[i].getAttribute("href") || ""
      if (/^https?:\/\//i.test(href)) {
        anchors[i].target = "_blank"
        anchors[i].rel = "noopener noreferrer"
      }
    }
    var images = root.querySelectorAll("img")
    for (var n = 0; n < images.length; n++) {
      var img = images[n]
      img.loading = "lazy"
      if (!img.getAttribute("alt")) img.alt = "Image"
      var apply = function (node) {
        if (!node.naturalWidth) return
        if (!node.getAttribute("width")) node.width = node.naturalWidth
        if (!node.getAttribute("height")) node.height = node.naturalHeight
      }
      if (img.complete) apply(img)
      else img.addEventListener("load", function () { apply(this) })
    }
  }

  function isLightTheme() {
    var theme = document.documentElement.getAttribute("data-theme")
    if (theme === "light") return true
    if (theme === "dark") return false
    return window.matchMedia("(prefers-color-scheme: light)").matches
  }

  function paintGlow(el) {
    if (!el.dataset.hue) {
      el.style.removeProperty("--glow")
      el.style.removeProperty("--glow-text")
      return
    }
    var hue = Number(el.dataset.hue)
    el.style.setProperty("--glow", "hsl(" + hue + " 100% 60%)")
    el.style.setProperty("--glow-text", glowText(hue, isLightTheme()))
  }

  function rollGlow(el) {
    var prev = el.dataset.hue ? Number(el.dataset.hue) : null
    el.dataset.hue = String(nextHue(prev))
    paintGlow(el)
    el.classList.add("is-hot")
  }

  function bindGlow(el) {
    el.addEventListener("mouseenter", function () { rollGlow(el) })
    el.addEventListener("mouseleave", function () { el.classList.remove("is-hot") })
    el.addEventListener("focus", function () {
      if (el.matches(":focus-visible")) rollGlow(el)
    })
    el.addEventListener("blur", function () { el.classList.remove("is-hot") })
    el.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "touch") rollGlow(el)
    })
  }

  function initialsEl(name) {
    var span = document.createElement("span")
    span.className = "initials"
    span.textContent = initials(name)
    span.setAttribute("role", "img")
    span.setAttribute("aria-label", name)
    return span
  }

  function renderSidebar() {
    var list = document.getElementById("gm-list")
    list.innerHTML = ""
    for (var i = 0; i < gms.length; i++) {
      var gm = gms[i]
      var li = document.createElement("li")
      var link = document.createElement("a")
      link.className = "gm"
      link.href = "#/" + encodeURIComponent(gm.slug)
      link.dataset.slug = gm.slug
      link.title = gm.meta.name
      link.setAttribute("aria-label", gm.meta.name)
      var fallback = initialsEl(gm.meta.name)
      link.appendChild(fallback)
      var src = safeUrl(gm.meta.avatar || "")
      if (src) {
        var probe = new Image()
        probe.onload = function () {
          var img = document.createElement("img")
          img.className = "avatar"
          img.alt = gm.meta.name
          img.width = 44
          img.height = 44
          img.src = src
          fallback.replaceWith(img)
        }
        probe.src = src
      }
      var name = document.createElement("span")
      name.className = "gm-name"
      name.textContent = gm.meta.name
      link.appendChild(name)
      bindGlow(link)
      li.appendChild(link)
      list.appendChild(li)
    }
  }

  function syncCurrent(slug) {
    var links = document.querySelectorAll(".gm")
    for (var i = 0; i < links.length; i++) {
      var on = links[i].dataset.slug === slug
      links[i].classList.toggle("is-selected", on)
      if (on) links[i].setAttribute("aria-current", "page")
      else links[i].removeAttribute("aria-current")
    }
  }

  function setDescription(text) {
    var el = document.querySelector('meta[name="description"]')
    if (el) el.setAttribute("content", text || defaultDescription)
  }

  async function renderMain(slug) {
    var token = ++renderToken
    var gm = null
    for (var i = 0; i < gms.length; i++) if (gms[i].slug === slug) gm = gms[i]
    var main = document.getElementById("main")
    var name = (site && site.siteName) || "The Mannyverse"
    var html
    if (!gm) {
      document.title = "GM not found · " + name
      setDescription(defaultDescription)
      html = notFoundHtml(gms[0])
    } else {
      var parsed = splitBody(gm.body)
      document.title = gm.meta.name + " · " + name
      setDescription(plainText(parsed.tagline) || defaultDescription)
      html = await panelHtml(gm)
    }
    if (token !== renderToken) return
    main.innerHTML = clean(html)
    dressLinks(main)
  }

  function slugFromHash() {
    var match = location.hash.match(/^#\/([^/?#]+)/)
    return match ? decodeURIComponent(match[1]) : ""
  }

  function show(slug) {
    syncCurrent(slug)
    renderMain(slug)
  }

  function themeLabel(theme) {
    if (theme === "light") return "Light"
    if (theme === "auto") return "Auto"
    return "Dark"
  }

  function storedTheme() {
    try {
      var value = localStorage.getItem(THEME_KEY)
      if (THEMES.indexOf(value) !== -1) return value
    } catch (err) {}
    return ""
  }

  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme)
    if (persist) {
      try { localStorage.setItem(THEME_KEY, theme) } catch (err) {}
    }
    var button = document.getElementById("theme-toggle")
    var label = themeLabel(theme)
    if (button) {
      button.textContent = label
      button.setAttribute("aria-label", "Theme: " + label + ". Switch theme.")
    }
    var color = document.querySelector('meta[name="theme-color"]')
    if (color) color.setAttribute("content", isLightTheme() ? "#ffffff" : "#000000")
    var rows = document.querySelectorAll(".gm")
    for (var i = 0; i < rows.length; i++) paintGlow(rows[i])
  }

  function bindTheme(defaultTheme) {
    var saved = storedTheme()
    var theme = saved || (THEMES.indexOf(defaultTheme) !== -1 ? defaultTheme : "dark")
    applyTheme(theme, false)
    var button = document.getElementById("theme-toggle")
    button.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme") || "dark"
      var next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length]
      applyTheme(next, true)
    })
    window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", function () {
      if (document.documentElement.getAttribute("data-theme") === "auto") applyTheme("auto", false)
    })
  }

  function bindKeys() {
    var list = document.getElementById("gm-list")
    list.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
      var links = Array.prototype.slice.call(list.querySelectorAll(".gm"))
      var index = links.indexOf(document.activeElement)
      if (index === -1) return
      var next = event.key === "ArrowDown" ? links[index + 1] : links[index - 1]
      if (!next) return
      event.preventDefault()
      next.focus()
    })
  }

  function renderFooter() {
    var host = document.getElementById("foot-links")
    host.innerHTML = ""
    var links = (site && site.footerLinks) || []
    for (var i = 0; i < links.length; i++) {
      var url = safeUrl(links[i].url)
      if (!url || !links[i].label) continue
      var a = document.createElement("a")
      a.className = "foot-link"
      a.href = url
      a.title = links[i].label
      if (/^https?:\/\//i.test(url)) {
        a.target = "_blank"
        a.rel = "noopener noreferrer"
      }
      if (iconKey(url, links[i].label) === "discord") {
        var holder = document.createElement("span")
        holder.innerHTML = clean(icon("discord"))
        if (holder.firstChild) a.appendChild(holder.firstChild)
      }
      var span = document.createElement("span")
      span.textContent = links[i].label
      a.appendChild(span)
      host.appendChild(a)
    }
  }

  function mountCounter(code) {
    if (!code || !/^[a-z0-9-]+$/.test(code)) return
    if (document.querySelector("script[data-goatcounter]")) return
    var script = document.createElement("script")
    script.async = true
    script.src = "//gc.zgo.at/count.js"
    script.dataset.goatcounter = "https://" + code + ".goatcounter.com/count"
    document.body.appendChild(script)
  }

  function safeColor(value) {
    return /^#[0-9a-fA-F]{6}$/.test(value || "") ? value : ""
  }

  async function loadSite() {
    var fallback = { siteName: "The Mannyverse", accent: "#1D9BF0", defaultTheme: "dark", footerLinks: [], goatcounter: "" }
    try {
      var res = await fetch("content/site.json", { cache: "no-store" })
      if (!res.ok) throw new Error("could not load (" + res.status + ")")
      var data = await res.json()
      return {
        siteName: data.siteName || fallback.siteName,
        accent: data.accent || fallback.accent,
        defaultTheme: data.defaultTheme || fallback.defaultTheme,
        footerLinks: Array.isArray(data.footerLinks) ? data.footerLinks : [],
        goatcounter: data.goatcounter || ""
      }
    } catch (err) {
      console.error("content/site.json: " + err.message)
      return fallback
    }
  }

  async function loadOrder() {
    var file = "content/gms/order.txt"
    var res = await fetch(file, { cache: "no-store" })
    if (!res.ok) throw new Error(file + ": could not load (" + res.status + ")")
    var text = await res.text()
    return text.split(/\r?\n/).map(function (line) { return line.trim() }).filter(function (line) {
      if (!line || line.charAt(0) === "#") return false
      if (!/^[A-Za-z0-9-]+$/.test(line)) {
        console.error(file + ': skipped "' + line + '" (use letters, numbers, and dashes)')
        return false
      }
      return true
    })
  }

  async function loadGm(slug) {
    var file = "content/gms/" + slug + ".md"
    try {
      var res = await fetch(file, { cache: "no-store" })
      if (!res.ok) throw new Error("could not load (" + res.status + ")")
      var parsed = parseFront(await res.text())
      return { slug: slug, file: file, meta: parsed.meta, body: parsed.body }
    } catch (err) {
      console.error(file + ": " + err.message)
      return null
    }
  }

  function showFatal(message) {
    var main = document.getElementById("main")
    if (main) main.innerHTML = '<article class="panel"><h1>The Mannyverse</h1><p>' + esc(message) + "</p></article>"
  }

  async function start() {
    var desc = document.querySelector('meta[name="description"]')
    defaultDescription = desc ? desc.getAttribute("content") : ""
    if (globalThis.marked && globalThis.marked.use) globalThis.marked.use({ gfm: true, breaks: true })
    site = await loadSite()
    var accent = safeColor(site.accent)
    if (accent) document.documentElement.style.setProperty("--accent", accent)
    document.getElementById("mark-long").textContent = site.siteName
    document.getElementById("mark-short").textContent = monogram(site.siteName)
    bindTheme(site.defaultTheme)
    renderFooter()
    mountCounter(site.goatcounter)
    bindKeys()
    var slugs = await loadOrder()
    var loaded = await Promise.all(slugs.map(loadGm))
    gms = loaded.filter(Boolean)
    renderSidebar()
    if (!gms.length) {
      showFatal("None of the GM files could be read. The console names the file that failed.")
      return
    }
    var word = document.getElementById("wordmark")
    word.setAttribute("href", "#/" + encodeURIComponent(gms[0].slug))
    var slug = slugFromHash()
    if (!slug) {
      history.replaceState(null, "", "#/" + encodeURIComponent(gms[0].slug))
      slug = gms[0].slug
    }
    window.addEventListener("hashchange", function () { show(slugFromHash()) })
    show(slug)
  }

  if (typeof document !== "undefined") {
    start().catch(function (err) {
      console.error(err)
      showFatal("The page couldn't load the GM list. The console has the details.")
    })
  }

  var api = {
    parseFront: parseFront,
    splitBody: splitBody,
    parseGames: parseGames,
    parseLinkItem: parseLinkItem,
    iconKey: iconKey,
    nextHue: nextHue,
    hueDistance: hueDistance,
    glowText: glowText,
    hslToRgb: hslToRgb,
    contrast: contrast,
    statusMode: statusMode,
    initials: initials,
    safeUrl: safeUrl,
    panelHtml: panelHtml,
    plainText: plainText
  }

  if (typeof module !== "undefined" && module.exports) module.exports = api
})()
