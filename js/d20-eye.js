/* Interactive D20 oracle inside the creature's right eyeball (viewer's right).
   - Shows assets/eye-roll.webp on page load until the first click (only returns on refresh).
   - Click triggers a ~2.05s (3x) roll: starts very fast with strong blur, slows gradually,
     and brakes steeply right before stopping razor-sharp on a random 1..20.
   - Single-digit numerals (1..9) carry data-digits="single" so CSS frames them cleanly
     inside the eyeball without touching the eyelid lines.
   - Nat 20 triggers a crisp monochrome pop; Nat 1 triggers a subtle shake.
   - Announces the landed value politely for screen readers. */
(function () {
  var SIDES = 20
  // 16 intervals -> 17 total frames (~2046ms, 3x the original 680ms) with steep final slowdown.
  var STEP_DELAYS_MS = [28, 30, 32, 36, 42, 48, 56, 66, 80, 98, 122, 155, 198, 255, 340, 460]
  var ASSET_BASE = "assets/d20/"

  function rollDie(randomFn) {
    if (typeof randomFn === "function") {
      return Math.floor(randomFn() * SIDES) + 1
    }
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      var buf = new Uint32Array(1)
      var limit = Math.floor(0x100000000 / SIDES) * SIDES
      do {
        crypto.getRandomValues(buf)
      } while (buf[0] >= limit)
      return (buf[0] % SIDES) + 1
    }
    return Math.floor(Math.random() * SIDES) + 1
  }

  function isSingleDigit(value) {
    return value >= 1 && value <= 9
  }

  function pickRollSequence(steps, finalValue, randomFn) {
    var count = steps || STEP_DELAYS_MS.length + 1
    var target = finalValue || rollDie(randomFn)
    var seq = []
    var prev = 0
    for (var i = 0; i < count - 1; i++) {
      var n = rollDie(randomFn)
      var guard = 0
      while ((n === prev || (i === count - 2 && n === target)) && guard < 10) {
        n = rollDie(randomFn)
        guard++
      }
      seq.push(n)
      prev = n
    }
    seq.push(target)
    return seq
  }

  function preloadNumerals() {
    if (typeof Image === "undefined") return
    for (var n = 1; n <= SIDES; n++) {
      var img = new Image()
      img.decoding = "async"
      img.src = ASSET_BASE + n + ".webp"
    }
  }

  function init() {
    var button = document.getElementById("d20-eye")
    var numeral = document.getElementById("d20-numeral")
    var announcer = document.getElementById("d20-status")
    if (!button || !numeral) return

    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    var rollTimer = null

    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(preloadNumerals, { timeout: 1500 })
    } else {
      setTimeout(preloadNumerals, 400)
    }

    function clearTimer() {
      if (rollTimer !== null) {
        clearTimeout(rollTimer)
        rollTimer = null
      }
    }

    function showNumeral(value, state, blurPx, jitterY) {
      numeral.src = ASSET_BASE + value + ".webp"
      numeral.alt = ""
      button.setAttribute("data-state", state)
      button.setAttribute("data-value", String(value))
      button.setAttribute("data-digits", isSingleDigit(value) ? "single" : "double")
      button.style.setProperty("--roll-blur", blurPx + "px")
      button.style.setProperty("--roll-jitter", jitterY + "px")
    }

    function announce(value) {
      if (!announcer) return
      if (value === 20) {
        announcer.textContent = "Rolled a natural 20!"
      } else if (value === 1) {
        announcer.textContent = "Rolled a natural 1."
      } else {
        announcer.textContent = "Rolled " + value + "."
      }
    }

    function triggerRoll() {
      clearTimer()
      button.removeAttribute("data-crit")
      // Force CSS animation restart if the user rolls two crits/fumbles in a row.
      void button.offsetWidth

      var seq = pickRollSequence(STEP_DELAYS_MS.length + 1)
      var finalValue = seq[seq.length - 1]

      if (reducedMotion.matches) {
        showNumeral(finalValue, "landed", 0, 0)
        announce(finalValue)
        return
      }

      var index = 0
      var lastRollIndex = seq.length - 2

      function step() {
        var value = seq[index]
        var isFinal = index === seq.length - 1

        if (isFinal) {
          showNumeral(value, "landed", 0, 0)
          if (value === 20 || value === 1) {
            button.setAttribute("data-crit", String(value))
          }
          announce(value)
          rollTimer = null
          return
        }

        // Heavy motion blur at top speed, easing smoothly down as the roll brakes steeply.
        var progress = lastRollIndex > 0 ? index / lastRollIndex : 1
        var blur = (3.4 * Math.pow(1 - progress, 1.35) + 0.35).toFixed(2)
        var jitter = (index % 2 === 0 ? -1 : 1) * (2.6 * (1 - progress) + 0.25)
        showNumeral(value, "rolling", blur, jitter.toFixed(2))

        var delay = STEP_DELAYS_MS[index]
        index++
        rollTimer = setTimeout(step, delay)
      }

      step()
    }

    button.addEventListener("click", triggerRoll)
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      SIDES: SIDES,
      STEP_DELAYS_MS: STEP_DELAYS_MS,
      isSingleDigit: isSingleDigit,
      rollDie: rollDie,
      pickRollSequence: pickRollSequence
    }
  } else if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init)
    } else {
      init()
    }
  }
})()
