/* ==========================================================================
   Procedural 3D model of the proposed Smart Inventory prototype.
   Units: centimetres. y is up. Device base sits on y = 0, centred on x/z.

   Mechanical concept (matches the proposal):
   • Fixed lower enclosure (transparent acrylic, 18 × 15 × 5.5 cm) holding the
     ESP32, HX711, mini breadboard and power bank. OLED on the front panel.
   • Bar load cell in Z-mount: FIXED end (cable end) on a lower spacer bolted to
     the base; FREE end carries an upper spacer that passes through a cut-out
     in the lid and supports the weighing platform.
   • Weighing platform (16 × 13 cm) floats 3 mm above the lid — it touches only
     the load cell, so all the weight goes through the sensor.
   • Transparent bin (15 × 12 × 8 cm) on the platform, 20 potentiometers.
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});

  App.buildPrototype = function (THREE, renderer) {
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const root = new THREE.Group();

    /* ---------------- helpers ---------------- */
    function canvasTex(w, h, draw, opts) {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"); draw(x, w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = (opts && opts.linear) ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      if (opts && opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
      t.canvas = c;
      return t;
    }
    function box(w, h, d, mat, x, y, z, parent) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true;
      (parent || root).add(m); return m;
    }
    function rbox(w, h, d, r, mat, x, y, z, parent) {
      const m = new THREE.Mesh(new THREE.RoundedBoxGeometry(w, h, d, 3, r), mat);
      m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true;
      (parent || root).add(m); return m;
    }
    function cyl(rt, rb, h, seg, mat, x, y, z, parent) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true;
      (parent || root).add(m); return m;
    }
    function group(parent, name) { const g = new THREE.Group(); g.name = name || ""; (parent || root).add(g); return g; }

    /* ---------------- materials ---------------- */
    const M = {
      acrylic: new THREE.MeshPhysicalMaterial({ color: 0xe6f8ff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1, ior: 1.49, specularIntensity: 0.9 }),
      acrylicBase: new THREE.MeshPhysicalMaterial({ color: 0xe9f6fb, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.0, ior: 1.49, specularIntensity: 0.8 }),
      platform: new THREE.MeshPhysicalMaterial({ color: 0xd2f3fb, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.32, depthWrite: false, clearcoat: 1, envMapIntensity: 1.1, ior: 1.49 }),
      edge: new THREE.LineBasicMaterial({ color: 0x38bdd8, transparent: true, opacity: 0.85 }),
      edgeBase: new THREE.LineBasicMaterial({ color: 0x6fb6cc, transparent: true, opacity: 0.75 }),
      alu: new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.85, roughness: 0.32 }),
      steel: new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 1, roughness: 0.22 }),
      nickel: new THREE.MeshStandardMaterial({ color: 0xbfc4cb, metalness: 1, roughness: 0.28 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xc9a75a, metalness: 1, roughness: 0.3 }),
      gold: new THREE.MeshStandardMaterial({ color: 0xe2b85a, metalness: 1, roughness: 0.25 }),
      tin: new THREE.MeshStandardMaterial({ color: 0xd6d9de, metalness: 0.9, roughness: 0.3 }),
      black: new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: 0.1, roughness: 0.55 }),
      blackGloss: new THREE.MeshPhysicalMaterial({ color: 0x050607, metalness: 0.2, roughness: 0.12, clearcoat: 1 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.9 }),
      nylon: new THREE.MeshStandardMaterial({ color: 0xf1efe8, roughness: 0.55 }),
      chip: new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.45, metalness: 0.15 }),
      smd: new THREE.MeshStandardMaterial({ color: 0x6b5843, roughness: 0.5 }),
      potting: new THREE.MeshPhysicalMaterial({ color: 0xf7f3e6, roughness: 0.35, transmission: 0.3, thickness: 0.1 }),
      pbank: new THREE.MeshPhysicalMaterial({ color: 0x1d2a3d, roughness: 0.38, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
      mat: new THREE.MeshStandardMaterial({ color: 0x24456e, roughness: 0.92 }),
      ledOff: new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.3 }),
    };

    /* ---------------- PCB textures ---------------- */
    function silk(x, s, px, X, Y, align, rot) {
      x.save(); x.translate(X, Y); if (rot) x.rotate(rot);
      x.font = `700 ${px}px "JetBrains Mono", monospace`; x.textAlign = align || "center"; x.textBaseline = "middle";
      x.fillStyle = "rgba(255,255,255,.92)"; x.fillText(s, 0, 0); x.restore();
    }
    function traces(x, w, h, color, n) {
      x.strokeStyle = color; x.lineWidth = 3; x.lineCap = "round";
      for (let i = 0; i < n; i++) {
        let px = Math.random() * w, py = Math.random() * h; x.beginPath(); x.moveTo(px, py);
        for (let k = 0; k < 3; k++) { if (k % 2) px += (Math.random() - 0.5) * w * 0.5; else py += (Math.random() - 0.5) * h * 0.5; x.lineTo(px, py); }
        x.stroke();
      }
    }

    // ESP32 DevKit (30-pin): board length along X (5.2), width along Z (2.8).
    // Pin rows: +z row "D23 … 3V3", −z row "EN … VIN" (antenna end at +x, USB at −x).
    const ESP_PINS_PZ = ["D23", "D22", "TX0", "RX0", "D21", "D19", "D18", "D5", "TX2", "RX2", "D4", "D2", "D15", "GND", "3V3"];
    const ESP_PINS_NZ = ["EN", "VP", "VN", "D34", "D35", "D32", "D33", "D25", "D26", "D27", "D14", "D12", "D13", "GND", "VIN"];
    const espTex = canvasTex(1040, 560, (x, w, h) => {
      x.fillStyle = "#16181c"; x.fillRect(0, 0, w, h);
      traces(x, w, h, "rgba(60,66,76,.65)", 40);
      // pads
      for (let i = 0; i < 15; i++) {
        const X = w / 2 + (7 - i) * 50.8;
        for (const Y of [38, h - 38]) { x.fillStyle = "#c9a75a"; x.beginPath(); x.arc(X, Y, 15, 0, 7); x.fill(); x.fillStyle = "#111"; x.beginPath(); x.arc(X, Y, 7, 0, 7); x.fill(); }
        silk(x, ESP_PINS_PZ[i], 15, X, h - 78, "center", -Math.PI / 2);
        silk(x, ESP_PINS_NZ[i], 15, X, 78, "center", -Math.PI / 2);
      }
      silk(x, "ESP32 DEVKIT", 26, 300, h / 2 - 20);
      silk(x, "30-PIN", 20, 300, h / 2 + 14);
      silk(x, "EN", 18, 60, 150); silk(x, "BOOT", 18, 60, h - 150);
      x.strokeStyle = "rgba(255,255,255,.8)"; x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12);
    });
    // ESP-WROOM-32 shield lid
    const shieldTex = canvasTex(512, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#e6e9ee"); g.addColorStop(1, "#b9bec6");
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = "rgba(40,44,52,.85)"; x.textAlign = "center";
      x.font = '700 56px "Inter", sans-serif'; x.fillText("ESP32-WROOM-32", w / 2, h * 0.38);
      x.font = '500 34px "Inter", sans-serif'; x.fillText("Wi-Fi + Bluetooth", w / 2, h * 0.52);
      x.font = '500 30px "JetBrains Mono", monospace'; x.fillText("CE  FCC  (module)", w / 2, h * 0.66);
      x.strokeStyle = "rgba(0,0,0,.15)"; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
    });
    const antTex = canvasTex(256, 512, (x, w, h) => {
      x.fillStyle = "#1a1c20"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "#b8934a"; x.lineWidth = 12; x.beginPath();
      let y = 60; x.moveTo(40, y);
      for (let i = 0; i < 5; i++) { x.lineTo(w - 40, y); y += 40; x.lineTo(w - 40, y); x.lineTo(40, y); y += 40; x.lineTo(40, y); }
      x.stroke();
    });
    // HX711 module (green)
    const HX_IN = ["E+", "E-", "A-", "A+", "B-", "B+"];
    const HX_OUT = ["GND", "DT", "SCK", "VCC"];
    const hxTex = canvasTex(680, 420, (x, w, h) => {
      x.fillStyle = "#0e6b3a"; x.fillRect(0, 0, w, h);
      traces(x, w, h, "rgba(20,130,70,.9)", 26);
      for (let i = 0; i < 6; i++) { const Y = h / 2 + (i - 2.5) * 50.8; x.fillStyle = "#d3b061"; x.beginPath(); x.arc(w - 50, Y, 15, 0, 7); x.fill(); silk(x, HX_IN[i], 20, w - 100, Y, "center"); }
      for (let i = 0; i < 4; i++) { const Y = h / 2 + (i - 1.5) * 50.8; x.fillStyle = "#d3b061"; x.beginPath(); x.arc(50, Y, 15, 0, 7); x.fill(); silk(x, HX_OUT[i], 20, 112, Y, "center"); }
      silk(x, "HX711", 40, w / 2, 48); silk(x, "24-BIT ADC", 18, w / 2, h - 36);
    });
    // OLED PCB back + glass
    const oledPcbTex = canvasTex(540, 560, (x, w, h) => {
      x.fillStyle = "#14398f"; x.fillRect(0, 0, w, h);
      traces(x, w, h, "rgba(40,90,190,.8)", 14);
      ["GND", "VCC", "SCL", "SDA"].forEach((s, i) => { const X = w / 2 + (i - 1.5) * 50.8; x.fillStyle = "#d3b061"; x.beginPath(); x.arc(X, 40, 14, 0, 7); x.fill(); silk(x, s, 18, X, 82); });
      x.fillStyle = "#cfd3d8"; [[30, 30], [w - 30, 30], [30, h - 30], [w - 30, h - 30]].forEach(([X, Y]) => { x.beginPath(); x.arc(X, Y, 16, 0, 7); x.fill(); x.fillStyle = "#14398f"; x.beginPath(); x.arc(X, Y, 9, 0, 7); x.fill(); x.fillStyle = "#cfd3d8"; });
    });
    // mini breadboard top
    const bbTex = canvasTex(900, 700, (x, w, h) => {
      x.fillStyle = "#f4f2ea"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#dedbd0"; x.fillRect(0, h / 2 - 18, w, 36);
      const cols = 17, rows = 10;
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        const X = 50 + c * 47.5, Y = (r < 5 ? 70 : 100) + r * 52;
        x.fillStyle = "#2b2b2b"; x.fillRect(X - 9, Y - 9, 18, 18);
      }
      x.fillStyle = "#9aa0a6"; x.font = '600 22px "JetBrains Mono"'; x.textAlign = "center";
      for (let c = 0; c < cols; c += 2) x.fillText(String(c + 1), 50 + c * 47.5, 30);
    });
    // load cell side decal (binocular hole) + label
    const lcSideTex = canvasTex(1024, 160, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#d3d7dd"); g.addColorStop(1, "#b5bac2");
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = "#1d2026";
      x.beginPath(); x.arc(w / 2 - 70, h / 2, 46, 0, 7); x.fill();
      x.beginPath(); x.arc(w / 2 + 70, h / 2, 46, 0, 7); x.fill();
      x.fillRect(w / 2 - 70, h / 2 - 16, 140, 32);
      x.fillStyle = "rgba(30,34,40,.8)"; x.font = '700 30px "Inter"'; x.textAlign = "left"; x.textBaseline = "middle";
      x.fillText("500 g", 40, h / 2);
      x.font = '700 40px "Inter"'; x.fillText("↓", w - 90, h / 2);
    });
    // pot top: crimped can with B10K stamp
    const potTopTex = canvasTex(256, 256, (x, w, h) => {
      const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
      g.addColorStop(0, "#d9dde2"); g.addColorStop(0.85, "#b9bec5"); g.addColorStop(1, "#8f949b");
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = "rgba(30,35,45,.7)"; x.font = '800 34px "Inter"'; x.textAlign = "center";
      x.fillText("B10K", w / 2, h * 0.84);
    });
    const knurlTex = canvasTex(256, 64, (x, w, h) => {
      for (let i = 0; i < 32; i++) { x.fillStyle = i % 2 ? "#9da3ab" : "#e2e5e9"; x.fillRect(i * 8, 0, 8, h); }
    });
    const boxLabelTex = canvasTex(640, 200, (x, w, h) => {
      x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#0a1f3d"; x.fillRect(0, 0, 26, h);
      x.fillStyle = "#0a1f3d"; x.font = '800 64px "Inter"'; x.textBaseline = "middle"; x.fillText("POT 10 kΩ", 60, 72);
      x.fillStyle = "#0094b8"; x.font = '700 36px "Inter"'; x.fillText("BIN A1 · 20 pcs max", 60, 144);
    });
    const frontPlateTex = canvasTex(1024, 128, (x, w, h) => {
      x.fillStyle = "rgba(255,255,255,0)"; x.clearRect(0, 0, w, h);
      x.fillStyle = "rgba(10,31,61,.85)"; x.font = '800 54px "Inter"'; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText("SMART INVENTORY", w / 2, h / 2);
    });
    // the mat label follows the presentation language (see js/i18n.js)
    const drawMat = (x, w, h) => {
      const ar = document.documentElement.lang === "ar";
      x.fillStyle = "#26496f"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(255,255,255,.08)"; x.lineWidth = 2;
      for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); }
      x.save(); x.fillStyle = "rgba(255,255,255,.75)"; x.textBaseline = "alphabetic";
      if (ar) { x.direction = "rtl"; x.textAlign = "right"; }
      const X = ar ? w - 22 : 22;
      x.font = '700 26px "Inter"'; x.fillText(ar ? "القطع المسحوبة" : "REMOVED PARTS", X, 44);
      x.font = '500 18px "Inter"'; x.fillText(ar ? "انقر على قطعة لإعادتها إلى الصندوق" : "click a part to return it to the bin", X, 74);
      x.restore();
    };
    const mat2Tex = canvasTex(512, 512, drawMat);
    document.addEventListener("langchange", () => {
      const redraw = () => { const c = mat2Tex.canvas; drawMat(c.getContext("2d"), c.width, c.height); mat2Tex.needsUpdate = true; };
      redraw();
      if (document.fonts) document.fonts.load('700 26px "Inter"', "القطع").then(redraw, () => {});
    });

    const PCB = {
      esp: new THREE.MeshStandardMaterial({ map: espTex, roughness: 0.55, metalness: 0.1 }),
      espSide: new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.6 }),
      shield: new THREE.MeshStandardMaterial({ map: shieldTex, metalness: 0.9, roughness: 0.35 }),
      ant: new THREE.MeshStandardMaterial({ map: antTex, roughness: 0.5 }),
      hx: new THREE.MeshStandardMaterial({ map: hxTex, roughness: 0.5 }),
      hxSide: new THREE.MeshStandardMaterial({ color: 0x0b5a30, roughness: 0.6 }),
      oled: new THREE.MeshStandardMaterial({ map: oledPcbTex, roughness: 0.5 }),
      oledSide: new THREE.MeshStandardMaterial({ color: 0x14398f, roughness: 0.6 }),
      bb: new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.7 }),
      bbSide: new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.7 }),
    };
    function pcbMats(top, side) { return [side, side, top, side, side, side]; }

    /* ======================================================================
       ASSEMBLY GROUPS (each one moves independently in the exploded view)
       ====================================================================== */
    const P = {};
    P.base = group(root, "base");
    P.wallF = group(root, "wallF"); P.wallB = group(root, "wallB"); P.wallL = group(root, "wallL"); P.wallR = group(root, "wallR");
    P.lid = group(root, "lid");
    P.lowerSpacer = group(root, "lowerSpacer");
    P.loadcell = group(root, "loadcell");
    P.upperSpacer = group(root, "upperSpacer");
    P.platform = group(root, "platform");
    P.bin = group(root, "bin");
    P.electronics = group(root, "electronics");
    P.wires = group(root, "wires");
    P.mat = group(root, "mat");

    const EX = 9, EZ = 7.5, BASE_T = 0.5, WALL_T = 0.3, WALL_TOP = 5.5, LID_T = 0.3;
    const GAP = 0.3, PLAT_T = 0.5;
    const PLAT_Y = WALL_TOP + LID_T + GAP;            // underside of platform (6.1)
    const BIN_Y = PLAT_Y + PLAT_T;                     // underside of bin (6.6)
    const BIN_W = 15, BIN_D = 12, BIN_H = 8, BIN_T = 0.3;
    const FLOOR = BIN_Y + BIN_T;                       // inner floor of bin (6.9)

    function acrylicPanel(w, h, d, mat, edgeMat, x, y, z, parent) {
      const g = new THREE.BoxGeometry(w, h, d);
      const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = false;
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat); m.add(e);
      parent.add(m); return m;
    }

    /* ---------------- lower enclosure (fixed) ---------------- */
    acrylicPanel(EX * 2, BASE_T, EZ * 2, M.acrylicBase, M.edgeBase, 0, BASE_T / 2, 0, P.base);
    // rubber feet
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => cyl(0.7, 0.7, 0.25, 24, M.rubber, sx * (EX - 1.2), -0.12, sz * (EZ - 1.2), P.base));
    const wallH = WALL_TOP - BASE_T, wallY = BASE_T + wallH / 2;
    acrylicPanel(EX * 2, wallH, WALL_T, M.acrylicBase, M.edgeBase, 0, wallY, EZ - WALL_T / 2, P.wallF);
    acrylicPanel(EX * 2, wallH, WALL_T, M.acrylicBase, M.edgeBase, 0, wallY, -EZ + WALL_T / 2, P.wallB);
    acrylicPanel(WALL_T, wallH, EZ * 2 - WALL_T * 2, M.acrylicBase, M.edgeBase, -EX + WALL_T / 2, wallY, 0, P.wallL);
    acrylicPanel(WALL_T, wallH, EZ * 2 - WALL_T * 2, M.acrylicBase, M.edgeBase, EX - WALL_T / 2, wallY, 0, P.wallR);
    // front name plate (engraved look) on the front wall
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(8, 1), new THREE.MeshBasicMaterial({ map: frontPlateTex, transparent: true, depthWrite: false }));
    plate.position.set(0, 1.25, EZ + 0.01); P.wallF.add(plate);
    // USB access slot (left wall) + vent slots (right wall) as dark insets
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.25, 2.2), M.black); s.position.set(EX + 0.001, 2 + i * 0.6, -3.5); s.material = new THREE.MeshBasicMaterial({ color: 0x0b1b33, transparent: true, opacity: 0.35 }); P.wallR.add(s); }

    // lid with a cut-out around the upper spacer (x 1.6…4.6, z −1.3…1.3)
    const HOLE = { x0: 1.5, x1: 4.7, z0: -1.4, z1: 1.4 };
    const lidY = WALL_TOP + LID_T / 2;
    acrylicPanel(HOLE.x0 + EX, LID_T, EZ * 2, M.acrylicBase, M.edgeBase, (-EX + HOLE.x0) / 2, lidY, 0, P.lid);
    acrylicPanel(EX - HOLE.x1, LID_T, EZ * 2, M.acrylicBase, M.edgeBase, (HOLE.x1 + EX) / 2, lidY, 0, P.lid);
    acrylicPanel(HOLE.x1 - HOLE.x0, LID_T, EZ + HOLE.z0, M.acrylicBase, M.edgeBase, (HOLE.x0 + HOLE.x1) / 2, lidY, (-EZ + HOLE.z0) / 2, P.lid);
    acrylicPanel(HOLE.x1 - HOLE.x0, LID_T, EZ - HOLE.z1, M.acrylicBase, M.edgeBase, (HOLE.x0 + HOLE.x1) / 2, lidY, (HOLE.z1 + EZ) / 2, P.lid);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      cyl(0.32, 0.32, 0.12, 20, M.steel, sx * (EX - 0.6), WALL_TOP + LID_T + 0.06, sz * (EZ - 0.6), P.lid);
      // corner posts holding the lid
      cyl(0.35, 0.35, wallH, 6, M.brass, sx * (EX - 0.6), wallY, sz * (EZ - 0.6), P.base);
    });

    /* ---------------- load cell + spacers ---------------- */
    const LC_L = 8, LC_S = 1.27, LS_H = 1.0;
    const LC_Y = BASE_T + LS_H + LC_S / 2;   // centre height (2.135)
    const lcTop = LC_Y + LC_S / 2;           // 2.77
    // lower spacer (fixed end, x −4 … −2.2)
    box(1.8, LS_H, LC_S, M.alu, -3.1, BASE_T + LS_H / 2, 0, P.lowerSpacer);
    [-3.6, -2.6].forEach((x) => cyl(0.28, 0.28, 0.1, 6, M.steel, x, -0.05, 0, P.lowerSpacer)); // bolt heads under base
    // bar
    const lcSideMat = new THREE.MeshStandardMaterial({ map: lcSideTex, metalness: 0.75, roughness: 0.35 });
    const lc = new THREE.Mesh(new THREE.BoxGeometry(LC_L, LC_S, LC_S), [M.alu, M.alu, M.alu, M.alu, lcSideMat, lcSideMat]);
    lc.position.set(0, LC_Y, 0); lc.castShadow = lc.receiveShadow = true; P.loadcell.add(lc);
    [-3.6, -2.6, 2.6, 3.6].forEach((x) => cyl(0.26, 0.26, 0.02, 20, M.black, x, lcTop + 0.005, 0, P.loadcell));
    rbox(1.7, 0.16, 0.95, 0.07, M.potting, 0, lcTop + 0.06, 0, P.loadcell); // strain gauges under potting
    // cable gland on the fixed end
    const gland = cyl(0.22, 0.22, 0.6, 16, M.rubber, -LC_L / 2 - 0.25, LC_Y + 0.25, 0, P.loadcell); gland.rotation.z = Math.PI / 2;
    // upper spacer (free end, x 2.2 … 4.0) up to the platform, passes through the lid cut-out
    const usH = PLAT_Y - lcTop;
    box(1.8, usH, LC_S, M.alu, 3.1, lcTop + usH / 2, 0, P.upperSpacer);
    [2.6, 3.6].forEach((x) => cyl(0.28, 0.28, 0.1, 6, M.steel, x, PLAT_Y + PLAT_T + 0.05, 0, P.platform)); // countersunk bolts in platform

    /* ---------------- floating platform + bin ---------------- */
    acrylicPanel(16, PLAT_T, 13, M.platform, M.edge, 0, PLAT_Y + PLAT_T / 2, 0, P.platform);
    // bin: bottom + 4 walls
    acrylicPanel(BIN_W, BIN_T, BIN_D, M.acrylic, M.edge, 0, BIN_Y + BIN_T / 2, 0, P.bin);
    const bwY = BIN_Y + BIN_T + (BIN_H - BIN_T) / 2, bwH = BIN_H - BIN_T;
    acrylicPanel(BIN_W, bwH, BIN_T, M.acrylic, M.edge, 0, bwY, BIN_D / 2 - BIN_T / 2, P.bin);
    acrylicPanel(BIN_W, bwH, BIN_T, M.acrylic, M.edge, 0, bwY, -BIN_D / 2 + BIN_T / 2, P.bin);
    acrylicPanel(BIN_T, bwH, BIN_D - 2 * BIN_T, M.acrylic, M.edge, -BIN_W / 2 + BIN_T / 2, bwY, 0, P.bin);
    acrylicPanel(BIN_T, bwH, BIN_D - 2 * BIN_T, M.acrylic, M.edge, BIN_W / 2 - BIN_T / 2, bwY, 0, P.bin);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.5), new THREE.MeshStandardMaterial({ map: boxLabelTex, roughness: 0.6 }));
    label.position.set(-4.4, BIN_Y + BIN_H - 1.4, BIN_D / 2 + 0.01); P.bin.add(label);

    /* ---------------- electronics ---------------- */
    const E = P.electronics;
    function standoff(x, z, h, parent) { cyl(0.22, 0.22, h, 6, M.brass, x, BASE_T + h / 2, z, parent || E); }
    function headerRow(n, x0, dx, z, y, dirX, parent) {
      // black plastic strip + gold pins pointing up
      const len = n * 0.254;
      const strip = box(dirX ? len : 0.25, 0.25, dirX ? 0.25 : len, M.black, 0, y + 0.125, 0, parent);
      if (dirX) strip.position.set(x0 + dx * (n - 1) / 2, y + 0.125, z); else strip.position.set(z, y + 0.125, x0 + dx * (n - 1) / 2);
      const pins = [];
      for (let i = 0; i < n; i++) {
        const p = box(0.064, 0.6, 0.064, M.gold, 0, 0, 0, parent);
        if (dirX) p.position.set(x0 + dx * i, y + 0.3, z); else p.position.set(z, y + 0.3, x0 + dx * i);
        pins.push(p.position.clone().setY(y + 0.6));
      }
      return pins;
    }

    // --- ESP32 DevKit: x −6.4 … −1.2, z 3.3 … 6.1, USB toward −x
    const esp = group(E, "esp32");
    const ESP = { cx: -3.8, cz: 4.7, y: BASE_T + 0.8 };
    [[-6.1, 3.55], [-1.5, 3.55], [-6.1, 5.85], [-1.5, 5.85]].forEach(([x, z]) => standoff(x, z, 0.8, esp));
    const espBoard = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 2.8), pcbMats(PCB.esp, PCB.espSide));
    espBoard.position.set(ESP.cx, ESP.y + 0.08, ESP.cz); espBoard.castShadow = espBoard.receiveShadow = true; esp.add(espBoard);
    const topY = ESP.y + 0.16;
    // WROOM module: shield + antenna (antenna at +x end)
    box(1.75, 0.08, 1.8, PCB.ant, ESP.cx + 1.0 + 0.0, topY + 0.04, ESP.cz, esp).material = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.5 });
    const shield = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 1.65), [M.nickel, M.nickel, PCB.shield, M.nickel, M.nickel, M.nickel]);
    shield.position.set(ESP.cx + 0.6, topY + 0.24, ESP.cz); shield.castShadow = true; esp.add(shield);
    const ant = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 1.8), [PCB.espSide, PCB.espSide, PCB.ant, PCB.espSide, PCB.espSide, PCB.espSide]);
    ant.position.set(ESP.cx + 1.82, topY + 0.045, ESP.cz); esp.add(ant);
    // micro-USB connector at −x end
    box(0.55, 0.28, 0.75, M.steel, ESP.cx - 2.55, topY + 0.14, ESP.cz, esp);
    // buttons, regulator, LEDs
    [[ESP.cx - 2.05, ESP.cz - 0.95], [ESP.cx - 2.05, ESP.cz + 0.95]].forEach(([x, z]) => { box(0.5, 0.15, 0.35, M.steel, x, topY + 0.07, z, esp); box(0.22, 0.12, 0.16, M.black, x, topY + 0.2, z, esp); });
    box(0.65, 0.16, 0.35, M.chip, ESP.cx - 1.3, topY + 0.08, ESP.cz + 0.35, esp);
    box(0.36, 0.1, 0.25, M.chip, ESP.cx - 1.3, topY + 0.05, ESP.cz - 0.45, esp);
    const espPwrLed = box(0.12, 0.07, 0.08, M.ledOff, ESP.cx - 1.75, topY + 0.035, ESP.cz + 0.6, esp);
    const espBlueLed = box(0.12, 0.07, 0.08, M.ledOff, ESP.cx - 1.75, topY + 0.035, ESP.cz - 0.6, esp);
    // header pins (up) — index 0 at +x end
    const espPinsPZ = headerRow(15, ESP.cx + 7 * 0.254, -0.254, ESP.cz + 1.25, topY, true, esp);
    const espPinsNZ = headerRow(15, ESP.cx + 7 * 0.254, -0.254, ESP.cz - 1.25, topY, true, esp);
    const espPin = (name, row) => { const arr = row === "+z" ? ESP_PINS_PZ : ESP_PINS_NZ; const pins = row === "+z" ? espPinsPZ : espPinsNZ; return pins[arr.indexOf(name)]; };

    // --- HX711: x −7.9 … −4.5 (long axis x), z −1.3 … 0.8. 4-pin end at −x, 6-pin end at +x
    const hx = group(E, "hx711");
    const HX = { cx: -6.2, cz: -0.25, y: BASE_T + 0.7 };
    [[-7.6, -1.0], [-4.8, -1.0], [-7.6, 0.5], [-4.8, 0.5]].forEach(([x, z]) => standoff(x, z, 0.7, hx));
    const hxBoard = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 2.1), pcbMats(PCB.hx, PCB.hxSide));
    hxBoard.position.set(HX.cx, HX.y + 0.08, HX.cz); hxBoard.castShadow = hxBoard.receiveShadow = true; hx.add(hxBoard);
    const hxTop = HX.y + 0.16;
    box(1.0, 0.16, 0.62, M.chip, HX.cx, hxTop + 0.08, HX.cz, hx); // SOP-16
    for (let i = 0; i < 8; i++) { box(0.04, 0.05, 0.12, M.tin, HX.cx - 0.44 + i * 0.127, hxTop + 0.02, HX.cz - 0.37, hx); box(0.04, 0.05, 0.12, M.tin, HX.cx - 0.44 + i * 0.127, hxTop + 0.02, HX.cz + 0.37, hx); }
    [[-0.9, 0.55], [-0.6, 0.55], [0.7, 0.6], [0.9, -0.6], [-0.8, -0.6]].forEach(([dx, dz]) => box(0.2, 0.08, 0.12, M.smd, HX.cx + dx, hxTop + 0.04, HX.cz + dz, hx));
    box(0.35, 0.18, 0.25, M.chip, HX.cx + 0.85, hxTop + 0.09, HX.cz + 0.1, hx); // transistor
    const hxOutPins = headerRow(4, HX.cz - 1.5 * 0.254, 0.254, HX.cx - 1.45, hxTop, false, hx);   // GND, DT, SCK, VCC (−z → +z)
    const hxInPins = headerRow(6, HX.cz - 2.5 * 0.254, 0.254, HX.cx + 1.45, hxTop, false, hx);    // E+, E−, A−, A+, B−, B+
    const hxPin = (n) => HX_OUT.includes(n) ? hxOutPins[HX_OUT.indexOf(n)] : hxInPins[HX_IN.indexOf(n)];

    // --- mini breadboard (3.3 V and GND distribution) x 2.6 … 7.1, z 2.6 … 6.1
    const bb = group(E, "breadboard");
    const BB = { cx: 4.85, cz: 4.35, h: 0.85 };
    const bbM = new THREE.Mesh(new THREE.BoxGeometry(4.5, BB.h, 3.5), pcbMats(PCB.bb, PCB.bbSide));
    bbM.position.set(BB.cx, BASE_T + BB.h / 2, BB.cz); bbM.castShadow = bbM.receiveShadow = true; bb.add(bbM);
    const bbTopY = BASE_T + BB.h;
    // hole (col, row) → world. cols 0..16 along x, rows 0..9 along z (−z → +z)
    const bbHole = (c, r) => new THREE.Vector3(BB.cx - 2.25 + (50 + c * 47.5) / 900 * 4.5, bbTopY, BB.cz - 1.75 + ((r < 5 ? 70 : 100) + r * 52) / 700 * 3.5);

    // --- OLED on the front wall (inside), screen facing +z
    const oled = group(P.wallF, "oled");
    const OL = { cx: 0, cy: 3.15, z: EZ - WALL_T - 0.05 };
    const oledPcb = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.8, 0.12), [PCB.oledSide, PCB.oledSide, PCB.oledSide, PCB.oledSide, PCB.oledSide, PCB.oled]);
    oledPcb.position.set(OL.cx, OL.cy, OL.z - 0.2); oledPcb.castShadow = true; oled.add(oledPcb);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.66, 1.93, 0.12), M.blackGloss);
    glass.position.set(OL.cx, OL.cy - 0.12, OL.z - 0.08); oled.add(glass);
    // screen texture (live OLED image)
    const oledCanvas = document.createElement("canvas"); oledCanvas.width = 512; oledCanvas.height = 256;
    const oledTex = new THREE.CanvasTexture(oledCanvas); oledTex.colorSpace = THREE.SRGBColorSpace; oledTex.anisotropy = maxAniso;
    const screenMat = new THREE.MeshBasicMaterial({ map: oledTex, toneMapped: false });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.17, 1.09), screenMat);
    screen.position.set(OL.cx, OL.cy - 0.02, OL.z - 0.015); oled.add(screen);
    // mounting screws through the front wall
    [[-1.1, -1.15], [1.1, -1.15], [-1.1, 1.15], [1.1, 1.15]].forEach(([dx, dy]) => { const s = cyl(0.13, 0.13, 0.55, 12, M.steel, OL.cx + dx, OL.cy + dy, EZ - 0.25, oled); s.rotation.x = Math.PI / 2; });
    // pins at the top edge, pointing back (−z): GND, VCC, SCL, SDA (left→right seen from the front)
    const oledPins = {};
    ["GND", "VCC", "SCL", "SDA"].forEach((n, i) => {
      const x = OL.cx + (i - 1.5) * 0.254, y = OL.cy + 1.22;
      const p = box(0.064, 0.064, 0.6, M.gold, x, y, OL.z - 0.5, oled);
      oledPins[n] = new THREE.Vector3(x, y, OL.z - 0.8);
    });
    box(1.02, 0.25, 0.25, M.black, OL.cx, OL.cy + 1.22, OL.z - 0.38, oled);

    // --- Power bank: x −7.0 … 2.0, z −7.0 … −1.6, port at −x end
    const pb = group(E, "powerbank");
    const PB = { cx: -2.5, cz: -4.3, y: BASE_T + 0.75 };
    const pbBody = rbox(9, 1.5, 5.4, 0.45, M.pbank, PB.cx, PB.y, PB.cz, pb);
    box(0.08, 0.28, 0.95, M.steel, PB.cx - 4.53, PB.y + 0.1, PB.cz, pb); // USB-A port
    const pbLeds = [];
    for (let i = 0; i < 4; i++) pbLeds.push(cyl(0.09, 0.09, 0.04, 12, M.ledOff, PB.cx - 3.6 + i * 0.32, PB.y + 0.76, PB.cz + 1.9, pb));
    const pbBtn = cyl(0.22, 0.22, 0.08, 20, M.black, PB.cx - 3.9, PB.y + 0.76, PB.cz + 1.2, pb);
    const pbLabel = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 140, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "rgba(255,255,255,.8)"; x.font = '800 54px "Inter"'; x.textBaseline = "middle"; x.fillText("POWER BANK", 10, 48); x.font = '600 30px "Inter"'; x.fillStyle = "rgba(150,220,240,.85)"; x.fillText("5 V ⎓ USB OUT", 10, 108); }), transparent: true, depthWrite: false }));
    pbLabel.rotation.x = -Math.PI / 2; pbLabel.position.set(PB.cx + 1.0, PB.y + 0.76, PB.cz); pb.add(pbLabel);
    pb.traverse((o) => { o.userData.action = "power"; });

    /* ---------------- wires ---------------- */
    const WIRE = { red: 0xd92b2b, black: 0x1e2228, yellow: 0xeab308, orange: 0xf97316, blue: 0x2563eb, purple: 0x9333ea, green: 0x16a34a, white: 0xf1f1f1 };
    const wireMats = {}; Object.entries(WIRE).forEach(([k, c]) => { wireMats[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.05 }); });
    function wire(points, color, r) {
      const curve = new THREE.CatmullRomCurve3(points, false, "centripetal", 0.5);
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(40, points.length * 18), r || 0.055, 8, false), wireMats[color]);
      m.castShadow = true; P.wires.add(m);
      return m;
    }
    function housing(p, color) { // dupont housing on a pin
      const h = box(0.24, 0.55, 0.24, M.black, p.x, p.y + 0.02, p.z, P.wires); return h;
    }
    const up = (p, dy) => p.clone().add(new THREE.Vector3(0, dy, 0));
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const H1 = 2.55; // routing height inside the enclosure

    function jumper(a, b, color, via) {
      housing(a); housing(b);
      const pts = [up(a, 0.3), up(a, 0.75)];
      (via || []).forEach((v) => pts.push(v));
      pts.push(up(b, 0.75), up(b, 0.3));
      return wire(pts, color);
    }
    // ESP32 3V3 / GND → breadboard
    jumper(espPin("3V3", "+z"), bbHole(2, 9), "red", [V(-5.4, H1 + 0.2, 6.55), V(0.2, H1, 6.45), V(2.9, H1, 6.4)]);
    jumper(espPin("GND", "+z"), bbHole(5, 9), "black", [V(-5.1, H1 + 0.35, 6.75), V(0.2, H1 + 0.15, 6.65), V(3.8, H1 + 0.1, 6.55)]);
    // breadboard → HX711 VCC / GND (route behind the ESP32, over the load cell end)
    jumper(bbHole(2, 0), hxPin("VCC"), "red", [V(3.4, H1 + 0.3, 1.7), V(-1.0, H1 + 0.4, 1.9), V(-7.5, H1 + 0.4, 1.4)]);
    jumper(bbHole(5, 0), hxPin("GND"), "black", [V(4.6, H1 + 0.45, 1.55), V(-1.0, H1 + 0.55, 1.65), V(-8.2, H1 + 0.5, 0.6)]);
    // breadboard → OLED VCC / GND
    jumper(bbHole(2, 4), oledPins.VCC, "red", [V(2.3, H1 + 1.2, 5.6)]);
    jumper(bbHole(5, 4), oledPins.GND, "black", [V(2.6, H1 + 1.4, 5.9)]);
    // signals
    jumper(espPin("D32", "-z"), hxPin("DT"), "yellow", [V(-3.4, H1 + 0.05, 2.6), V(-6.3, H1 + 0.1, 1.9), V(-8.1, H1, 0.4)]);
    jumper(espPin("D33", "-z"), hxPin("SCK"), "orange", [V(-3.7, H1 - 0.1, 2.75), V(-6.5, H1 - 0.05, 2.1), V(-8.3, H1 - 0.1, 0.5)]);
    jumper(espPin("D21", "+z"), oledPins.SDA, "blue", [V(-2.4, H1 + 0.9, 6.35), V(0.2, H1 + 1.6, 6.3)]);
    jumper(espPin("D22", "+z"), oledPins.SCL, "purple", [V(-1.8, H1 + 0.75, 6.25), V(-0.1, H1 + 1.45, 6.2)]);
    // load-cell leads (from the fixed end gland) → HX711 E+/E−/A+/A−
    const glandOut = V(-LC_L / 2 - 0.55, LC_Y + 0.25, 0);
    [["E+", "red"], ["E-", "black"], ["A+", "green"], ["A-", "white"]].forEach(([pin, c], i) => {
      const t = hxPin(pin); housing(t);
      wire([glandOut.clone().add(V(0, 0, (i - 1.5) * 0.08)), V(-4.65, LC_Y + 0.35, (i - 1.5) * 0.14), V(-4.4, hxTop + 1.25, t.z), up(t, 0.75), up(t, 0.3)], c, 0.045);
    });
    // USB cable: power bank USB-A (−x end) → ESP32 micro-USB (−x end)
    const usbA = V(PB.cx - 4.53 - 0.55, PB.y + 0.1, PB.cz);
    box(1.1, 0.45, 0.85, M.black, usbA.x + 0.05, usbA.y, usbA.z, P.wires);
    const microB = V(ESP.cx - 2.55 - 0.75, topY + 0.14, ESP.cz);
    box(1.0, 0.4, 0.75, M.black, microB.x + 0.05, microB.y, microB.z, P.wires);
    wire([V(usbA.x - 0.5, usbA.y, usbA.z), V(-8.2, usbA.y + 0.2, usbA.z + 0.6), V(-8.25, 1.3, 0.2), V(-8.1, 1.5, 3.4), V(microB.x - 0.45, microB.y, microB.z)], "black", 0.12);

    /* ---------------- potentiometers ---------------- */
    const potGeo = {
      back: new THREE.CylinderGeometry(0.8, 0.8, 0.12, 40),
      body: new THREE.CylinderGeometry(0.8, 0.8, 0.7, 48),
      rim: new THREE.TorusGeometry(0.77, 0.035, 8, 48),
      bush: new THREE.CylinderGeometry(0.35, 0.35, 0.7, 28),
      nut: new THREE.CylinderGeometry(0.52, 0.52, 0.16, 6),
      shaft: new THREE.CylinderGeometry(0.3, 0.3, 1.5, 32),
      slot: new THREE.BoxGeometry(0.62, 0.06, 0.07),
      lug: new THREE.BoxGeometry(0.2, 0.03, 0.6),
      tab: new THREE.BoxGeometry(0.12, 0.2, 0.12),
    };
    const potMat = {
      back: new THREE.MeshStandardMaterial({ color: 0x5b3b22, roughness: 0.6 }),
      can: new THREE.MeshStandardMaterial({ color: 0xc4c9cf, metalness: 0.92, roughness: 0.3 }),
      canTop: new THREE.MeshStandardMaterial({ map: potTopTex, metalness: 0.85, roughness: 0.32 }),
      shaft: new THREE.MeshStandardMaterial({ map: knurlTex, metalness: 0.9, roughness: 0.3 }),
    };
    function makePot() {
      const g = new THREE.Group();
      const add = (geo, mat, y, rotX) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; if (rotX) m.rotation.x = rotX; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
      add(potGeo.back, potMat.back, -0.41);
      add(potGeo.body, [potMat.can, potMat.canTop, potMat.can], 0);
      add(potGeo.rim, potMat.can, 0.35, Math.PI / 2);
      add(potGeo.bush, M.nickel, 0.7);
      add(potGeo.nut, M.nickel, 0.62);
      add(potGeo.shaft, potMat.shaft, 1.8);
      add(potGeo.slot, M.black, 2.53);
      const tab = add(potGeo.tab, potMat.can, 0.45); tab.position.x = 0.62;
      [-0.5, 0, 0.5].forEach((x) => { const l = add(potGeo.lug, M.tin, -0.4); l.position.set(x, -0.4, -1.05); });
      return g;
    }
    // slot layout: 5 × 4 grid inside the bin, standing on the back plate
    const rng = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const slotTf = [], matTf = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
      const x = -5.76 + c * 2.88 + (rng() - 0.5) * 0.5, z = -4.27 + r * 2.85 + (rng() - 0.5) * 0.4;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rng() - 0.5) * 0.18, rng() * Math.PI * 2, (rng() - 0.5) * 0.18));
      slotTf.push({ p: new THREE.Vector3(x, FLOOR + 0.47, z), q });
    }
    // removed-parts mat on the bench (right of the device)
    const MAT = { cx: 18.5, cz: 0, w: 12, d: 14.5 };
    const matMesh = new THREE.Mesh(new THREE.BoxGeometry(MAT.w, 0.2, MAT.d), [M.mat, M.mat, new THREE.MeshStandardMaterial({ map: mat2Tex, roughness: 0.9 }), M.mat, M.mat, M.mat]);
    matMesh.position.set(MAT.cx, 0.1, MAT.cz); matMesh.receiveShadow = true; P.mat.add(matMesh);
    for (let i = 0; i < 20; i++) {
      const c = i % 4, r = Math.floor(i / 4);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rng() * Math.PI * 2, 0));
      matTf.push({ p: new THREE.Vector3(MAT.cx - 4.2 + c * 2.8, 0.2 + 0.47, MAT.cz - 4.6 + r * 2.6 + 1.2), q });
    }
    const pots = [];
    for (let i = 0; i < 20; i++) {
      const g = makePot(); g.userData.potIndex = i;
      g.traverse((o) => { o.userData.potIndex = i; });
      g.position.copy(slotTf[i].p); g.quaternion.copy(slotTf[i].q);
      root.add(g);
      pots.push({ obj: g, where: "box", anim: null });
    }

    // hover ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.07, 10, 48), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9, toneMapped: false }));
    ring.rotation.x = Math.PI / 2; ring.visible = false; root.add(ring);

    /* ---------------- exploded view ---------------- */
    const explodeMap = [
      [P.bin, V(0, 15, 0)], [P.platform, V(0, 10, 0)], [P.upperSpacer, V(0, 6.5, 0)], [P.lid, V(0, 8, 0)],
      [P.loadcell, V(0, 3.6, 0)], [P.lowerSpacer, V(0, 1.4, 0)],
      [P.wallF, V(0, 0, 7)], [P.wallB, V(0, 0, -7)], [P.wallL, V(-7, 0, 0)], [P.wallR, V(7, 0, 0)],
      [P.electronics, V(0, 0, 0)], [P.base, V(0, 0, 0)],
    ];
    let explode = 0;
    function setExplode(f) {
      explode = f;
      explodeMap.forEach(([g, off]) => g.position.copy(off).multiplyScalar(f));
      P.wires.visible = f < 0.02;
    }
    const binOffset = () => V(0, 15 * explode, 0);

    /* ---------------- power state visuals ---------------- */
    const glow = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.2, toneMapped: false });
    const LEDS = { red: glow(0xff3030), blue: glow(0x3aa0ff), cyan: glow(0x22d3ee) };
    function setPowerVisual(on, active) {
      espPwrLed.material = on ? LEDS.red : M.ledOff;
      espBlueLed.material = on && active ? LEDS.blue : M.ledOff;
      pbLeds.forEach((l, i) => { l.material = on && i < 3 ? LEDS.cyan : M.ledOff; });
    }

    /* ---------------- label anchors (design view) ---------------- */
    // order = priority when labels would overlap
    const anchors = [
      { key: "gap", text: "3 mm isolation gap", obj: P.platform, at: V(8, PLAT_Y - 0.15, 6.5), exploded: false },
      { key: "oled", text: "OLED SSD1306 (front)", obj: P.wallF, at: V(0, OL.cy + 1.4, EZ) },
      { key: "box", text: "Acrylic bin 15×12×8 cm", obj: P.bin, at: V(6.5, BIN_Y + BIN_H + 0.3, -4) },
      { key: "pots", text: "20 × potentiometer 10 kΩ", obj: P.bin, at: V(-3, FLOOR + 3.3, -1) },
      { key: "platform", text: "Floating platform", obj: P.platform, at: V(-8, PLAT_Y + 0.5, 6.5) },
      { key: "loadcell", text: "Bar load cell (500 g prelim.)", obj: P.loadcell, at: V(0.8, lcTop + 0.2, 0), exploded: true },
      { key: "upper", text: "Upper spacer (free end)", obj: P.upperSpacer, at: V(3.1, PLAT_Y - 0.6, 0.6), exploded: true },
      { key: "lower", text: "Lower spacer (fixed end)", obj: P.lowerSpacer, at: V(-3.1, BASE_T + 1.0, 0.6), exploded: true },
      { key: "lid", text: "Fixed lid with cut-out", obj: P.lid, at: V(-6, WALL_TOP + 0.4, -6), exploded: true },
      { key: "esp32", text: "ESP32-WROOM-32", obj: P.electronics, at: V(-3.2, topY + 0.5, 4.6) },
      { key: "power", text: "5 V power bank", obj: P.electronics, at: V(0.5, PB.y + 0.8, -4.3) },
      { key: "hx711", text: "HX711 24-bit ADC", obj: P.electronics, at: V(-6.2, hxTop + 0.3, -0.9) },
      { key: "bb", text: "Mini breadboard (3.3 V / GND)", obj: P.electronics, at: V(4.85, bbTopY + 0.2, 4.3) },
      { key: "enclosure", text: "Fixed lower enclosure", obj: P.wallR, at: V(EX, 4.6, 4) },
    ];
    const partHighlight = {
      box: [P.bin], platform: [P.platform], loadcell: [P.loadcell, P.upperSpacer, P.lowerSpacer],
      enclosure: [P.base, P.wallF, P.wallB, P.wallL, P.wallR, P.lid], electronics: [esp, hx, bb], oled: [oled], power: [pb],
    };

    setExplode(0);
    setPowerVisual(true, false);

    return {
      root, P, pots, slotTf, matTf, ring, oledCanvas, oledTex, anchors, partHighlight,
      setExplode, getExplode: () => explode, binOffset, setPowerVisual,
      dims: { FLOOR, PLAT_Y, BIN_Y, BIN_H, EX, EZ, WALL_TOP, MAT },
      oledScreen: screen,
    };
  };
})();
