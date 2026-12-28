/* Drives the reversible unison hover animation for Community + White Skull.
   Sequence:
     0: default (arrow hidden, skull eyes hidden)
     1: arrow-anim-1
     2: arrow-anim-2
     3: arrow-anim-3
     4: arrow-anim-4
     5: arrow-anim-4 + eyes-white-skull
   Reverses step-by-step from the current frame back to 0 when hover/focus ends. */
(function (root) {
  var MAX_FRAME = 5
  var STEP_MS = 50
  var LEAVE_DELAY_MS = 45

  function nextFrame(current, target) {
    if (current < target) return Math.min(target, current + 1)
    if (current > target) return Math.max(target, current - 1)
    return current
  }

  function init() {
    var unit = document.querySelector(".community-unit")
    if (!unit) return

    var triggers = unit.querySelectorAll(".community-img, .skull-img")
    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    var frame = 0
    var target = 0
    var stepTimer = null
    var leaveTimer = null
    var pointerInside = false
    var focusInside = false

    function render() {
      unit.setAttribute("data-frame", String(frame))
      unit.classList.toggle("is-active", target === MAX_FRAME)
    }

    function clearStepTimer() {
      if (stepTimer !== null) {
        clearTimeout(stepTimer)
        stepTimer = null
      }
    }

    function scheduleStep() {
      clearStepTimer()
      if (frame === target) return

      if (reducedMotion.matches) {
        frame = target
        render()
        return
      }

      stepTimer = setTimeout(function () {
        stepTimer = null
        frame = nextFrame(frame, target)
        render()
        if (frame !== target) scheduleStep()
      }, STEP_MS)
    }

    function setTarget(next) {
      if (target === next) return
      target = next
      render()
      scheduleStep()
    }

    function syncActive() {
      if (pointerInside || focusInside) {
        if (leaveTimer !== null) {
          clearTimeout(leaveTimer)
          leaveTimer = null
        }
        setTarget(MAX_FRAME)
      } else {
        if (leaveTimer !== null) clearTimeout(leaveTimer)
        // Brief delay avoids stutter when crossing the narrow seam between COMMUNITY and skull.
        leaveTimer = setTimeout(function () {
          leaveTimer = null
          if (!pointerInside && !focusInside) setTarget(0)
        }, LEAVE_DELAY_MS)
      }
    }

    function isTrigger(node) {
      if (!node) return false
      for (var i = 0; i < triggers.length; i++) {
        if (triggers[i] === node || triggers[i].contains(node)) return true
      }
      return false
    }

    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener("pointerenter", function () {
        pointerInside = true
        syncActive()
      })

      triggers[i].addEventListener("pointerleave", function (event) {
        if (isTrigger(event.relatedTarget)) return
        pointerInside = false
        syncActive()
      })
    }

    unit.addEventListener("focusin", function () {
      focusInside = true
      syncActive()
    })

    unit.addEventListener("focusout", function (event) {
      if (unit.contains(event.relatedTarget)) return
      focusInside = false
      syncActive()
    })

    render()
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { MAX_FRAME: MAX_FRAME, STEP_MS: STEP_MS, nextFrame: nextFrame }
  } else if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init)
    } else {
      init()
    }
  }
})(this)
