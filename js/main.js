/* ==========================================================================
   Presentation core: stage scaling, navigation, keyboard, progress,
   full screen, overview, toasts and per-slide enter/leave hooks.
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const stage = $("#stage");
  const slides = $$(".slide", stage);
  const N = slides.length;
  let cur = -1;

  /* ---------------- scale the 1920×1080 stage to the window ---------------- */
  function fit() {
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    App.stageScale = s;
    stage.style.transform = `translate(${-960 * s}px, ${-540 * s}px) scale(${s})`;
    if (App.viewer) App.viewer.resize();
  }
  window.addEventListener("resize", fit);
  fit();

  /* ---------------- hooks ---------------- */
  const hooks = App.hooks;
  const titleOf = (i) => slides[i].dataset.title;

  /* ---------------- navigation ---------------- */
  function go(i, opts) {
    i = Math.max(0, Math.min(N - 1, i));
    if (i === cur) return;
    const prev = cur; cur = i;
    slides.forEach((s, k) => {
      s.classList.toggle("active", k === i);
      s.classList.toggle("past", k < i);
      s.setAttribute("aria-hidden", k === i ? "false" : "true");
    });
    stage.classList.toggle("dark-slide", slides[i].classList.contains("dark"));
    $("#progFill").style.width = ((i + 1) / N) * 100 + "%";
    $("#progCount").innerHTML = String(i + 1).padStart(2, "0") + ` <span>/ ${N}</span>`;
    $("#btnPrev").disabled = i === 0;
    $("#btnNext").disabled = i === N - 1;
    if (!(opts && opts.noHash)) history.replaceState(null, "", "#" + (i + 1));
    if (prev >= 0 && hooks[titleOf(prev)] && hooks[titleOf(prev)].leave) hooks[titleOf(prev)].leave();
    // 3D viewer follows the slide
    const host = slides[i].querySelector("[data-viewer]");
    if (host && App.viewer) App.viewer.attach(host, host.dataset.viewer);
    if (hooks[titleOf(i)] && hooks[titleOf(i)].enter) hooks[titleOf(i)].enter();
    $$(".ov-item").forEach((b, k) => b.classList.toggle("current", k === i));
    document.title = `${String(i + 1).padStart(2, "0")} · ${titleOf(i)} — Smart Inventory System`;
    stage.classList.toggle("on-cover", i === 0);
    if (App.i18n) App.i18n.updateTitle();
  }
  App.go = go;
  const next = () => go(cur + 1), prev = () => go(cur - 1);

  $("#btnNext").addEventListener("click", next);
  $("#btnPrev").addEventListener("click", prev);
  $("#btnHome").addEventListener("click", () => go(0));
  $("#btnFull").addEventListener("click", toggleFull);
  $("#btnOverview").addEventListener("click", () => toggleOverview());

  /* ---------------- full screen ---------------- */
  function toggleFull() {
    const d = document;
    if (!d.fullscreenElement && !d.webkitFullscreenElement) {
      const el = d.documentElement;
      (el.requestFullscreen || el.webkitRequestFullscreen).call(el).catch?.(() => {});
    } else {
      (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    }
  }
  document.addEventListener("fullscreenchange", () => setTimeout(fit, 50));

  /* ---------------- overview ---------------- */
  const ov = $("#overview"), ovGrid = $("#ovGrid");
  ovGrid.innerHTML = slides.map((s, k) => `<button class="ov-item" data-k="${k}"><b>${String(k + 1).padStart(2, "0")}</b><span>${s.dataset.title}</span></button>`).join("");
  ovGrid.addEventListener("click", (e) => { const b = e.target.closest(".ov-item"); if (!b) return; toggleOverview(false); go(+b.dataset.k); });
  function toggleOverview(force) {
    const open = force == null ? !ov.classList.contains("open") : force;
    ov.classList.toggle("open", open);
  }

  /* ---------------- keyboard ---------------- */
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if (typing && t.type !== "range") return;
    const onButton = t && (t.tagName === "BUTTON");
    const modalOpen = $("#creditsModal").classList.contains("open");
    switch (e.key) {
      case "ArrowRight": case "PageDown":
        if (t && t.type === "range") return;
        e.preventDefault(); next(); break;
      case "ArrowLeft": case "PageUp":
        if (t && t.type === "range") return;
        e.preventDefault(); prev(); break;
      case " ":
        if (onButton) return; e.preventDefault(); e.shiftKey ? prev() : next(); break;
      case "Home": e.preventDefault(); go(0); break;
      case "End": e.preventDefault(); go(N - 1); break;
      case "f": case "F": e.preventDefault(); toggleFull(); break;
      case "l": case "L": if (App.i18n) { e.preventDefault(); App.i18n.toggle(); } break;
      case "o": case "O": toggleOverview(); break;
      case "Escape":
        if (modalOpen) $("#creditsModal").classList.remove("open");
        else if (ov.classList.contains("open")) toggleOverview(false);
        break;
      default:
        if (/^[1-9]$/.test(e.key) && ov.classList.contains("open")) { toggleOverview(false); go(+e.key - 1); }
    }
  });

  /* ---------------- touch swipe (tablets) ---------------- */
  let sx = null, sy = null;
  stage.addEventListener("touchstart", (e) => {
    if (e.target.closest("canvas, .wiring-host, input")) { sx = null; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? next : prev)();
    sx = null;
  });

  /* ---------------- toasts ---------------- */
  const toast = $("#toast"); let tt = 0;
  App.toast = (msg, warn) => {
    toast.textContent = msg; toast.classList.toggle("warn", !!warn);
    toast.classList.add("show"); clearTimeout(tt);
    tt = setTimeout(() => toast.classList.remove("show"), 3200);
  };
  App.store.on((type, d) => { if (type === "toast") App.toast(d.msg, d.warn); });

  /* ---------------- start ---------------- */
  const fromHash = parseInt((location.hash || "").replace("#", ""), 10);
  go(Number.isFinite(fromHash) ? fromHash - 1 : 0, { noHash: true });
  window.addEventListener("hashchange", () => {
    const h = parseInt(location.hash.replace("#", ""), 10);
    if (Number.isFinite(h)) go(h - 1, { noHash: true });
  });
})();
