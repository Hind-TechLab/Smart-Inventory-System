/* ==========================================================================
   OLED SSD1306 (128×64, monochrome) renderer.
   Draws each frame into a true 128×64 1-bit buffer, then upscales it with
   a pixel grid and a soft glow onto any number of target canvases
   (the 2D panel on slide 8 and the 3D screen texture).
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});
  const W = 128, H = 64;
  const LIT = [214, 244, 255];

  const src = document.createElement("canvas"); src.width = W; src.height = H;
  const sctx = src.getContext("2d", { willReadFrequently: true });
  const mask = document.createElement("canvas"); mask.width = W; mask.height = H;
  const mctx = mask.getContext("2d");
  const maskData = mctx.createImageData(W, H);
  const targets = [];

  /* Classic 5×7 dot-matrix font (the same style as the default font of the
     Adafruit GFX library used with SSD1306 displays). Each glyph: 7 rows. */
  const G = {
    " ": "00000,00000,00000,00000,00000,00000,00000",
    "0": "01110,10001,10011,10101,11001,10001,01110", "1": "00100,01100,00100,00100,00100,00100,01110",
    "2": "01110,10001,00001,00010,00100,01000,11111", "3": "11111,00010,00100,00010,00001,10001,01110",
    "4": "00010,00110,01010,10010,11111,00010,00010", "5": "11111,10000,11110,00001,00001,10001,01110",
    "6": "00110,01000,10000,11110,10001,10001,01110", "7": "11111,00001,00010,00100,01000,01000,01000",
    "8": "01110,10001,10001,01110,10001,10001,01110", "9": "01110,10001,10001,01111,00001,00010,01100",
    A: "01110,10001,10001,10001,11111,10001,10001", B: "11110,10001,10001,11110,10001,10001,11110",
    C: "01110,10001,10000,10000,10000,10001,01110", D: "11100,10010,10001,10001,10001,10010,11100",
    E: "11111,10000,10000,11110,10000,10000,11111", F: "11111,10000,10000,11110,10000,10000,10000",
    G: "01110,10001,10000,10111,10001,10001,01111", H: "10001,10001,10001,11111,10001,10001,10001",
    I: "01110,00100,00100,00100,00100,00100,01110", J: "00111,00010,00010,00010,00010,10010,01100",
    K: "10001,10010,10100,11000,10100,10010,10001", L: "10000,10000,10000,10000,10000,10000,11111",
    M: "10001,11011,10101,10101,10001,10001,10001", N: "10001,10001,11001,10101,10011,10001,10001",
    O: "01110,10001,10001,10001,10001,10001,01110", P: "11110,10001,10001,11110,10000,10000,10000",
    Q: "01110,10001,10001,10001,10101,10010,01101", R: "11110,10001,10001,11110,10100,10010,10001",
    S: "01111,10000,10000,01110,00001,00001,11110", T: "11111,00100,00100,00100,00100,00100,00100",
    U: "10001,10001,10001,10001,10001,10001,01110", V: "10001,10001,10001,10001,10001,01010,00100",
    W: "10001,10001,10001,10101,10101,10101,01010", X: "10001,10001,01010,00100,01010,10001,10001",
    Y: "10001,10001,10001,01010,00100,00100,00100", Z: "11111,00001,00010,00100,01000,10000,11111",
    ".": "00000,00000,00000,00000,00000,01100,01100", ":": "00000,01100,01100,00000,01100,01100,00000",
    "-": "00000,00000,00000,11111,00000,00000,00000", "!": "00100,00100,00100,00100,00100,00000,00100",
    "<": "00010,00100,01000,10000,01000,00100,00010", "=": "00000,00000,11111,00000,11111,00000,00000",
    ">": "01000,00100,00010,00001,00010,00100,01000", "/": "00000,00001,00010,00100,01000,10000,00000",
    "+": "00000,00100,00100,11111,00100,00100,00000", g: "00000,00000,01111,10001,01111,00001,01110",
  };
  const GLYPH = {};
  Object.keys(G).forEach((k) => { GLYPH[k] = G[k].split(",").map((r) => r.split("").map(Number)); });

  // draw text with integer scale; returns width in pixels
  function text(str, x, y, scale, align) {
    scale = scale || 1;
    const adv = 6 * scale, w = str.length * adv - scale;
    if (align === "center") x = Math.round(x - w / 2); else if (align === "right") x = x - w;
    for (let i = 0; i < str.length; i++) {
      const gl = GLYPH[str[i]] || GLYPH[str[i].toUpperCase()] || GLYPH[" "];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (gl[r][c]) sctx.fillRect(x + i * adv + c * scale, y + r * scale, scale, scale);
    }
    return w;
  }
  function rect(x, y, w, h, fill) { if (fill) sctx.fillRect(x, y, w, h); else { sctx.fillRect(x, y, w, 1); sctx.fillRect(x, y + h - 1, w, 1); sctx.fillRect(x, y, 1, h); sctx.fillRect(x + w - 1, y, 1, h); } }
  function hline(x1, x2, y) { sctx.fillRect(x1, y, x2 - x1 + 1, 1); }
  function vline(x, y1, y2) { sctx.fillRect(x, y1, 1, y2 - y1 + 1); }

  function wifi(x, y) {
    // 11×8 signal icon
    const rows = ["01111111110", "10000000001", "00111111100", "01000000010", "00001110000", "00010001000", "00000000000", "00000100000"];
    rows.forEach((r, j) => r.split("").forEach((b, i) => { if (b === "1") sctx.fillRect(x + i, y + j, 1, 1); }));
  }

  function drawBoot(t) {
    // 0–0.9 logo, 0.9–2.0 calibration, 2.0–2.8 Wi-Fi
    if (t < 0.9) {
      const bx = 52, by = 4;
      rect(bx, by + 8, 24, 16, false);
      for (let i = 0; i < 12; i++) { sctx.fillRect(bx + i, by + 8 - Math.floor(i / 2), 1, 1); sctx.fillRect(bx + 23 - i, by + 8 - Math.floor(i / 2), 1, 1); }
      for (let i = 0; i < 3; i++) rect(bx + 5 + i * 5, by + 13, 3, 7, true);
      if (t > 0.25) text("SMART", 64, 32, 2, "center");
      if (t > 0.45) text("INVENTORY", 64, 50, 1, "center");
    } else if (t < 2.0) {
      const p = (t - 0.9) / 1.1;
      text("STARTING UP", 64, 1, 1, "center"); hline(0, 127, 10);
      text("LOAD CALIBRATION", 2, 15, 1);
      text(p > 0.45 ? "FACTOR    OK" : "FACTOR    ..", 2, 26, 1);
      text(p > 0.8 ? "OFFSET    OK" : "OFFSET    ..", 2, 36, 1);
      rect(2, 52, 124, 9, false);
      rect(4, 54, Math.round(120 * Math.min(1, p)), 5, true);
    } else {
      text("WI-FI", 64, 1, 1, "center"); hline(0, 127, 10);
      const ok = t > 2.45;
      text(ok ? "CONNECTED" : "CONNECTING" + ".".repeat(1 + Math.floor(t * 6) % 3), 64, 20, 1, "center");
      if (ok) text("DASHBOARD READY", 64, 32, 1, "center");
      text("NO AUTO-TARE", 64, 52, 1, "center");
    }
  }

  function drawMain(st, status, t) {
    // header
    text("POT 10K  BIN A1", 1, 1, 1);
    wifi(116, 0);
    hline(0, 127, 10);

    // left: quantity (last stable value)
    const q = String(st.qty);
    const qw = text(q, 2, 15, 3);
    text("PCS", 2 + qw + 3, 29, 1);
    text("OF " + st.capacity, 2, 41, 1);

    // right: weight
    vline(58, 14, 47);
    text("NET WEIGHT", 63, 14, 1);
    const w = (Math.round(st.display * 10) / 10).toFixed(1);
    const ww = text(w, 63, 25, 2);
    text("g", 63 + ww + 2, 30, 1);
    text(st.stable ? "STABLE" : "WAIT" + ".".repeat(1 + Math.floor(t * 5) % 3), 63, 41, 1);

    // status bar
    hline(0, 127, 50);
    if (!st.stable) {
      text("MEASURING" + ".".repeat(1 + Math.floor(t * 5) % 3), 64, 55, 1, "center");
    } else if (status === "out" || status === "low") {
      const blink = Math.floor(t * 2.5) % 2 === 0;
      if (blink) { rect(0, 52, 128, 12, true); sctx.fillStyle = "#000"; }
      text(status === "out" ? "OUT OF STOCK!" : "LOW STOCK! <=5", 64, 55, 1, "center");
      sctx.fillStyle = "#fff";
    } else {
      text("STOCK OK", 1, 55, 1);
      rect(56, 54, 71, 9, false);
      rect(58, 56, Math.round(67 * st.qty / st.capacity), 5, true);
    }
  }

  function renderFrame(t) {
    const st = App.store.state;
    sctx.fillStyle = "#000"; sctx.fillRect(0, 0, W, H);
    sctx.fillStyle = "#fff";
    if (st.phase === "off") { /* screen dark */ }
    else if (st.phase === "boot") drawBoot(st.bootT);
    else drawMain(st, App.store.status, t);

    // threshold to 1-bit
    const d = sctx.getImageData(0, 0, W, H).data, m = maskData.data;
    let any = false;
    for (let i = 0; i < W * H; i++) {
      const on = d[i * 4] > 110;
      m[i * 4] = LIT[0]; m[i * 4 + 1] = LIT[1]; m[i * 4 + 2] = LIT[2]; m[i * 4 + 3] = on ? 255 : 0;
      if (on) any = true;
    }
    mctx.putImageData(maskData, 0, 0);
    targets.forEach((tg) => paint(tg, any));
  }

  const gridCache = new Map();
  function gridFor(w, h) {
    const key = w + "x" + h;
    if (gridCache.has(key)) return gridCache.get(key);
    const g = document.createElement("canvas"); g.width = w; g.height = h;
    const c = g.getContext("2d");
    const px = w / W, py = h / H;
    c.fillStyle = "rgba(0,0,0,.55)";
    for (let x = 0; x <= W; x++) c.fillRect(Math.round(x * px) - 0.5, 0, Math.max(1, px * 0.16), h);
    for (let y = 0; y <= H; y++) c.fillRect(0, Math.round(y * py) - 0.5, w, Math.max(1, py * 0.16));
    gridCache.set(key, g);
    return g;
  }

  function paint(tg, any) {
    const c = tg.ctx, w = tg.canvas.width, h = tg.canvas.height;
    c.globalCompositeOperation = "source-over";
    c.fillStyle = tg.bg || "#03070d"; c.fillRect(0, 0, w, h);
    if (!any) { if (tg.onPaint) tg.onPaint(); return; }
    // glow
    c.save(); c.imageSmoothingEnabled = true; c.globalAlpha = 0.55; c.filter = `blur(${Math.max(2, w / 160)}px)`;
    c.drawImage(mask, 0, 0, w, h); c.restore();
    // crisp pixels
    c.imageSmoothingEnabled = false; c.drawImage(mask, 0, 0, w, h);
    c.drawImage(gridFor(w, h), 0, 0);
    if (tg.onPaint) tg.onPaint();
  }

  App.OLED = {
    W, H,
    addTarget(canvas, opts) {
      const tg = Object.assign({ canvas, ctx: canvas.getContext("2d") }, opts || {});
      targets.push(tg); return tg;
    },
    render: renderFrame,
  };

  // ~20 fps refresh, like a real I²C display update loop
  const t0 = performance.now();
  setInterval(() => renderFrame((performance.now() - t0) / 1000), 50);
})();
