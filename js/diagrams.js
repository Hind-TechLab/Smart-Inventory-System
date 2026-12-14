/* ==========================================================================
   SVG diagrams: block diagram (6), circuit schematic (9), flowchart (11),
   future expansion map (16). All drawn in code — original artwork.
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const NS = "http://www.w3.org/2000/svg";

  App.COLORS = { p3v3: "#e5484d", gnd: "#1f2937", dt: "#eab308", sck: "#f97316", sda: "#2563eb", scl: "#9333ea", red: "#d92b2b", black: "#1e2228", green: "#16a34a", white: "#c9ced6", usb: "#334155" };
  const C = App.COLORS;

  /* ======================================================================
     BLOCK DIAGRAM
     ====================================================================== */
  (function block() {
    const svg = $("#blockSvg"); if (!svg) return;
    const B = {
      box:   { x: 40,   y: 185, w: 270, h: 140, t: "Storage box", s: "20 × potentiometers", info: "Transparent acrylic bin on the floating platform. Each identical potentiometer adds the same weight." },
      cell:  { x: 370,  y: 185, w: 270, h: 140, t: "Load cell", s: "strain-gauge bridge", info: "The bar bends very slightly under the weight. Its four strain gauges form a Wheatstone bridge that outputs a few millivolts." },
      hx:    { x: 700,  y: 185, w: 270, h: 140, t: "HX711", s: "amplifier + 24-bit ADC", info: "Amplifies the tiny bridge voltage and converts it to a 24-bit number, sent to the ESP32 on two wires (DT / SCK)." },
      esp:   { x: 1030, y: 175, w: 270, h: 160, t: "ESP32", s: "WROOM-32 · Wi-Fi", info: "Reads the HX711, subtracts the tare, divides by the weight of one piece, rounds the result and checks the low-stock limit." },
      oled:  { x: 1030, y: 410, w: 270, h: 130, t: "OLED display", s: "SSD1306 · I²C", info: "Shows the quantity, net weight and a low-stock warning directly on the device — works even without Wi-Fi." },
      pwr:   { x: 700,  y: 410, w: 270, h: 130, t: "Power bank", s: "5 V via USB", info: "A 5 V USB power bank powers the ESP32 through its USB port; the board's regulator supplies 3.3 V to the HX711 and OLED." },
      web:   { x: 1400, y: 175, w: 280, h: 160, t: "Web dashboard", s: "phone / PC browser", info: "The ESP32 serves a simple web page on the local Wi-Fi network with stock level, status and an activity log." },
    };
    const links = [
      { a: "box", b: "cell", lbl: "weight" },
      { a: "cell", b: "hx", lbl: "mV signal" },
      { a: "hx", b: "esp", lbl: "DT / SCK" },
      { a: "esp", b: "oled", lbl: "I²C", path: "M1165,335 L1165,410" },
      { a: "esp", b: "web", lbl: "Wi-Fi", path: "M1300,255 L1400,255" },
      { a: "pwr", b: "esp", lbl: "5 V USB", path: "M970,475 C1010,475 1050,420 1062,335", power: true },
    ];
    const icon = {
      box: '<g transform="translate(20,34)"><rect x="0" y="12" width="64" height="44" rx="5" fill="#e8f7fc" stroke="#00b4d8" stroke-width="2.5"/><g fill="#9aa3ad">' + [0, 1, 2].map((i) => `<circle cx="${14 + i * 18}" cy="36" r="7"/><rect x="${12 + i * 18}" y="20" width="4" height="10" fill="#c7cdd4"/>`).join("") + "</g></g>",
      cell: '<g transform="translate(18,52)"><rect x="0" y="0" width="70" height="18" rx="2" fill="#cfd4da" stroke="#8a929c" stroke-width="2"/><circle cx="29" cy="9" r="5" fill="#334"/><circle cx="41" cy="9" r="5" fill="#334"/><rect x="29" y="6" width="12" height="6" fill="#334"/><path d="M-6 9 h6" stroke="#d92b2b" stroke-width="3"/></g>',
      hx: '<g transform="translate(20,40)"><rect x="0" y="0" width="66" height="44" rx="4" fill="#0e6b3a"/><rect x="20" y="13" width="26" height="18" rx="2" fill="#1b1c1f"/>' + [0, 1, 2, 3].map((i) => `<circle cx="7" cy="${8 + i * 9.5}" r="2.6" fill="#d3b061"/>`).join("") + "</g>",
      esp: '<g transform="translate(18,40)"><rect x="0" y="0" width="76" height="46" rx="4" fill="#1b1d22"/><rect x="34" y="8" width="34" height="30" rx="2" fill="#c9ced6"/><path d="M70 10 h4 v26 h-4" stroke="#b8934a" stroke-width="2" fill="none"/>' + Array.from({ length: 8 }, (_, i) => `<rect x="${4 + i * 8}" y="-4" width="3" height="6" fill="#d3b061"/><rect x="${4 + i * 8}" y="44" width="3" height="6" fill="#d3b061"/>`).join("") + "</g>",
      oled: '<g transform="translate(20,30)"><rect x="0" y="0" width="70" height="56" rx="4" fill="#14398f"/><rect x="5" y="10" width="60" height="36" rx="2" fill="#03070d"/><text x="35" y="34" font-size="16" font-family="JetBrains Mono" font-weight="700" text-anchor="middle" fill="#d6f4ff">20</text></g>',
      web: '<g transform="translate(18,30)"><rect x="0" y="0" width="76" height="54" rx="5" fill="#fff" stroke="#0f2d57" stroke-width="2.5"/><rect x="0" y="0" width="76" height="12" rx="4" fill="#0f2d57"/><rect x="8" y="20" width="26" height="26" rx="3" fill="#d9f7fc"/><rect x="40" y="20" width="28" height="7" rx="2" fill="#c9d6e6"/><rect x="40" y="32" width="20" height="7" rx="2" fill="#22d3ee"/></g>',
      pwr: '<g transform="translate(20,30)"><rect x="0" y="6" width="66" height="36" rx="6" fill="#1d2a3d"/><rect x="66" y="16" width="6" height="16" rx="1" fill="#9aa3ad"/>' + [0, 1, 2, 3].map((i) => `<circle cx="${12 + i * 8}" cy="34" r="2.5" fill="${i < 3 ? "#22d3ee" : "#3a3f47"}"/>`).join("") + "</g>",
    };
    let html = `<defs>
      <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#00b4d8"/></marker>
      <marker id="arrP" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#e5484d"/></marker>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>`;
    // group frame: "Device" boundary
    html += `<rect x="20" y="30" width="1330" height="535" rx="26" fill="rgba(217,247,252,.18)" stroke="#9fd8e6" stroke-width="2" stroke-dasharray="10 10"/>
             <text x="46" y="68" font-size="18" font-weight="800" fill="#0094b8" letter-spacing="3">SMART INVENTORY DEVICE (proposed)</text>
             <text x="1540" y="120" font-size="16" font-weight="700" fill="#5d6d86" text-anchor="middle">same local network</text>`;
    links.forEach((l, i) => {
      const a = B[l.a], b = B[l.b];
      const d = l.path || `M${a.x + a.w},${a.y + a.h / 2} L${b.x},${b.y + b.h / 2}`;
      l.d = d;
      html += `<path class="flow-path" d="${d}"/><path id="lk${i}" class="flow-dash" d="${d}" ${l.power ? 'style="stroke:#e5484d"' : ""} marker-end="url(#${l.power ? "arrP" : "arr"})"/>`;
    });
    Object.entries(B).forEach(([k, b]) => {
      html += `<g class="blk" data-k="${k}" transform="translate(${b.x},${b.y})">
        <rect class="box" width="${b.w}" height="${b.h}" rx="20"/>
        <g transform="translate(${b.w / 2 - 45},${(b.h - 140) / 2 - 10}) scale(0.82)">${icon[k]}</g>
        <text class="t" x="${b.w / 2}" y="${b.h / 2 + 30}" text-anchor="middle">${b.t}</text>
        <text class="s" x="${b.w / 2}" y="${b.h / 2 + 54}" text-anchor="middle">${b.s}</text></g>`;
    });
    // link labels (drawn last, on top)
    links.forEach((l, i) => {
      const a = B[l.a], b = B[l.b];
      let x, y;
      if (l.path) { const m = { 3: [1222, 372], 4: [1350, 222], 5: [985, 395] }[i]; x = m[0]; y = m[1]; }
      else { x = (a.x + a.w + b.x) / 2; y = 152; }
      const w = l.lbl.length * 10.5 + 24;
      html += `<g transform="translate(${x - w / 2},${y - 15})"><rect class="flow-lbl-bg" width="${w}" height="30" rx="15"/><text class="flow-lbl" x="${w / 2}" y="20" text-anchor="middle" ${l.power ? 'style="fill:#c0262c"' : ""}>${l.lbl}</text></g>`;
      if (!l.path) html += `<path d="M${x},${y + 15} L${x},${a.y + a.h / 2 - 8}" stroke="#bfe9f3" stroke-width="2" stroke-dasharray="3 4"/>`;
    });
    html += `<g id="particles"></g>`;
    svg.innerHTML = html;
    const info = $("#blkInfo");
    $$(".blk", svg).forEach((g) => g.addEventListener("click", () => {
      $$(".blk", svg).forEach((x) => x.classList.toggle("on", x === g));
      const b = B[g.dataset.k];
      info.innerHTML = `<b>${b.t}</b><span>${b.info}</span>`;
    }));

    // travelling signal pulses
    const pathEls = links.map((_, i) => $("#lk" + i, svg));
    const pg = $("#particles", svg);
    const parts = [];
    pathEls.forEach((p, i) => {
      for (let k = 0; k < 2; k++) {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", 7); c.setAttribute("fill", links[i].power ? "#ff6b6b" : "#22d3ee"); c.setAttribute("filter", "url(#glow)");
        pg.appendChild(c); parts.push({ c, p, len: p.getTotalLength(), off: k * 0.5, delay: i * 0.18 });
      }
    });
    let raf = 0, t0 = 0;
    function anim(t) {
      if (!t0) t0 = t;
      const s = (t - t0) / 1000;
      parts.forEach((q) => {
        const k = ((s * 0.55 - q.delay + q.off) % 1 + 1) % 1;
        const pt = q.p.getPointAtLength(k * q.len);
        q.c.setAttribute("cx", pt.x); q.c.setAttribute("cy", pt.y);
        q.c.setAttribute("opacity", Math.sin(Math.PI * k).toFixed(2));
      });
      raf = requestAnimationFrame(anim);
    }
    App.onSlide("Block Diagram", () => { cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(anim); }, () => cancelAnimationFrame(raf));
  })();

  /* ======================================================================
     FLOWCHART
     ====================================================================== */
  (function flow() {
    const svg = $("#flowSvg"); if (!svg) return;
    const N = {
      start:   { x: 260, y: 60,  w: 230, h: 62, kind: "term", t: "Start", info: "Power is applied: the 5 V power bank feeds the ESP32 through its USB port." },
      init:    { x: 260, y: 165, w: 270, h: 66, kind: "proc", t: "Initialize System", info: "Start I²C for the OLED (GPIO 21/22), the HX711 interface (GPIO 32/33) and Wi-Fi in the background." },
      cal:     { x: 260, y: 270, w: 270, h: 66, kind: "proc", t: "Read Calibration Values", info: "Load the saved calibration factor and empty-platform offset. The loaded bin is NOT tared automatically at start-up." },
      meas:    { x: 260, y: 375, w: 270, h: 66, kind: "proc", t: "Measure Weight", info: "Take several HX711 readings, filter them, and subtract the offset to get the net weight in grams." },
      stable:  { x: 260, y: 525, w: 280, h: 150, kind: "dec", t: "Reading stable?", info: "Compare recent readings. If a hand is still touching the bin, the value moves — wait and measure again." },
      calc:    { x: 660, y: 525, w: 280, h: 66, kind: "proc", t: "Calculate Quantity", info: "Quantity = round(net weight ÷ weight of one piece), never below zero. Example: 95 g ÷ 5 g = 19." },
      upd:     { x: 660, y: 375, w: 330, h: 66, kind: "proc", t: "Update OLED and Dashboard", info: "Show the new count and weight on the OLED; update the web dashboard and add an entry to the activity log." },
      low:     { x: 660, y: 225, w: 280, h: 140, kind: "dec", t: "Quantity ≤ 5 ?", info: "Check the low-stock limit (5 pieces, adjustable)." },
      alert:   { x: 1000, y: 225, w: 250, h: 66, kind: "proc", t: "Show low-stock alert", info: "Flash LOW STOCK on the OLED and show a notification on the dashboard." },
      repeat:  { x: 660, y: 80,  w: 230, h: 62, kind: "term", t: "Repeat ↺", info: "Loop back and measure again — the system monitors the bin continuously." },
    };
    const E = [
      { id: "e1", from: "start", to: "init", d: "M260,91 L260,132" },
      { id: "e2", from: "init", to: "cal", d: "M260,198 L260,237" },
      { id: "e3", from: "cal", to: "meas", d: "M260,303 L260,342" },
      { id: "e4", from: "meas", to: "stable", d: "M260,408 L260,450" },
      { id: "eNo", from: "stable", to: "meas", d: "M120,525 L70,525 L70,375 L125,375", lbl: ["No", 88, 512] },
      { id: "eYes", from: "stable", to: "calc", d: "M400,525 L520,525", lbl: ["Yes", 450, 512] },
      { id: "e5", from: "calc", to: "upd", d: "M660,492 L660,408" },
      { id: "e6", from: "upd", to: "low", d: "M660,342 L660,295" },
      { id: "eLowY", from: "low", to: "alert", d: "M800,225 L875,225", lbl: ["Yes", 838, 212] },
      { id: "eAl", from: "alert", to: "repeat", d: "M1000,192 L1000,80 L775,80" },
      { id: "eLowN", from: "low", to: "repeat", d: "M660,155 L660,111", lbl: ["No", 682, 140] },
      { id: "eRep", from: "repeat", to: "meas", d: "M545,80 L455,80 L455,375 L395,375" },
    ];
    let h = `<defs><marker id="fa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#9fb2cb"/></marker>
      <marker id="faOn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#00b4d8"/></marker>
      <filter id="fglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
    E.forEach((e) => { h += `<path id="${e.id}" class="fc-edge" d="${e.d}" marker-end="url(#fa)"/>`; if (e.lbl) h += `<text class="fc-elbl" x="${e.lbl[1]}" y="${e.lbl[2]}">${e.lbl[0]}</text>`; });
    Object.entries(N).forEach(([k, n]) => {
      let shape;
      if (n.kind === "dec") shape = `<polygon points="${n.x},${n.y - n.h / 2} ${n.x + n.w / 2},${n.y} ${n.x},${n.y + n.h / 2} ${n.x - n.w / 2},${n.y}"/>`;
      else shape = `<rect x="${n.x - n.w / 2}" y="${n.y - n.h / 2}" width="${n.w}" height="${n.h}" rx="${n.kind === "term" ? n.h / 2 : 14}"/>`;
      h += `<g class="fc-node ${n.kind === "term" ? "term" : n.kind === "dec" ? "dec" : ""}" data-k="${k}" style="cursor:pointer">${shape}<text x="${n.x}" y="${n.y}">${n.t}</text></g>`;
    });
    h += `<circle id="fcTok" r="10" fill="#22d3ee" filter="url(#fglow)" opacity="0"/>`;
    svg.innerHTML = h;

    const scen = {
      normal: { name: "normal", seq: ["start", "init", "cal", "meas", "stable", "calc", "upd", "low", "repeat", "meas", "stable", "calc", "upd", "low", "repeat"], edges: { "stable>calc": "eYes", "low>repeat": "eLowN" } },
      unstable: { name: "unstable reading", seq: ["meas", "stable", "meas", "stable", "calc", "upd", "low", "repeat"] },
      low: { name: "low stock", seq: ["meas", "stable", "calc", "upd", "low", "alert", "repeat"] },
    };
    const order = ["normal", "unstable", "low"];
    let sc = "normal", idx = 0, playing = true, timer = 0, tokAnim = 0;
    const edgeFor = (a, b) => E.find((e) => e.from === a && e.to === b);
    const decText = (k, nextK) => {
      if (k === "stable") return nextK === "meas" ? "No — the value is still changing, so measure again." : "Yes — the reading is steady, continue.";
      if (k === "low") return nextK === "alert" ? "Yes — 5 or fewer left: raise the low-stock alert." : "No — stock is above the limit.";
      return "";
    };
    function show(i) {
      const seq = scen[sc].seq;
      idx = (i + seq.length) % seq.length;
      const k = seq[idx], nk = seq[(idx + 1) % seq.length];
      $$(".fc-node", svg).forEach((g) => g.classList.toggle("on", g.dataset.k === k));
      $$(".fc-edge", svg).forEach((p) => { p.classList.remove("on"); p.setAttribute("marker-end", "url(#fa)"); });
      const n = N[k];
      const extra = decText(k, nk);
      $("#fcExplain").innerHTML = `<div class="step">STEP ${idx + 1} / ${seq.length} · scenario: ${scen[sc].name}</div><h4>${n.t}</h4><p>${n.info}${extra ? "<br><b style='color:#67e8f9'>→ " + extra + "</b>" : ""}</p>`;
      // move token along the outgoing edge
      const e = edgeFor(k, nk);
      cancelAnimationFrame(tokAnim);
      const tok = $("#fcTok", svg);
      if (e) {
        const p = $("#" + e.id, svg); p.classList.add("on"); p.setAttribute("marker-end", "url(#faOn)");
        const L = p.getTotalLength(); const s0 = performance.now();
        const step = (t) => { const q = Math.min(1, (t - s0) / 1300); const pt = p.getPointAtLength(q * L); tok.setAttribute("cx", pt.x); tok.setAttribute("cy", pt.y); tok.setAttribute("opacity", 1); if (q < 1) tokAnim = requestAnimationFrame(step); };
        tokAnim = requestAnimationFrame(step);
      } else tok.setAttribute("opacity", 0);
    }
    function play() { clearInterval(timer); timer = setInterval(() => show(idx + 1), 2200); }
    const btnPlay = $("#fcPlay");
    function setPlay(p) {
      playing = p; btnPlay.querySelector("span").textContent = p ? "Pause" : "Play";
      btnPlay.querySelector("svg").innerHTML = p ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M7 5l12 7-12 7z"/>';
      if (p) play(); else clearInterval(timer);
    }
    btnPlay.addEventListener("click", () => setPlay(!playing));
    $("#fcStep").addEventListener("click", () => { setPlay(false); show(idx + 1); });
    $("#fcScenario").addEventListener("click", (e) => {
      sc = order[(order.indexOf(sc) + 1) % order.length];
      e.currentTarget.textContent = "Scenario: " + scen[sc].name; show(0); if (playing) play();
    });
    $$(".fc-node", svg).forEach((g) => g.addEventListener("click", () => {
      setPlay(false);
      const seq = scen[sc].seq; const i = seq.indexOf(g.dataset.k);
      if (i >= 0) show(i); else { $$(".fc-node", svg).forEach((x) => x.classList.toggle("on", x === g)); const n = N[g.dataset.k]; $("#fcExplain").innerHTML = `<div class="step">NOT IN THIS SCENARIO</div><h4>${n.t}</h4><p>${n.info}</p>`; }
    }));
    App.onSlide("Flowchart", () => { show(0); setPlay(true); }, () => { clearInterval(timer); cancelAnimationFrame(tokAnim); });
  })();

  /* ======================================================================
     CIRCUIT SCHEMATIC
     ====================================================================== */
  (function schematic() {
    const svg = $("#schemSvg"); if (!svg) return;
    let h = `<defs><pattern id="sg" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#eef3f8" stroke-width="1"/></pattern></defs>
      <rect width="1300" height="790" fill="url(#sg)"/>`;
    const T = (x, y, s, o) => `<text x="${x}" y="${y}" font-family="${(o && o.mono) ? "JetBrains Mono" : "Inter"}" font-size="${(o && o.size) || 16}" font-weight="${(o && o.w) || 600}" fill="${(o && o.fill) || "#0b1b33"}" text-anchor="${(o && o.a) || "start"}">${s}</text>`;
    const wire = (net, d, color, wdt) => `<path class="net" data-net="${net}" d="${d}" fill="none" stroke="${color}" stroke-width="${wdt || 3.5}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const dot = (net, x, y, color) => `<circle class="net" data-net="${net}" cx="${x}" cy="${y}" r="6" fill="${color}"/>`;
    const pin = (x, y, x2, y2) => `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="#0b1b33" stroke-width="2.5"/>`;

    // ---- U1 ESP32 (x 540..780, y 200..560)
    h += `<rect x="540" y="200" width="240" height="360" rx="10" fill="#f8fbff" stroke="#0b1b33" stroke-width="3"/>`;
    h += T(660, 338, "U1 · ESP32 DevKit", { a: "middle", w: 800, size: 18 }) + T(660, 358, "(ESP32-WROOM-32)", { a: "middle", size: 13, fill: "#5d6d86" });
    h += `<rect x="580" y="250" width="160" height="58" rx="6" fill="#fff" stroke="#9fb2cb" stroke-dasharray="6 5"/>` + T(660, 274, "on-board 3.3 V", { a: "middle", size: 14, fill: "#5d6d86" }) + T(660, 294, "regulator (AMS1117)", { a: "middle", size: 14, fill: "#5d6d86" });
    h += pin(600, 200, 600, 170) + T(600, 222, "3V3", { a: "middle", mono: 1, size: 15, w: 700 });
    h += pin(720, 560, 720, 590) + T(720, 548, "GND", { a: "middle", mono: 1, size: 15, w: 700 });
    h += pin(620, 560, 620, 600) + T(620, 548, "USB", { a: "middle", mono: 1, size: 15, w: 700 });
    h += pin(540, 380, 510, 380) + T(550, 385, "GPIO32", { mono: 1, size: 15, w: 700 });
    h += pin(540, 430, 510, 430) + T(550, 435, "GPIO33", { mono: 1, size: 15, w: 700 });
    h += pin(780, 380, 810, 380) + T(770, 385, "GPIO21 (SDA)", { a: "end", mono: 1, size: 15, w: 700 });
    h += pin(780, 430, 810, 430) + T(770, 435, "GPIO22 (SCL)", { a: "end", mono: 1, size: 15, w: 700 });
    h += T(660, 500, "Wi-Fi ⟿ dashboard", { a: "middle", size: 15, fill: "#0094b8", w: 700 });

    // ---- U2 HX711 (x 230..400, y 290..530)
    h += `<rect x="230" y="290" width="170" height="240" rx="10" fill="#f3fbf6" stroke="#0b1b33" stroke-width="3"/>`;
    h += T(315, 468, "U2 · HX711", { a: "middle", w: 800, size: 17 });
    h += pin(315, 290, 315, 260) + T(315, 312, "VCC", { a: "middle", mono: 1, size: 15, w: 700 });
    h += pin(315, 530, 315, 560) + T(315, 520, "GND", { a: "middle", mono: 1, size: 15, w: 700 });
    h += pin(400, 380, 430, 380) + T(390, 385, "DT", { a: "end", mono: 1, size: 15, w: 700 });
    h += pin(400, 430, 430, 430) + T(390, 435, "SCK", { a: "end", mono: 1, size: 15, w: 700 });
    [["E+", 330], ["A+", 390], ["E−", 450], ["A−", 490]].forEach(([n, y]) => { h += pin(230, y, 210, y) + T(240, y + 5, n, { mono: 1, size: 15, w: 700 }); });

    // ---- U3 OLED (x 920..1090, y 290..530)
    h += `<rect x="920" y="290" width="170" height="240" rx="10" fill="#f2f6ff" stroke="#0b1b33" stroke-width="3"/>`;
    h += `<rect x="955" y="410" width="100" height="56" rx="4" fill="#03070d"/>` + T(1005, 444, "128×64", { a: "middle", mono: 1, size: 14, fill: "#d6f4ff" });
    h += T(1005, 350, "U3 · SSD1306", { a: "middle", w: 800, size: 17 }) + T(1005, 494, "OLED · I²C", { a: "middle", size: 13, fill: "#5d6d86" });
    h += pin(1005, 290, 1005, 260) + T(1005, 312, "VCC", { a: "middle", mono: 1, size: 15, w: 700 });
    h += pin(1005, 530, 1005, 560) + T(1005, 520, "GND", { a: "middle", mono: 1, size: 15, w: 700 });
    h += pin(920, 380, 890, 380) + T(930, 385, "SDA", { mono: 1, size: 15, w: 700 });
    h += pin(920, 430, 890, 430) + T(930, 435, "SCL", { mono: 1, size: 15, w: 700 });
    h += T(1005, 404, "addr 0x3C*", { a: "middle", mono: 1, size: 12, fill: "#5d6d86" });

    // ---- load cell bridge (T 110,330 · R 190,410 · B 110,490 · L 30,410)
    const res = (x1, y1, x2, y2) => {
      // zig-zag resistor between two points
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
      const a = 0.3, b = 0.7, pts = [[x1, y1], [x1 + dx * a, y1 + dy * a]];
      for (let i = 1; i <= 6; i++) { const t = a + (b - a) * (i / 7); const s = i % 2 ? 7 : -7; pts.push([x1 + dx * t + nx * s, y1 + dy * t + ny * s]); }
      pts.push([x1 + dx * b, y1 + dy * b], [x2, y2]);
      return `<polyline points="${pts.map((p) => p.join(",")).join(" ")}" fill="none" stroke="#0b1b33" stroke-width="2.5"/>`;
    };
    h += `<rect x="12" y="290" width="196" height="240" rx="14" fill="#fff" stroke="#9fb2cb" stroke-dasharray="6 6"/>`;
    h += res(110, 330, 190, 410) + res(190, 410, 110, 490) + res(110, 490, 30, 410) + res(30, 410, 110, 330);
    h += `<path d="M95 395 l30 30 M120 425 l5 0 l0 -5" stroke="#0094b8" stroke-width="2" fill="none"/>`;
    h += T(112, 272, "Load cell", { a: "middle", w: 800, size: 17 });
    h += T(110, 556, "Wheatstone bridge", { a: "middle", size: 14, fill: "#5d6d86" });
    // load-cell leads
    h += wire("ep", "M110,330 L210,330", C.red) + dot("ep", 110, 330, C.red);
    h += wire("ap", "M190,410 L205,410 L205,390 L210,390", C.green) + dot("ap", 190, 410, C.green);
    h += wire("em", "M110,490 L110,505 L198,505 L198,450 L210,450", C.black) + dot("em", 110, 490, C.black);
    h += `<path class="net" data-net="am" d="M30,410 L30,600 L222,600 L222,490 L210,490" fill="none" stroke="#7b8494" stroke-width="6" stroke-linejoin="round"/>` + wire("am", "M30,410 L30,600 L222,600 L222,490 L210,490", "#f3f4f6", 3.2) + dot("am", 30, 410, "#7b8494");
    h += T(150, 322, "Red", { size: 13, fill: C.red, w: 800 }) + T(166, 442, "Green", { size: 12, fill: C.green, w: 800 }) + T(130, 520, "Black", { size: 13, fill: "#111", w: 800 }) + T(60, 616, "White", { size: 13, fill: "#5d6d86", w: 800 });

    // ---- signals
    h += wire("dt", "M430,380 L510,380", C.dt, 4) + wire("sck", "M430,430 L510,430", C.sck, 4);
    h += T(470, 372, "DT", { a: "middle", mono: 1, size: 13, fill: "#a16207", w: 800 }) + T(470, 452, "SCK", { a: "middle", mono: 1, size: 13, fill: "#c2410c", w: 800 });
    h += wire("sda", "M810,380 L890,380", C.sda, 4) + wire("scl", "M810,430 L890,430", C.scl, 4);
    h += T(850, 372, "SDA", { a: "middle", mono: 1, size: 13, fill: C.sda, w: 800 }) + T(850, 452, "SCL", { a: "middle", mono: 1, size: 13, fill: C.scl, w: 800 });

    // ---- +3.3 V rail
    h += wire("v33", "M315,260 L315,120 L1005,120 L1005,260", C.p3v3, 4) + wire("v33", "M600,170 L600,120", C.p3v3, 4) + dot("v33", 600, 120, C.p3v3);
    h += `<g class="net" data-net="v33"><rect x="655" y="96" width="150" height="34" rx="17" fill="#fff" stroke="${C.p3v3}" stroke-width="2"/>` + T(730, 119, "+3.3 V rail", { a: "middle", w: 800, size: 16, fill: C.p3v3 }) + `</g>`;
    // ---- grounds (common bus at y = 740)
    const gsym = (x, y) => `<g class="net" data-net="gnd"><line x1="${x}" y1="${y}" x2="${x}" y2="${y + 14}" stroke="${C.gnd}" stroke-width="3.5"/><line x1="${x - 20}" y1="${y + 14}" x2="${x + 20}" y2="${y + 14}" stroke="${C.gnd}" stroke-width="3.5"/><line x1="${x - 13}" y1="${y + 22}" x2="${x + 13}" y2="${y + 22}" stroke="${C.gnd}" stroke-width="3"/><line x1="${x - 6}" y1="${y + 30}" x2="${x + 6}" y2="${y + 30}" stroke="${C.gnd}" stroke-width="3"/></g>`;
    h += wire("gnd", "M315,560 L315,740", C.gnd, 4) + wire("gnd", "M720,590 L720,740", C.gnd, 4) + wire("gnd", "M1005,560 L1005,740", C.gnd, 4) + wire("gnd", "M315,740 L1005,740", C.gnd, 4);
    h += dot("gnd", 720, 740, C.gnd) + gsym(860, 740);
    h += T(1040, 735, "common GND", { w: 800, size: 15, fill: C.gnd });

    // ---- power bank via USB (sits between U1 and the GND bus — no crossings)
    h += `<g class="net" data-net="usb">
      <path d="M620,600 L620,640 L604,640" fill="none" stroke="${C.usb}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="395" y="612" width="196" height="60" rx="12" fill="#1d2a3d"/>
      <rect x="591" y="630" width="13" height="20" rx="2" fill="#9aa3ad"/>
      ${[0, 1, 2, 3].map((i) => `<circle cx="${415 + i * 13}" cy="660" r="4" fill="${i < 3 ? "#22d3ee" : "#3a3f47"}"/>`).join("")}
      ${T(493, 640, "5 V power bank", { a: "middle", w: 800, size: 16, fill: "#fff" })}
      ${T(632, 628, "USB cable", { w: 700, size: 13, fill: C.usb })}
      ${T(632, 646, "(5 V + GND)", { w: 600, size: 13, fill: C.usb })}
    </g>`;

    // notes
    h += T(1110, 120, "Notes", { w: 800, size: 17 });
    ["All logic at 3.3 V.", "HX711 + OLED powered", "from the ESP32 3V3 pin.", "One common ground.", "* 0x3C is the usual", "OLED I²C address.", "Load-cell colours vary:", "check the datasheet."].forEach((s, i) => { h += T(1110, 148 + i * 24, s, { size: 15, w: 500, fill: "#33445f" }); });
    svg.innerHTML = h;

    // pin table
    const rows = [
      ["grp", "HX711 → ESP32"], ["v33", "VCC", "3.3 V (3V3)", C.p3v3], ["gnd", "GND", "GND", C.gnd], ["dt", "DT", "GPIO 32", C.dt], ["sck", "SCK", "GPIO 33", C.sck],
      ["grp", "OLED SSD1306 → ESP32"], ["v33", "VCC", "3.3 V (3V3)", C.p3v3], ["gnd", "GND", "GND", C.gnd], ["sda", "SDA", "GPIO 21", C.sda], ["scl", "SCL", "GPIO 22", C.scl],
      ["grp", "Load cell → HX711"], ["ep", "Red", "E+", C.red], ["em", "Black", "E−", C.black], ["ap", "Green", "A+", C.green], ["am", "White", "A−", "#b8bec8"],
      ["grp", "Power"], ["usb", "Power bank 5 V", "ESP32 USB port", C.usb],
    ];
    const tbl = $("#pinTable");
    tbl.innerHTML = `<thead><tr><th>From</th><th>To</th></tr></thead><tbody>` + rows.map((r) => r[0] === "grp" ? `<tr class="grp"><td colspan="2">${r[1]}</td></tr>` : `<tr data-net="${r[0]}"><td><span class="sw" style="background:${r[3]}"></span>${r[1]}</td><td class="m">${r[2]}</td></tr>`).join("") + "</tbody>";
    const host = $("#schemHost");
    function focus(net) {
      host.classList.toggle("focus", !!net);
      $$(".net", svg).forEach((n) => n.classList.toggle("on", n.dataset.net === net));
      $$("tr[data-net]", tbl).forEach((tr) => tr.classList.toggle("on", tr.dataset.net === net));
    }
    let locked = null;
    $$("tr[data-net]", tbl).forEach((tr) => {
      tr.addEventListener("mouseenter", () => focus(tr.dataset.net));
      tr.addEventListener("mouseleave", () => focus(locked));
      tr.addEventListener("click", () => { locked = locked === tr.dataset.net ? null : tr.dataset.net; focus(locked); });
    });
    $$(".net", svg).forEach((n) => n.addEventListener("click", () => { locked = locked === n.dataset.net ? null : n.dataset.net; focus(locked); }));
  })();

  /* ======================================================================
     FUTURE MAP
     ====================================================================== */
  (function future() {
    const svg = $("#futureSvg"); if (!svg) return;
    let h = `<defs><radialGradient id="fg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#22d3ee" stop-opacity=".35"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
      <filter id="fgl"><feGaussianBlur stdDeviation="3"/></filter></defs>`;
    for (let i = 0; i < 18; i++) h += `<line x1="${i * 50}" y1="0" x2="${i * 50}" y2="680" stroke="rgba(103,232,249,.06)"/><line x1="0" y1="${i * 50}" x2="820" y2="${i * 50}" stroke="rgba(103,232,249,.06)"/>`;
    const hub = [410, 330];
    h += `<circle cx="${hub[0]}" cy="${hub[1]}" r="150" fill="url(#fg)"/>`;
    const nodes = [
      { x: 150, y: 140, t: "Bin A1", s: "Pot 10 kΩ", c: "#22d3ee" }, { x: 410, y: 95, t: "Bin A2", s: "Resistors", c: "#22d3ee" }, { x: 670, y: 140, t: "Bin A3", s: "LEDs", c: "#22d3ee" },
      { x: 130, y: 470, t: "RFID reader", s: "who took it?", c: "#fbbf24" }, { x: 410, y: 580, t: "Reports", s: "CSV / PDF", c: "#a78bfa" }, { x: 690, y: 470, t: "Alerts", s: "e-mail / chat", c: "#f87171" },
    ];
    nodes.forEach((n, i) => {
      h += `<path d="M${hub[0]},${hub[1]} L${n.x},${n.y}" stroke="${n.c}" stroke-opacity=".5" stroke-width="2.5" stroke-dasharray="8 8"><animate attributeName="stroke-dashoffset" from="32" to="0" dur="${1.2 + i * 0.15}s" repeatCount="indefinite"/></path>`;
      h += `<circle r="6" fill="${n.c}"><animateMotion dur="${2 + i * 0.3}s" repeatCount="indefinite" path="M${hub[0]},${hub[1]} L${n.x},${n.y}"/></circle>`;
    });
    h += `<g transform="translate(${hub[0] - 95},${hub[1] - 60})"><rect width="190" height="120" rx="22" fill="#0a1f3d" stroke="#22d3ee" stroke-width="3"/>
      <text x="95" y="52" font-size="24" font-weight="800" fill="#fff" text-anchor="middle" font-family="Inter">Inventory</text>
      <text x="95" y="82" font-size="24" font-weight="800" fill="#67e8f9" text-anchor="middle" font-family="Inter">server</text></g>`;
    nodes.forEach((n) => {
      h += `<g transform="translate(${n.x - 80},${n.y - 44})"><rect width="160" height="88" rx="18" fill="#0f2747" stroke="${n.c}" stroke-width="2"/>
        <text x="80" y="38" font-size="21" font-weight="800" fill="#fff" text-anchor="middle" font-family="Inter">${n.t}</text>
        <text x="80" y="64" font-size="16" fill="#9fb7d6" text-anchor="middle" font-family="Inter">${n.s}</text></g>`;
    });
    h += `<text x="410" y="660" font-size="16" fill="#8aa3c5" text-anchor="middle" font-family="Inter">Concept for future work — not part of the first prototype</text>`;
    svg.innerHTML = h;
  })();
})();
