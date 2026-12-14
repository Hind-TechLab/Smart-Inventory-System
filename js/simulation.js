/* ==========================================================================
   Slide 8 (simulation panel), slide 12 (3D design controls) and
   slide 13 (simulated dashboard) — all bound to App.store.
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});
  const store = App.store, S = store.state;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  function setText(el, v) { if (el && el.textContent !== String(v)) el.textContent = v; }

  /* ---------------- buttons (any slide) ---------------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sim]"); if (!b) return;
    const a = b.dataset.sim;
    if (a === "rem1") store.remove(1);
    else if (a === "rem5") store.remove(5);
    else if (a === "ret1") store.ret(1);
    else if (a === "ret5") store.ret(5);
    else if (a === "reset") store.reset();
    else if (a === "power") store.togglePower();
  });
  $("#pwrSwitch").addEventListener("click", () => store.togglePower());
  $$("[data-cam]").forEach((b) => b.addEventListener("click", () => App.viewer.goTo(b.dataset.cam)));

  /* ---------------- OLED panel ---------------- */
  App.OLED.addTarget($("#oledPanel"), { bg: "#020407" });

  /* ---------------- slide 8 live values ---------------- */
  const el = {
    qty: $("#vQty"), rem: $("#vRem"), w: $("#vW"), stab: $("#vStab"), bar: $("#vBar"),
    kpiQty: $("#kpiQty"), low: $("#lowAlert"), lowTxt: $("#lowAlertTxt"),
    sw: $("#pwrSwitch"), hint: $("#pwrHint"), hudP: $("#hudPower"), hudB: $("#hudInBox"), oledState: $("#oledState"),
  };
  function renderSim() {
    const on = S.phase !== "off", run = S.phase === "run";
    setText(el.qty, S.qty);
    setText(el.rem, S.capacity - S.qty);
    setText(el.w, run ? store.fmt(S.display) : on ? "—" : "—");
    const stabTxt = S.phase === "off" ? "Off" : S.phase === "boot" ? "Starting" : S.stable ? "Stable" : "Settling";
    setText(el.stab, stabTxt);
    el.stab.className = "stab" + (S.phase !== "run" ? " off" : S.stable ? "" : " busy");
    el.bar.style.width = (S.qty / S.capacity) * 100 + "%";
    const st = store.status;
    el.bar.classList.toggle("low", st === "low" || st === "out");
    el.kpiQty.classList.toggle("low", run && (st === "low" || st === "out"));
    el.kpiQty.classList.toggle("dark", !(run && (st === "low" || st === "out")));
    el.low.classList.toggle("show", run && (st === "low" || st === "out"));
    el.low.classList.toggle("out", st === "out");
    setText(el.lowTxt, st === "out" ? "OUT OF STOCK — the bin is empty. Restock now." : `LOW STOCK — only ${S.qty} left (limit ≤ ${S.low}). Please restock.`);
    el.sw.classList.toggle("on", S.power); el.sw.setAttribute("aria-checked", String(S.power));
    setText(el.hint, S.phase === "boot" ? "Starting up… loading calibration" : S.power ? "5 V power bank → ESP32 USB" : "Off — click to switch on");
    setText(el.hudP, S.phase === "off" ? "○ SYSTEM OFF" : S.phase === "boot" ? "◐ STARTING…" : "● SYSTEM ON");
    el.hudP.className = "badge " + (S.phase === "off" ? "" : "navy");
    setText(el.hudB, `${store.inBox()} in bin · ${store.outCount()} on mat`);
    setText(el.oledState, S.phase === "off" ? "OFF" : S.phase === "boot" ? "BOOT" : "LIVE");
    // button availability
    const inBox = store.inBox(), out = store.outCount();
    $$('[data-sim="rem1"],[data-sim="rem5"]').forEach((b) => (b.disabled = inBox === 0));
    $$('[data-sim="ret1"],[data-sim="ret5"]').forEach((b) => (b.disabled = out === 0));
  }

  /* ---------------- slide 13 dashboard ---------------- */
  const d = {
    qty: $("#dQty"), pct: $("#dQtyPct"), rem: $("#dRem"), w: $("#dW"), status: $("#dStatus"), statusTxt: $("#dStatusTxt"),
    notif: $("#dNotif"), notifTxt: $("#dNotifTxt"), log: $("#dLog"), chart: $("#dChart"), dev: $("#dDev"), upd: $("#dUpd"),
  };
  function renderDash() {
    const st = store.status, off = S.phase !== "run";
    setText(d.qty, S.qty);
    setText(d.pct, `${Math.round((S.qty / S.capacity) * 100)} % of full stock (${S.capacity})`);
    setText(d.rem, S.capacity - S.qty);
    setText(d.w, off ? "—" : store.fmt(S.stable ? S.display : S.reading));
    d.status.className = "tile status " + (S.phase !== "run" ? "off" : st);
    setText(d.statusTxt, S.phase === "off" ? "Offline" : S.phase === "boot" ? "Starting…" : st === "out" ? "Out of stock" : st === "low" ? "Low stock" : "In stock");
    d.notif.className = "notif " + (S.phase !== "run" ? "off" : (st === "low" || st === "out") ? "low" : "");
    setText(d.notifTxt,
      S.phase === "off" ? "Device offline — showing the last known values. Local counting resumes when power returns." :
      S.phase === "boot" ? "Device starting — loading saved calibration (no automatic tare)." :
      st === "out" ? "OUT OF STOCK: Potentiometer 10 kΩ (Bin A1) is empty. Please restock." :
      st === "low" ? `LOW STOCK: only ${S.qty} potentiometer${S.qty === 1 ? "" : "s"} left (limit ≤ ${S.low}). Please restock soon.` :
      `No alerts. Stock is above the low-stock limit (${S.low} pcs).`);
    d.dev.className = "badge " + (S.phase === "off" ? "danger" : S.phase === "boot" ? "warn" : "ok");
    setText(d.dev, S.phase === "off" ? "● Device offline (simulated)" : S.phase === "boot" ? "● Device starting (simulated)" : "● Device online (simulated)");
    const secs = Math.round((Date.now() - S.lastUpdate) / 1000);
    setText(d.upd, S.phase === "off" ? "Last update before power-off" : secs < 3 ? "Updated just now" : `Updated ${secs} s ago`);
  }

  function renderLog() {
    if (!S.log.length) { d.log.innerHTML = '<div class="log-empty">No activity yet.</div>'; return; }
    d.log.innerHTML = S.log.map((e) => {
      const cls = e.type === "remove" ? "minus" : e.type === "return" ? "plus" : e.type === "alert" ? "alert" : "sys";
      const chg = e.delta != null ? (e.delta > 0 ? "+" + e.delta : String(e.delta)) : e.type === "alert" ? "ALERT" : "SYS";
      const t = e.time.toLocaleTimeString("en-GB", { hour12: false });
      return `<div class="log-item"><time>${t}</time><div class="what">${e.text}<small>${e.sub}</small></div><span class="chg ${cls}">${chg}</span></div>`;
    }).join("");
  }

  function renderChart() {
    const svg = d.chart, W = 760, H = 210, padL = 40, padR = 14, padT = 12, padB = 26;
    const pts = S.history.slice(-40);
    const n = Math.max(2, pts.length);
    const x = (i) => padL + (i / (n - 1)) * (W - padL - padR);
    const y = (q) => padT + (1 - q / S.capacity) * (H - padT - padB);
    let grid = "";
    [0, 5, 10, 15, 20].forEach((q) => {
      grid += `<line x1="${padL}" x2="${W - padR}" y1="${y(q)}" y2="${y(q)}" stroke="${q === 5 ? "#e5484d" : "#e3eaf3"}" stroke-width="${q === 5 ? 1.6 : 1}" ${q === 5 ? 'stroke-dasharray="6 6"' : ""}/>`;
      grid += `<text x="${padL - 10}" y="${y(q) + 5}" font-size="14" text-anchor="end" fill="#5d6d86" font-family="JetBrains Mono">${q}</text>`;
    });
    let path = "", area = "";
    if (pts.length) {
      pts.forEach((p, i) => {
        const X = x(pts.length === 1 ? 1 : i), Y = y(p.q);
        if (i === 0) path = `M${padL},${Y} L${X},${Y}`;
        else { const Yp = y(pts[i - 1].q); path += ` L${X},${Yp} L${X},${Y}`; }
      });
      path += ` L${W - padR},${y(pts[pts.length - 1].q)}`;
      area = path + ` L${W - padR},${y(0)} L${padL},${y(0)} Z`;
    }
    const last = pts[pts.length - 1];
    const dots = pts.map((p, i) => `<circle cx="${x(pts.length === 1 ? 1 : i)}" cy="${y(p.q)}" r="4" fill="${p.q <= S.low ? "#e5484d" : "#0094b8"}" stroke="#fff" stroke-width="1.5"/>`).join("");
    svg.innerHTML = `
      <defs><linearGradient id="dArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22d3ee" stop-opacity=".28"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></linearGradient></defs>
      ${grid}
      <path d="${area}" fill="url(#dArea)"/>
      <path d="${path}" fill="none" stroke="#0f2d57" stroke-width="3" stroke-linejoin="round"/>
      ${dots}
      <text x="${W - padR}" y="${H - 6}" font-size="13" text-anchor="end" fill="#5d6d86">each step = one detected change</text>
      ${last ? `<text x="${W - padR - 4}" y="${y(last.q) < 34 ? y(last.q) + 22 : y(last.q) - 10}" font-size="16" font-weight="800" text-anchor="end" fill="#0a1f3d">${last.q} pcs</text>` : ""}`;
  }

  /* ---------------- design slide controls ---------------- */
  $$("#viewBtns [data-view]").forEach((b) => b.addEventListener("click", () => {
    $$("#viewBtns [data-view]").forEach((x) => x.classList.toggle("on", x === b));
    App.viewer.setView(b.dataset.view);
    updateDesignMode();
  }));
  const btnExplode = $("#btnExplode");
  btnExplode.addEventListener("click", () => { App.viewer.toggleExplode(); updateDesignMode(); });
  $("#btnLabels").addEventListener("click", (e) => { const on = App.viewer.toggleLabels(); e.currentTarget.textContent = "Labels: " + (on ? "on" : "off"); });
  $("#btnSpin").addEventListener("click", (e) => { const on = App.viewer.toggleSpin(); e.currentTarget.classList.toggle("on", on); });
  function updateDesignMode() {
    const v = App.viewer.state;
    const ex = v.explodeTarget > 0.5;
    btnExplode.textContent = ex ? "Assembled view" : "Exploded view";
    const name = { front: "Front view", side: "Side view", iso: "Isometric view", top: "Top view" }[v.designView || "iso"];
    setText($("#designMode"), name + (ex ? " · exploded" : ""));
  }
  $$("#specList li").forEach((li) => {
    li.addEventListener("mouseenter", () => { App.viewer.setHighlight(li.dataset.part); li.classList.add("on"); });
    li.addEventListener("mouseleave", () => { App.viewer.setHighlight(null); li.classList.remove("on"); });
    li.addEventListener("click", () => { App.viewer.setHighlight(li.dataset.part); });
  });

  /* ---------------- wiring to store ---------------- */
  let pending = false;
  store.on((type) => {
    if (type === "log" || type === "reset") { renderLog(); renderChart(); }
    if (type === "qty" || type === "power") renderChart();
    if (type === "toast") { /* handled in main */ }
    if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; renderSim(); renderDash(); }); }
  });
  setInterval(renderDash, 1000);
  renderSim(); renderDash(); renderLog(); renderChart();
})();
