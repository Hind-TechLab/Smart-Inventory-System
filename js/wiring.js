/* ==========================================================================
   Slide 10 — Fritzing-style breadboard wiring view with zoom & pan.
   Every pin position is generated from the module's pin-order table and
   every wire is defined by pin NAMES, so a wire can only land on the pin
   whose label it carries.
   Pin orders used (verify against your own modules):
   • ESP32 DevKit V1, 30 pins, USB at left/antenna at right, viewed from top:
       top row  (L→R): VIN GND D13 D12 D14 D27 D26 D25 D33 D32 D35 D34 VN VP EN
       bottom row (L→R): 3V3 GND D15 D2 D4 RX2 TX2 D5 D18 D19 D21 RX0 TX0 D22 D23
   • HX711 green module: E+ E− A− A+ B− B+  |  GND DT SCK VCC
   • SSD1306 4-pin I²C: GND VCC SCL SDA
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const svg = $("#wiringSvg"); if (!svg) return;
  const P = 25.4; // 0.1" pitch in px

  const ESP_TOP = ["VIN", "GND", "D13", "D12", "D14", "D27", "D26", "D25", "D33", "D32", "D35", "D34", "VN", "VP", "EN"];
  const ESP_BOT = ["3V3", "GND", "D15", "D2", "D4", "RX2", "TX2", "D5", "D18", "D19", "D21", "RX0", "TX0", "D22", "D23"];
  const HX_L = ["E+", "E−", "A−", "A+", "B−", "B+"];
  const HX_R = ["GND", "DT", "SCK", "VCC"];
  const OLED = ["GND", "VCC", "SCL", "SDA"];

  const pins = {};
  const T = (x, y, s, o) => `<text x="${x}" y="${y}" font-family="${(o && o.mono) ? "JetBrains Mono" : "Inter"}" font-size="${(o && o.size) || 14}" font-weight="${(o && o.w) || 700}" fill="${(o && o.fill) || "#fff"}" text-anchor="${(o && o.a) || "middle"}" ${(o && o.rot) ? `transform="rotate(${o.rot} ${x} ${y})"` : ""} dominant-baseline="middle">${s}</text>`;
  const pinPad = (x, y) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" rx="1.5" fill="#cfa94e" stroke="#8a6d2a" stroke-width="1"/><rect x="${x - 2}" y="${y - 2}" width="4" height="4" fill="#5b4614"/>`;

  let h = `<defs>
    <pattern id="wg" width="25.4" height="25.4" patternUnits="userSpaceOnUse"><path d="M25.4 0H0V25.4" fill="none" stroke="#e7edf4" stroke-width="1"/></pattern>
    <linearGradient id="pbG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3b55"/><stop offset="1" stop-color="#16202f"/></linearGradient>
    <linearGradient id="shG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset="1" stop-color="#b9c0c8"/></linearGradient>
    <linearGradient id="lcG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e8ec"/><stop offset=".5" stop-color="#c3c9d0"/><stop offset="1" stop-color="#9ea6b0"/></linearGradient>
    <filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0a1f3d" flood-opacity=".22"/></filter>
  </defs>
  <rect x="-2000" y="-2000" width="5300" height="4790" fill="url(#wg)"/>`;

  /* ---------------- power bank ---------------- */
  h += `<g filter="url(#sh)"><rect x="40" y="40" width="250" height="118" rx="20" fill="url(#pbG)"/>
    <rect x="290" y="84" width="14" height="30" rx="2" fill="#9aa3ad"/><rect x="293" y="90" width="8" height="18" fill="#4b5563"/>
    ${[0, 1, 2, 3].map((i) => `<circle cx="${70 + i * 18}" cy="134" r="5" fill="${i < 3 ? "#22d3ee" : "#3a3f47"}"/>`).join("")}
    <circle cx="250" cy="134" r="9" fill="#0d141f" stroke="#3a4a63" stroke-width="2"/></g>`;
  h += T(165, 74, "POWER BANK", { size: 18, w: 800 }) + T(165, 100, "5 V ⎓ USB OUT", { size: 14, w: 600, fill: "#9eeefb" });
  pins.usbA = [304, 99];

  /* ---------------- ESP32 DevKit ---------------- */
  const E = { x: 440, y: 150, w: 520, h: 280 };
  h += `<g filter="url(#sh)"><rect x="${E.x}" y="${E.y}" width="${E.w}" height="${E.h}" rx="10" fill="#1b1d22"/></g>`;
  h += `<rect x="${E.x + 6}" y="${E.y + 6}" width="${E.w - 12}" height="${E.h - 12}" rx="6" fill="none" stroke="rgba(255,255,255,.18)"/>`;
  // WROOM module (antenna end at right)
  h += `<rect x="742" y="198" width="210" height="184" rx="6" fill="#23262c"/><rect x="752" y="206" width="160" height="168" rx="4" fill="url(#shG)"/>`;
  h += T(832, 270, "ESP32-WROOM-32", { size: 15, fill: "#2b313b", w: 800 }) + T(832, 292, "Wi-Fi + BT module", { size: 12, fill: "#4b5563", w: 600 });
  h += `<path d="M920 214 h22 v14 h-22 v14 h22 v14 h-22 v14 h22 v14 h-22 v14 h22" fill="none" stroke="#b8934a" stroke-width="3"/>`;
  // micro-USB, buttons, regulator, LEDs
  h += `<rect x="424" y="268" width="34" height="44" rx="4" fill="#c7ccd3" stroke="#8a929c"/><rect x="428" y="280" width="10" height="20" fill="#3b4048"/>`;
  h += `<rect x="478" y="200" width="30" height="24" rx="3" fill="#c7ccd3"/><circle cx="493" cy="212" r="7" fill="#222"/>${T(493, 236, "EN", { size: 10 })}`;
  h += `<rect x="478" y="356" width="30" height="24" rx="3" fill="#c7ccd3"/><circle cx="493" cy="368" r="7" fill="#222"/>${T(493, 346, "BOOT", { size: 10 })}`;
  h += `<rect x="560" y="250" width="46" height="34" rx="3" fill="#111"/>${T(583, 296, "AMS1117", { size: 9, w: 600, fill: "#aab" })}`;
  h += `<rect x="540" y="310" width="16" height="9" rx="2" fill="#ff3b3b"/>${T(548, 330, "PWR", { size: 9 })}`;
  h += `<rect x="630" y="310" width="16" height="9" rx="2" fill="#3aa0ff"/>${T(638, 330, "IO2", { size: 9 })}`;
  h += T(650, 272, "ESP32 DEVKIT V1", { size: 16, w: 800 }) + T(650, 292, "30-pin", { size: 12, w: 600, fill: "#aab" });
  ESP_TOP.forEach((n, j) => { const x = 700 + (j - 7) * P, y = E.y + 20; h += pinPad(x, y) + T(x, y + 27, n, { size: 10.5, mono: 1, rot: -90, a: "end" }); pins["esp.top." + n] = [x, y]; });
  ESP_BOT.forEach((n, j) => { const x = 700 + (j - 7) * P, y = E.y + E.h - 20; h += pinPad(x, y) + T(x, y - 27, n, { size: 10.5, mono: 1, rot: -90, a: "start" }); pins["esp.bot." + n] = [x, y]; });
  pins.microUSB = [424, 290];

  /* ---------------- HX711 ---------------- */
  const HX = { x: 60, y: 330, w: 340, h: 200 };
  h += `<g filter="url(#sh)"><rect x="${HX.x}" y="${HX.y}" width="${HX.w}" height="${HX.h}" rx="8" fill="#0e6b3a"/></g>`;
  h += `<path d="M120 360 h60 v40 h40 M250 470 h-60 v-30 M300 380 h-40 v60" stroke="#178a4c" stroke-width="4" fill="none"/>`;
  h += `<rect x="180" y="398" width="96" height="62" rx="4" fill="#1b1c1f"/>${T(228, 429, "HX711", { size: 13, mono: 1 })}`;
  [[150, 480], [300, 470], [150, 372], [316, 360]].forEach(([x, y]) => { h += `<rect x="${x}" y="${y}" width="18" height="10" rx="2" fill="#6b5843"/>`; });
  HX_L.forEach((n, i) => { const x = HX.x + 22, y = 430 + (i - 2.5) * P; h += pinPad(x, y) + T(x + 30, y, n, { size: 12, mono: 1 }); pins["hx." + n] = [x, y]; });
  HX_R.forEach((n, i) => { const x = HX.x + HX.w - 22, y = 430 + (i - 1.5) * P; h += pinPad(x, y) + T(x - 34, y, n, { size: 12, mono: 1 }); pins["hx." + n] = [x, y]; });
  h += T(HX.x + HX.w / 2, HX.y - 18, "HX711 load-cell amplifier", { size: 17, w: 800, fill: "#0a1f3d" });

  /* ---------------- load cell ---------------- */
  h += `<g filter="url(#sh)"><rect x="80" y="640" width="330" height="58" rx="4" fill="url(#lcG)" stroke="#8a929c"/></g>`;
  h += `<circle cx="225" cy="669" r="15" fill="#20242a"/><circle cx="265" cy="669" r="15" fill="#20242a"/><rect x="225" y="660" width="40" height="18" fill="#20242a"/>`;
  [105, 140, 350, 385].forEach((x) => { h += `<circle cx="${x}" cy="669" r="8" fill="#5b636e"/>`; });
  h += `<rect x="66" y="660" width="16" height="18" rx="3" fill="#23262b"/>`;
  h += T(245, 720, "Bar load cell (500 g, preliminary) · cable at fixed end", { size: 15, w: 800, fill: "#0a1f3d" });
  pins.lc = [66, 669];

  /* ---------------- OLED ---------------- */
  const O = { x: 1040, y: 60, w: 200, h: 206 };
  h += `<g filter="url(#sh)"><rect x="${O.x}" y="${O.y}" width="${O.w}" height="${O.h}" rx="8" fill="#14398f"/></g>`;
  [[1054, 74], [1226, 74], [1054, 252], [1226, 252]].forEach(([x, y]) => { h += `<circle cx="${x}" cy="${y}" r="7" fill="#cfd3d8"/><circle cx="${x}" cy="${y}" r="3.5" fill="#14398f"/>`; });
  h += `<rect x="1048" y="112" width="184" height="134" rx="4" fill="#05080d"/><rect x="1060" y="128" width="160" height="90" fill="#03070d" stroke="#1d2c44"/>`;
  h += T(1082, 142, "POT 10K", { size: 10, mono: 1, fill: "#d6f4ff", a: "start" }) + T(1100, 186, "20", { size: 34, mono: 1, fill: "#d6f4ff", w: 800 }) + T(1172, 176, "100.0g", { size: 11, mono: 1, fill: "#d6f4ff" }) + T(1140, 208, "STOCK OK", { size: 10, mono: 1, fill: "#d6f4ff" });
  OLED.forEach((n, i) => { const x = O.x + O.w / 2 + (i - 1.5) * P, y = O.y + 18; h += pinPad(x, y) + T(x, y + 20, n, { size: 10, mono: 1 }); pins["oled." + n] = [x, y]; });
  h += T(O.x + O.w / 2, O.y + O.h + 24, "OLED SSD1306 0.96″ (I²C)", { size: 16, w: 800, fill: "#0a1f3d" });

  /* ---------------- breadboard (power rails used) ---------------- */
  const BB = { x: 470, y: 520, w: 790, h: 250 };
  h += `<g filter="url(#sh)"><rect x="${BB.x}" y="${BB.y}" width="${BB.w}" height="${BB.h}" rx="8" fill="#f3f1ea" stroke="#d9d5c8"/></g>`;
  const railY = { plus: 548, minus: 573 };
  h += `<line x1="${BB.x + 14}" y1="537" x2="${BB.x + BB.w - 14}" y2="537" stroke="#e5484d" stroke-width="2.5"/><line x1="${BB.x + 14}" y1="585" x2="${BB.x + BB.w - 14}" y2="585" stroke="#2563eb" stroke-width="2.5"/>`;
  h += T(BB.x + 12, railY.plus, "+", { size: 18, w: 800, fill: "#e5484d" }) + T(BB.x + 12, railY.minus, "−", { size: 18, w: 800, fill: "#2563eb" });
  const holeX = (k) => BB.x + 32 + k * P + Math.floor(k / 5) * 6;
  for (let k = 0; k < 29; k++) { [railY.plus, railY.minus].forEach((y) => { h += `<rect x="${holeX(k) - 4}" y="${y - 4}" width="8" height="8" rx="1" fill="#3a3a3a"/>`; }); }
  // terminal strips (decorative, unused)
  h += `<rect x="${BB.x + 10}" y="602" width="${BB.w - 20}" height="1" fill="#e2ddcf"/>`;
  for (let r = 0; r < 5; r++) for (let k = 0; k < 29; k++) h += `<rect x="${holeX(k) - 3.5}" y="${615 + r * 22 - 3.5}" width="7" height="7" rx="1" fill="#4a4a4a" opacity=".85"/>`;
  h += `<rect x="${BB.x + 10}" y="722" width="${BB.w - 20}" height="12" rx="2" fill="#e5e1d6"/>`;
  h += T(BB.x + BB.w / 2, 752, "Breadboard — top rails used as shared 3.3 V (+) and GND (−)", { size: 14, w: 700, fill: "#5d6d86" });
  const rail = (sign, k) => [holeX(k), railY[sign]];

  /* ---------------- wires (by pin name) ---------------- */
  const COL = { pwr: "#e5484d", gnd: "#1f2937", dt: "#eab308", sck: "#f97316", sda: "#2563eb", scl: "#9333ea", red: "#d92b2b", black: "#20242a", green: "#16a34a", white: "#f4f4f5", usb: "#3b4453" };
  const W = [];
  const at = (key) => pins[key];
  // net, color, from, to, path builder, table text
  function add(net, color, a, b, mid, label) { W.push({ net, color, a, b, mid, label }); }
  add("v33", COL.pwr, at("esp.bot.3V3"), rail("plus", 2), [[522, 470], [545, 500]], ["ESP32 3V3", "Breadboard + rail"]);
  add("gnd", COL.gnd, at("esp.bot.GND"), rail("minus", 4), [[548, 480], [600, 520]], ["ESP32 GND", "Breadboard − rail"]);
  add("v33", COL.pwr, rail("plus", 0), at("hx.VCC"), [[500, 500], [430, 470]], ["Breadboard +", "HX711 VCC"]);
  add("gnd", COL.gnd, rail("minus", 1), at("hx.GND"), [[525, 500], [420, 392]], ["Breadboard −", "HX711 GND"]);
  add("dt", COL.dt, at("esp.top.D32"), at("hx.DT"), [[751, 70], [420, 110], [415, 417]], ["ESP32 GPIO 32", "HX711 DT"]);
  add("sck", COL.sck, at("esp.top.D33"), at("hx.SCK"), [[725, 88], [440, 128], [430, 443]], ["ESP32 GPIO 33", "HX711 SCK"]);
  add("sda", COL.sda, at("esp.bot.D21"), at("oled.SDA"), [[776, 470], [985, 470], [1000, 290], [995, 30], [1178, 22]], ["ESP32 GPIO 21", "OLED SDA"]);
  add("scl", COL.scl, at("esp.bot.D22"), at("oled.SCL"), [[852, 455], [1010, 455], [1018, 290], [1015, 40], [1153, 34]], ["ESP32 GPIO 22", "OLED SCL"]);
  add("v33", COL.pwr, rail("plus", 26), at("oled.VCC"), [[1146, 500], [1268, 470], [1272, 120], [1262, 20], [1128, 18]], ["Breadboard +", "OLED VCC"]);
  add("gnd", COL.gnd, rail("minus", 24), at("oled.GND"), [[1095, 505], [1030, 470], [1030, 300], [1024, 50], [1102, 46]], ["Breadboard −", "OLED GND"]);
  add("ep", COL.red, at("lc"), at("hx.E+"), [[40, 669], [30, 560], [36, 366]], ["Load cell red", "HX711 E+"]);
  add("em", COL.black, at("lc"), at("hx.E−"), [[44, 675], [22, 560], [30, 391]], ["Load cell black", "HX711 E−"]);
  add("am", COL.white, at("lc"), at("hx.A−"), [[48, 680], [14, 560], [24, 417]], ["Load cell white", "HX711 A−"]);
  add("ap", COL.green, at("lc"), at("hx.A+"), [[52, 686], [6, 560], [18, 442]], ["Load cell green", "HX711 A+"]);
  add("usb", COL.usb, at("usbA"), at("microUSB"), [[360, 99], [370, 290]], ["Power bank USB 5 V", "ESP32 micro-USB"]);

  function pathOf(w) {
    const pts = [w.a].concat(w.mid || []).concat([w.b]);
    // smooth Catmull-Rom → cubic Bézier
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
    }
    return d;
  }
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f); return `rgb(${r},${g},${b})`; };
  let wires = "";
  W.forEach((w, i) => {
    const d = pathOf(w), thick = w.net === "usb" ? 12 : 6;
    const outline = w.color === COL.white ? "#8b929c" : shade(w.color, 0.62);
    const end = (p) => (w.net === "usb" || p === pins.lc) ? "" : `<rect x="${p[0] - 6}" y="${p[1] - 6}" width="12" height="12" rx="2" fill="#15171b" stroke="#000" stroke-width="1"/>`;
    wires += `<g class="wire-g" data-net="${w.net}" data-i="${i}">
      <path class="wire" d="${d}" stroke="transparent" stroke-width="22"/>
      <path class="wire" d="${d}" stroke="${outline}" stroke-width="${thick + 3}"/>
      <path class="wire" d="${d}" stroke="${w.color}" stroke-width="${thick}"/>
      <path class="wire" d="${d}" stroke="#fff" stroke-opacity=".35" stroke-width="1.5" transform="translate(-1,-1.5)"/>
      ${w.net === "usb" ? "" : end(w.a) + end(w.b)}</g>`;
  });
  h += wires;
  svg.innerHTML = h;

  /* ---------------- legend + table ---------------- */
  $("#wireLegend").innerHTML = [["3.3 V power", COL.pwr], ["Ground", COL.gnd], ["DT", COL.dt], ["SCK", COL.sck], ["SDA", COL.sda], ["SCL", COL.scl], ["USB 5 V", COL.usb]]
    .map(([n, c]) => `<span><span class="sw" style="background:${c}"></span>${n}</span>`).join("");
  const tbl = $("#wireTable");
  tbl.innerHTML = `<thead><tr><th>Wire from</th><th>To</th></tr></thead><tbody>` + W.map((w, i) =>
    `<tr data-i="${i}"><td><span class="sw" style="background:${w.color};${w.color === COL.white ? "box-shadow:inset 0 0 0 1.5px #8b929c" : ""}"></span>${w.label[0]}</td><td class="m">${w.label[1]}</td></tr>`).join("") + "</tbody>";
  const host = $("#wiringHost");
  let locked = null;
  function focus(i) {
    host.classList.toggle("focus", i != null);
    $$(".wire-g", svg).forEach((g) => g.classList.toggle("on", i != null && +g.dataset.i === +i));
    $$("tr[data-i]", tbl).forEach((tr) => tr.classList.toggle("on", i != null && +tr.dataset.i === +i));
  }
  $$("tr[data-i]", tbl).forEach((tr) => {
    tr.addEventListener("mouseenter", () => focus(tr.dataset.i));
    tr.addEventListener("mouseleave", () => focus(locked));
    tr.addEventListener("click", () => { locked = locked === tr.dataset.i ? null : tr.dataset.i; focus(locked); });
  });
  $$(".wire-g", svg).forEach((g) => {
    g.addEventListener("mouseenter", () => { if (!drag) focus(g.dataset.i); });
    g.addEventListener("mouseleave", () => focus(locked));
    g.addEventListener("click", () => { if (moved) return; locked = locked === g.dataset.i ? null : g.dataset.i; focus(locked); });
  });

  /* ---------------- zoom & pan ---------------- */
  const VB0 = { x: 0, y: 0, w: 1300, h: 790 };
  let vb = Object.assign({}, VB0), drag = null, moved = false;
  function apply() {
    svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    $("#zoomLvl").textContent = Math.round((VB0.w / vb.w) * 100) + "%";
  }
  function zoom(f, cx, cy) {
    const nw = Math.max(VB0.w / 6, Math.min(VB0.w * 1.2, vb.w / f));
    const k = nw / vb.w;
    if (cx == null) { cx = vb.x + vb.w / 2; cy = vb.y + vb.h / 2; }
    vb = { x: cx - (cx - vb.x) * k, y: cy - (cy - vb.y) * k, w: nw, h: nw * (VB0.h / VB0.w) };
    apply();
  }
  function toSvg(e) { const r = svg.getBoundingClientRect(); return [vb.x + ((e.clientX - r.left) / r.width) * vb.w, vb.y + ((e.clientY - r.top) / r.height) * vb.h]; }
  host.addEventListener("wheel", (e) => { e.preventDefault(); const [x, y] = toSvg(e); zoom(e.deltaY < 0 ? 1.18 : 1 / 1.18, x, y); }, { passive: false });
  host.addEventListener("pointerdown", (e) => { if (e.target.closest(".zoom-ctl")) return; drag = { x: e.clientX, y: e.clientY, vb: Object.assign({}, vb) }; moved = false; host.classList.add("drag"); });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const r = svg.getBoundingClientRect();
    const dx = (e.clientX - drag.x) / r.width * vb.w, dy = (e.clientY - drag.y) / r.height * vb.h;
    if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 4) moved = true;
    vb.x = drag.vb.x - dx; vb.y = drag.vb.y - dy; apply();
  });
  window.addEventListener("pointerup", () => { drag = null; host.classList.remove("drag"); setTimeout(() => (moved = false), 0); });
  host.addEventListener("dblclick", (e) => { const [x, y] = toSvg(e); zoom(1.8, x, y); });
  $$("[data-zoom]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    const z = b.dataset.zoom;
    if (z === "in") zoom(1.3); else if (z === "out") zoom(1 / 1.3); else { vb = Object.assign({}, VB0); apply(); }
  }));
  apply();

  // expose for self-checks (used by the test script)
  App.wiring = { pins, wires: W };
})();
