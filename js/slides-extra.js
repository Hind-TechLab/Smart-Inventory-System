/* ==========================================================================
   Smaller interactive slides: 2 (problem), 3 (idea), 5 (components),
   7 (working principle), 14 (cost), 15 (capacity), credits modal.
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const potIcon = (dim) => `<svg viewBox="0 0 48 48"><ellipse cx="24" cy="38" rx="14" ry="4" fill="rgba(10,31,61,.12)"/><rect x="10" y="20" width="28" height="16" rx="3" fill="${dim ? "#cfd6de" : "#c3c9d0"}" stroke="#8a929c" stroke-width="1.5"/><rect x="19" y="12" width="10" height="9" fill="#d9dde2" stroke="#8a929c" stroke-width="1.2"/><rect x="21" y="3" width="6" height="10" rx="1" fill="#e7eaee" stroke="#8a929c" stroke-width="1.2"/><path d="M14 36v6M24 36v6M34 36v6" stroke="#9aa3ad" stroke-width="2.5"/></svg>`;

  /* ======================================================================
     Slide 2 — manual vs smart
     ====================================================================== */
  (function problem() {
    const tm = $("#trayManual"), ts = $("#traySmart");
    for (let i = 0; i < 20; i++) { tm.insertAdjacentHTML("beforeend", `<div class="p">${potIcon()}</div>`); ts.insertAdjacentHTML("beforeend", `<div class="p">${potIcon()}</div>`); }
    let timer = 0, clock = 0;
    function run() {
      clearInterval(timer); clearInterval(clock);
      const ps = $$(".p", tm); ps.forEach((p) => { p.classList.remove("seen", "err"); p.removeAttribute("data-n"); });
      $("#manualCount").textContent = "0"; $("#manualTime").textContent = "00:00";
      const sc = $("#smartCount"); sc.textContent = "—";
      setTimeout(() => { sc.textContent = "20"; }, 700);
      let i = 0, n = 0, secs = 0;
      // the manual count skips one part by mistake → shows 19
      clock = setInterval(() => { secs += 7; $("#manualTime").textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`; }, 260);
      timer = setInterval(() => {
        if (i >= ps.length) { clearInterval(timer); clearInterval(clock); $("#manualCount").innerHTML = '19<span style="font-size:40px;color:#e5484d"> ?</span>'; return; }
        const p = ps[i];
        if (i === 13) { p.classList.add("seen", "err"); p.dataset.n = "✕"; }
        else { n++; p.classList.add("seen"); p.dataset.n = n; $("#manualCount").textContent = n; }
        i++;
      }, 260);
    }
    $('[data-act="replay-vs"]').addEventListener("click", run);
    App.onSlide("Problem Statement", run, () => { clearInterval(timer); clearInterval(clock); });
  })();

  /* ======================================================================
     Slide 3 — idea animation (SVG)
     ====================================================================== */
  (function idea() {
    const svg = $("#ideaSvg");
    const potSvg = (x, y, id) => `<g id="${id || ""}" transform="translate(${x},${y})"><rect x="-17" y="-4" width="34" height="20" rx="4" fill="#c3c9d0" stroke="#8a929c" stroke-width="1.5"/><rect x="-6" y="-14" width="12" height="11" fill="#d9dde2" stroke="#8a929c"/><rect x="-4" y="-30" width="8" height="17" rx="1.5" fill="#eceff2" stroke="#8a929c"/><path d="M-10 16v6M0 16v6M10 16v6" stroke="#9aa3ad" stroke-width="2.5"/></g>`;
    let pots = "";
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) pots += potSvg(250 + c * 52 + (r ? 26 : 0), 280 - r * 34);
    svg.setAttribute("viewBox", "0 0 760 590");
    svg.innerHTML = `
      <defs><linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eafaff" stop-opacity=".6"/><stop offset="1" stop-color="#bfeef8" stop-opacity=".35"/></linearGradient></defs>
      <!-- base enclosure -->
      <rect x="150" y="380" width="460" height="120" rx="12" fill="url(#ig)" stroke="#7cc7d8" stroke-width="2.5"/>
      <rect x="250" y="440" width="200" height="22" rx="3" fill="#c7ccd3" stroke="#8a929c" stroke-width="2"/>
      <rect x="250" y="462" width="40" height="30" fill="#aab2bb"/><rect x="410" y="370" width="40" height="70" fill="#aab2bb"/>
      <text x="350" y="480" font-family="Inter" font-size="16" font-weight="700" fill="#0f2d57" text-anchor="middle">load cell</text>
      <!-- OLED -->
      <rect x="500" y="405" width="90" height="60" rx="6" fill="#14398f"/><rect x="507" y="413" width="76" height="44" rx="2" fill="#03070d"/>
      <text id="ideaOled" x="545" y="444" font-family="JetBrains Mono" font-size="24" font-weight="700" fill="#d6f4ff" text-anchor="middle">20</text>
      <!-- platform + bin -->
      <g id="ideaBin">
        <rect x="190" y="352" width="380" height="16" rx="3" fill="#d9f4fb" stroke="#5fd3ea" stroke-width="2"/>
        <rect x="210" y="200" width="340" height="152" rx="8" fill="rgba(217,247,252,.45)" stroke="#5fd3ea" stroke-width="3"/>
        ${pots}
      </g>
      <g id="ideaHand" opacity="0">${potSvg(0, 0, "ideaPot")}</g>
      <!-- weight readout -->
      <g transform="translate(40,60)"><rect width="230" height="88" rx="16" fill="#0a1f3d"/><text x="20" y="34" font-family="Inter" font-size="15" font-weight="800" fill="#67e8f9" letter-spacing="2">NET WEIGHT</text><text id="ideaW" x="20" y="72" font-family="Inter" font-size="34" font-weight="800" fill="#fff">100 g</text></g>
      <g transform="translate(490,60)"><rect width="230" height="88" rx="16" fill="#fff" stroke="#c9d6e6" stroke-width="2"/><text x="20" y="34" font-family="Inter" font-size="15" font-weight="800" fill="#0094b8" letter-spacing="2">QUANTITY</text><text id="ideaQ" x="20" y="72" font-family="Inter" font-size="34" font-weight="800" fill="#0a1f3d">20 pcs</text></g>
      <text id="ideaDelta" x="380" y="120" font-family="Inter" font-size="30" font-weight="800" fill="#e5484d" text-anchor="middle" opacity="0">−5 g</text>
      <text x="380" y="560" font-family="Inter" font-size="16" fill="#5d6d86" text-anchor="middle">Illustration with an assumed 5 g per potentiometer</text>`;
    let mode = "remove", step = 0, timer = 0;
    const steps = $$(".idea-step");
    function setStep(k) { steps.forEach((s, i) => s.classList.toggle("on", i === k)); }
    function cycle() {
      const hand = $("#ideaHand"), d = $("#ideaDelta");
      const rem = mode === "remove";
      const qA = rem ? 20 : 19, qB = rem ? 19 : 20;
      step = (step + 1) % 5;
      if (step === 1) {
        setStep(0); $("#ideaW").textContent = qA * 5 + " g"; $("#ideaQ").textContent = qA + " pcs"; $("#ideaOled").textContent = qA;
        hand.setAttribute("opacity", 1);
        hand.style.transition = "none";
        hand.style.transform = rem ? "translate(380px,250px)" : "translate(380px,60px)";
        hand.getBoundingClientRect();
        hand.style.transition = "transform 1.2s cubic-bezier(.22,.8,.24,1)";
        hand.style.transform = rem ? "translate(380px,60px)" : "translate(380px,250px)";
      } else if (step === 2) {
        setStep(1); d.textContent = rem ? "−5 g" : "+5 g"; d.setAttribute("fill", rem ? "#e5484d" : "#10a37f"); d.setAttribute("opacity", 1);
        $("#ideaW").textContent = qB * 5 + " g";
        if (!rem) hand.setAttribute("opacity", 0);
      } else if (step === 3) {
        setStep(2); $("#ideaQ").textContent = qB + " pcs"; d.setAttribute("opacity", 0);
      } else if (step === 4) {
        setStep(3); $("#ideaOled").textContent = qB;
      } else { if (rem) hand.setAttribute("opacity", 0); }
    }
    function start() { clearInterval(timer); step = 0; cycle(); timer = setInterval(cycle, 1500); }
    $$("#ideaMode button").forEach((b) => b.addEventListener("click", () => {
      mode = b.dataset.mode;
      $$("#ideaMode button").forEach((x) => x.classList.toggle("on", x === b));
      $$("[data-t]").forEach((el) => (el.hidden = el.dataset.t !== mode));
      start();
    }));
    App.onSlide("Project Idea", start, () => clearInterval(timer));
  })();

  /* ======================================================================
     Slide 5 — components
     ====================================================================== */
  (function components() {
    const data = App.DATA.components;
    const grid = $("#compGrid");
    grid.innerHTML = data.map((c, i) => `<button class="comp-card" data-i="${i}"><img src="${c.img}" alt="${c.name}" loading="eager"><div><b>${c.name}</b><small>${c.short}</small></div></button>`).join("");
    function show(i) {
      const c = data[i];
      $$(".comp-card", grid).forEach((b) => b.classList.toggle("on", +b.dataset.i === i));
      const img = $("#compImg"); img.src = c.img; img.alt = c.name;
      img.style.animation = "none"; void img.offsetWidth; img.style.animation = "";
      $("#compCredit").textContent = (c.key === "hx711" ? "Illustration · " : c.credit.note ? "Example photo (" + c.credit.note + ") · " : "Photo: ") + c.credit.author + " · " + c.credit.license + " · " + (c.credit.source || "Wikimedia Commons");
      $("#compName").textContent = c.name;
      $("#compQty").textContent = c.qty;
      $("#compFunc").textContent = c.func;
      $("#compSpecs").innerHTML = c.specs.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join("");
      $("#compRole").textContent = c.role;
    }
    grid.addEventListener("click", (e) => { const b = e.target.closest(".comp-card"); if (b) show(+b.dataset.i); });
    show(0);

    // credits modal
    const tbl = $("#creditsTable");
    tbl.innerHTML = `<thead><tr><th></th><th>Component</th><th>File (Wikimedia Commons)</th><th>Author</th><th>Licence</th></tr></thead><tbody>` +
      data.map((c) => `<tr><td><img src="${c.img}" alt=""></td><td><b>${c.name}</b></td><td><a href="${c.credit.page}" target="_blank" rel="noopener">${c.credit.file}</a></td><td>${c.credit.author}</td><td><a href="${c.credit.licenseUrl}" target="_blank" rel="noopener">${c.credit.license}</a></td></tr>`).join("") + "</tbody>";
    $("#btnCredits").addEventListener("click", () => $("#creditsModal").classList.add("open"));
    $("#closeCredits").addEventListener("click", () => $("#creditsModal").classList.remove("open"));
    $("#creditsModal").addEventListener("click", (e) => { if (e.target.id === "creditsModal") e.currentTarget.classList.remove("open"); });
  })();

  /* ======================================================================
     Slide 7 — working principle
     ====================================================================== */
  (function principle() {
    const UNIT = 5; let q = 20;
    const W = $("#wpW .val span"), Q = $("#wpQ .val span");
    function render(flash) {
      W.textContent = q * UNIT; Q.textContent = q;
      $$("#wpTable tbody tr").forEach((tr) => tr.classList.toggle("hl", +tr.dataset.q === q));
      if (flash) ["#wpW", "#wpQ"].forEach((s) => { const el = $(s); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 450); });
      $$('[data-wp="-1"]')[0].disabled = q <= 0;
      $$('[data-wp="+1"]')[0].disabled = q >= 20;
    }
    $$("[data-wp]").forEach((b) => b.addEventListener("click", () => {
      const a = b.dataset.wp;
      if (a === "reset") q = 20; else q = Math.max(0, Math.min(20, q + (+a)));
      render(true);
    }));
    render();
  })();

  /* ======================================================================
     Slide 14 — cost
     ====================================================================== */
  (function cost() {
    const items = App.DATA.cost;
    const max = Math.max(...items.map((i) => i.omr));
    const body = $("#costBody");
    body.innerHTML = items.map((it) => {
      const st = it.status === "buy" ? '<span class="st buy">To purchase</span>' : it.status === "have" ? '<span class="st have">Reuse if available</span>' : '<span class="st free">Workshop stock</span>';
      return `<tr class="${it.status === "have" ? "reuse" : ""}"><td>${it.item}</td><td>${st}</td><td class="barcell"><i style="width:${(it.omr / max) * 100}%"></i></td><td class="num">${it.omr ? it.omr.toFixed(2) : "—"}</td></tr>`;
    }).join("");
    const total = items.reduce((s, i) => s + i.omr, 0);
    const reuse = items.filter((i) => i.status === "have").reduce((s, i) => s + i.omr, 0);
    $("#costTotal").textContent = total.toFixed(2) + " OMR";
    App.DATA.costCheck = { total: +total.toFixed(2), additional: +(total - reuse).toFixed(2) };
  })();

  /* ======================================================================
     Slide 15 — load-cell capacity helper
     ====================================================================== */
  (function capacity() {
    const plat = $("#capPlat"), box = $("#capBox"), unit = $("#capUnit");
    function calc() {
      const p = +plat.value, b = +box.value, u = +unit.value;
      const gross = p + b + 20 * u, margin = gross * 1.25;
      $("#oPlat").textContent = p + " g"; $("#oBox").textContent = b + " g"; $("#oUnit").textContent = u.toFixed(1) + " g";
      $("#rGross").textContent = Math.round(gross) + " g";
      $("#rMargin").textContent = Math.round(margin) + " g";
      const cell = margin <= 500 ? "500 g" : margin <= 1000 ? "1 kg" : margin <= 2000 ? "2 kg" : "5 kg";
      $("#rCell").textContent = cell;
    }
    [plat, box, unit].forEach((i) => i.addEventListener("input", calc));
    calc();
  })();
})();
