/* ==========================================================================
   Shared 3D viewer. One WebGL renderer is moved between the slides that
   show the prototype (cover, simulation, design) so the model, its state and
   the GPU context are created once.
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});
  const THREE = window.THREE;

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const PRESETS = {
    cover:  { pos: V(31, 24, 39), target: V(0, 6.2, 0) },
    sim:    { pos: V(7, 25, 39), target: V(5.2, 5.2, 0) },
    oled:   { pos: V(1.5, 4.5, 21), target: V(0, 3.2, 7) },
    top:    { pos: V(0.01, 42, 12), target: V(0, 7, 0) },
    front:  { pos: V(0, 8, 44), target: V(0, 6.8, 0) },
    side:   { pos: V(44, 8, 0.01), target: V(0, 6.8, 0) },
    iso:    { pos: V(28, 23, 32), target: V(0, 6.5, 0) },
    plan:   { pos: V(0.01, 56, 0.02), target: V(0, 5, 0) },
  };

  const V3 = {
    ready: false, failed: false,
    host: null, mode: null,
    renderer: null, scene: null, camera: null, controls: null, model: null,
    camTween: null, explodeTarget: 0, explodeVal: 0,
    labelsOn: true, labelEls: [], hoverPot: -1, autoSpin: false,
    highlight: null,
  };

  function init() {
    if (V3.ready || V3.failed) return Promise.resolve();
    if (!THREE) { V3.failed = true; return Promise.resolve(); }
    const fontsReady = document.fonts ? Promise.all([
      document.fonts.load('700 20px "Inter"'), document.fonts.load('800 20px "Inter"'),
      document.fonts.load('600 20px "Inter"'), document.fonts.load('700 20px "JetBrains Mono"'),
      document.fonts.load('400 20px "JetBrains Mono"'),
    ]).catch(() => {}) : Promise.resolve();
    return fontsReady.then(() => {
      try { build(); V3.ready = true; }
      catch (e) { console.error(e); V3.failed = true; }
    });
  }

  function build() {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.setClearColor(0x000000, 0);
    V3.renderer = r;

    const scene = new THREE.Scene(); V3.scene = scene;
    const pmrem = new THREE.PMREMGenerator(r);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.9;

    const hemi = new THREE.HemisphereLight(0xffffff, 0x9fb3c8, 0.55); scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(14, 38, 22); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 100 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9eeefb, 0.9); rim.position.set(-25, 18, -20); scene.add(rim);

    // ground: soft shadow catcher
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.2 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    V3.ground = ground;

    // cover glow disc
    const gc = document.createElement("canvas"); gc.width = gc.height = 512;
    const gx = gc.getContext("2d");
    const grd = gx.createRadialGradient(256, 256, 20, 256, 256, 256);
    grd.addColorStop(0, "rgba(34,211,238,.55)"); grd.addColorStop(0.45, "rgba(34,211,238,.16)"); grd.addColorStop(1, "rgba(34,211,238,0)");
    gx.fillStyle = grd; gx.fillRect(0, 0, 512, 512);
    gx.strokeStyle = "rgba(103,232,249,.55)"; gx.lineWidth = 2;
    [150, 190, 230].forEach((rr) => { gx.beginPath(); gx.arc(256, 256, rr, 0, 7); gx.stroke(); });
    const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
    const glowDisc = new THREE.Mesh(new THREE.PlaneGeometry(58, 58), new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glowDisc.rotation.x = -Math.PI / 2; glowDisc.position.y = -0.3; scene.add(glowDisc); V3.glowDisc = glowDisc;

    const cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.5, 400); V3.camera = cam;
    const model = App.buildPrototype(THREE, r); V3.model = model;
    scene.add(model.root);

    // live OLED image → 3D screen
    App.OLED.addTarget(model.oledCanvas, { bg: "#020407", onPaint: () => { model.oledTex.needsUpdate = true; } });

    const controls = new THREE.OrbitControls(cam, r.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = 12; controls.maxDistance = 110;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.screenSpacePanning = true;
    V3.controls = controls;
    controls.addEventListener("start", () => { V3.camTween = null; });

    setupPicking();
    syncFromStore(true);

    App.store.on((type, d) => {
      if (type === "pot") animatePot(d.index, d.to, d.delay || 0);
      if (type === "reset") syncFromStore(true);
    });

    r.setAnimationLoop(loop);
  }

  /* ---------------- attach / modes ---------------- */
  function attach(host, mode) {
    init().then(() => {
      host.querySelectorAll(".loading3d").forEach((n) => n.remove());
      if (V3.failed) { showFallback(host); return; }
      if (V3.host !== host) host.insertBefore(V3.renderer.domElement, host.firstChild);
      V3.host = host; V3.mode = mode;
      const c = V3.controls;
      c.enabled = true;
      c.enableZoom = mode !== "cover";
      c.enablePan = mode !== "cover";
      c.autoRotate = mode === "cover" || V3.autoSpin; c.autoRotateSpeed = mode === "cover" ? 0.9 : 0.6;
      V3.glowDisc.visible = mode === "cover";
      V3.ground.material.opacity = mode === "cover" ? 0.35 : 0.2;
      V3.model.P.mat.visible = mode === "sim";
      V3.labelHost = mode === "design" ? host.querySelector(".labels3d") : null;
      if (mode !== "design") { setExplode(false, true); }
      buildLabels();
      resize();
      const p = mode === "cover" ? "cover" : mode === "sim" ? "sim" : (V3.designView || "iso");
      goTo(p, true);
      V3.renderer.domElement.style.cursor = "grab";
    });
  }

  function showFallback(host) {
    if (host.querySelector(".webgl-fallback")) return;
    const d = document.createElement("div"); d.className = "webgl-fallback"; d.style.display = "grid";
    d.innerHTML = "<div><b>3D view unavailable</b><br>This browser or device has WebGL disabled. The buttons, OLED, readings and dashboard still work. Try Chrome, Edge or Firefox with hardware acceleration enabled.</div>";
    host.appendChild(d);
  }

  function resize() {
    if (!V3.ready || !V3.host) return;
    const w = Math.max(1, V3.host.clientWidth), h = Math.max(1, V3.host.clientHeight);
    const scale = App.stageScale || 1;
    V3.renderer.setPixelRatio(Math.min(2.5, (window.devicePixelRatio || 1) * scale));
    V3.renderer.setSize(w, h, false);
    V3.renderer.domElement.style.width = "100%"; V3.renderer.domElement.style.height = "100%";
    V3.camera.aspect = w / h; V3.camera.updateProjectionMatrix();
  }

  function goTo(name, instant) {
    const p = PRESETS[name]; if (!p) return;
    let pos = p.pos.clone(), target = p.target.clone();
    if (V3.mode === "design" && V3.explodeTarget > 0.5) {
      // pull back and lift the target so the exploded stack fits
      const dir = pos.clone().sub(target); dir.multiplyScalar(1.45);
      target.y += 8; pos = target.clone().add(dir);
    }
    if (instant) { V3.camera.position.copy(pos); V3.controls.target.copy(target); V3.camera.lookAt(target); V3.camTween = null; return; }
    V3.camTween = { p0: V3.camera.position.clone(), t0: V3.controls.target.clone(), p1: pos, t1: target, s: performance.now(), d: 1100 };
  }

  function setExplode(on, instant) {
    V3.explodeTarget = on ? 1 : 0;
    if (instant) { V3.explodeVal = V3.explodeTarget; if (V3.model) V3.model.setExplode(V3.explodeVal); }
  }

  /* ---------------- potentiometer motion ---------------- */
  function targetFor(i, where) {
    const m = V3.model;
    if (where === "box") return { p: m.slotTf[i].p.clone().add(m.binOffset()), q: m.slotTf[i].q };
    return { p: m.matTf[i].p.clone(), q: m.matTf[i].q };
  }
  function animatePot(i, to, delay) {
    if (!V3.ready) return;
    const pot = V3.model.pots[i];
    pot.where = to;
    pot.anim = { p0: pot.obj.position.clone(), q0: pot.obj.quaternion.clone(), s: performance.now() + delay, d: 820 };
  }
  function syncFromStore(instant) {
    if (!V3.ready) return;
    const S = App.store.state;
    V3.model.pots.forEach((pot, i) => {
      pot.where = S.slots[i] === "out" ? "out" : "box";
      if (instant) { const t = targetFor(i, pot.where); pot.obj.position.copy(t.p); pot.obj.quaternion.copy(t.q); pot.anim = null; }
    });
  }
  function updatePots(now) {
    const m = V3.model;
    m.pots.forEach((pot, i) => {
      const tgt = targetFor(i, pot.where);
      if (pot.anim) {
        let k = (now - pot.anim.s) / pot.anim.d;
        if (k < 0) k = 0;
        if (k >= 1) { pot.anim = null; pot.obj.position.copy(tgt.p); pot.obj.quaternion.copy(tgt.q); }
        else {
          const e = ease(k);
          const p = pot.anim.p0.clone().lerp(tgt.p, e);
          const peak = Math.max(pot.anim.p0.y, tgt.p.y) + 7;
          p.y += Math.sin(Math.PI * e) * (peak - Math.max(pot.anim.p0.y, tgt.p.y)) * 0.9 + (Math.sin(Math.PI * Math.min(1, e * 1.2)) * 0.6);
          pot.obj.position.copy(p);
          pot.obj.quaternion.copy(pot.anim.q0).slerp(tgt.q, e);
        }
      } else {
        pot.obj.position.copy(tgt.p); pot.obj.quaternion.copy(tgt.q);
      }
      pot.obj.visible = pot.where === "box" || V3.mode === "sim" || !!pot.anim;
    });
  }

  /* ---------------- picking ---------------- */
  function setupPicking() {
    const el = V3.renderer.domElement;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let down = null;
    function pick(ev) {
      const r = el.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, V3.camera);
      const objs = [];
      V3.model.pots.forEach((p) => { if (p.obj.visible) objs.push(p.obj); });
      objs.push(V3.model.P.electronics);
      const hits = ray.intersectObjects(objs, true);
      for (const h of hits) {
        const u = h.object.userData;
        if (u.potIndex != null) return { pot: u.potIndex };
        if (u.action === "power") return { power: true };
      }
      return null;
    }
    el.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; el.style.cursor = "grabbing"; });
    el.addEventListener("pointerup", (e) => {
      el.style.cursor = "grab";
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
      if (moved > 6 || V3.mode === "cover") return;
      const h = pick(e); if (!h) return;
      if (h.power) { App.store.togglePower(); return; }
      if (h.pot != null && V3.mode === "sim") {
        const st = App.store.state.slots[h.pot];
        if (st === "box") App.store.remove(1, h.pot);
        else if (st === "out") App.store.ret(1, h.pot);
      }
    });
    el.addEventListener("pointermove", (e) => {
      if (down || V3.mode === "cover") { V3.hoverPot = -1; return; }
      const h = pick(e);
      V3.hoverPot = h && h.pot != null && V3.mode === "sim" ? h.pot : -1;
      el.style.cursor = h && (h.power || (h.pot != null && V3.mode === "sim")) ? "pointer" : "grab";
      el.title = h ? (h.power ? "Power bank — click to switch the system on/off" : (App.store.state.slots[h.pot] === "box" ? "Click to take this potentiometer out" : "Click to return this potentiometer")) : "";
    });
    el.addEventListener("pointerleave", () => { V3.hoverPot = -1; });
  }

  /* ---------------- labels (design slide) ---------------- */
  function buildLabels() {
    V3.labelEls.forEach((l) => l.el.remove()); V3.labelEls = [];
    if (!V3.labelHost) return;
    V3.model.anchors.forEach((a) => {
      const el = document.createElement("div"); el.className = "lbl3d"; el.textContent = a.text; el.dataset.key = a.key;
      V3.labelHost.appendChild(el); V3.labelEls.push({ el, a });
    });
  }
  const tmp = new THREE.Vector3();
  function updateLabels() {
    if (!V3.labelHost) return;
    const w = V3.host.clientWidth, h = V3.host.clientHeight;
    const ex = V3.explodeVal;
    const placed = [];
    V3.labelEls.forEach(({ el, a }) => {
      let show = V3.labelsOn;
      if (a.exploded === true && ex < 0.6) show = false;
      if (a.exploded === false && ex > 0.4) show = false;
      tmp.copy(a.at); a.obj.localToWorld(tmp);
      tmp.project(V3.camera);
      if (tmp.z > 1) show = false;
      const x = ((tmp.x + 1) / 2) * w, y = ((1 - tmp.y) / 2) * h;
      // greedy de-clutter: labels earlier in the list win
      if (show) {
        const bw = el.offsetWidth || 160, bh = (el.offsetHeight || 30) + 16;
        const r = { l: x - bw / 2 - 4, r: x + bw / 2 + 4, t: y - bh, b: y };
        if (r.l < 0 || r.r > w || r.t < 0 || r.b > h) show = false;
        else if (placed.some((p) => !(r.r < p.l || r.l > p.r || r.b < p.t || r.t > p.b))) show = false;
        else placed.push(r);
      }
      el.classList.toggle("hidden", !show);
      el.classList.toggle("hl", V3.highlightKey === a.key || (V3.highlightKey === "electronics" && (a.key === "esp32" || a.key === "hx711" || a.key === "bb")) || (V3.highlightKey === "enclosure" && (a.key === "enclosure" || a.key === "lid")) || (V3.highlightKey === "loadcell" && (a.key === "upper" || a.key === "lower")));
      el.style.left = x + "px";
      el.style.top = y + "px";
    });
  }

  function setHighlight(key) {
    V3.highlightKey = key;
    if (!V3.ready) return;
    if (V3.highlight) { V3.highlight.forEach((h) => V3.scene.remove(h)); V3.highlight = null; }
    const groups = key && V3.model.partHighlight[key];
    if (!groups) return;
    V3.highlight = groups.map((g) => { const b = new THREE.BoxHelper(g, 0x00b4d8); b.material.depthTest = false; b.material.transparent = true; b.renderOrder = 5; V3.scene.add(b); return b; });
  }

  /* ---------------- loop ---------------- */
  let lastT = performance.now();
  function loop() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (!V3.host || !V3.host.closest(".slide.active") || document.hidden) return;

    // camera tween
    if (V3.camTween) {
      const k = Math.min(1, (now - V3.camTween.s) / V3.camTween.d), e = ease(k);
      V3.camera.position.lerpVectors(V3.camTween.p0, V3.camTween.p1, e);
      V3.controls.target.lerpVectors(V3.camTween.t0, V3.camTween.t1, e);
      if (k >= 1) V3.camTween = null;
    }
    // explode easing
    if (Math.abs(V3.explodeVal - V3.explodeTarget) > 0.001) {
      V3.explodeVal += (V3.explodeTarget - V3.explodeVal) * Math.min(1, dt * 4.5);
      if (Math.abs(V3.explodeVal - V3.explodeTarget) < 0.002) V3.explodeVal = V3.explodeTarget;
      V3.model.setExplode(V3.explodeVal);
      if (V3.highlight) V3.highlight.forEach((b) => b.update());
    }
    const S = App.store.state;
    V3.model.setPowerVisual(S.power, S.phase === "boot" || S.activity > 0 || (S.phase === "run" && Math.floor(now / 900) % 4 === 0));
    updatePots(now);

    // hover ring
    const ring = V3.model.ring;
    if (V3.hoverPot >= 0) {
      const p = V3.model.pots[V3.hoverPot].obj.position;
      ring.visible = true; ring.position.set(p.x, p.y - 0.42, p.z);
      ring.scale.setScalar(1 + Math.sin(now / 160) * 0.06);
    } else ring.visible = false;

    V3.controls.update();
    V3.renderer.render(V3.scene, V3.camera);
    updateLabels();
  }

  window.addEventListener("resize", () => setTimeout(resize, 30));

  App.viewer = {
    attach, resize, goTo,
    setView(name) { V3.designView = name; goTo(name); },
    toggleExplode() { setExplode(V3.explodeTarget < 0.5); goTo(V3.designView || "iso"); return V3.explodeTarget > 0.5; },
    toggleLabels() { V3.labelsOn = !V3.labelsOn; return V3.labelsOn; },
    toggleSpin() { V3.autoSpin = !V3.autoSpin; if (V3.controls) V3.controls.autoRotate = V3.autoSpin || V3.mode === "cover"; return V3.autoSpin; },
    setHighlight,
    get state() { return V3; },
  };
})();
