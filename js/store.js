/* ==========================================================================
   Inventory store — single source of truth for the simulation (slide 8),
   the 3D model and the simulated dashboard (slide 13).

   Two kinds of state are kept apart on purpose:
   • physical  — which potentiometers are really in the bin (slots[]).
   • measured  — what the simulated firmware has worked out from the
                 load-cell reading (qty, reading, stable).
   The measured values only follow the physical ones while the system is
   powered and after the simulated reading has settled, just like the
   proposed firmware (measure → check stability → calculate quantity).
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});

  const CAPACITY = 20;      // potentiometers in a full bin
  const UNIT = 5;           // ASSUMED grams per potentiometer (illustration)
  const LOW = 5;            // low-stock limit (≤ 5 pcs)
  const BOOT_TIME = 2.8;    // seconds of simulated start-up
  const RETURN_DELAY = 820; // ms until a returned part lands in the bin

  // order in which parts are taken when a button (not a click) is used
  const PICK_ORDER = [19, 15, 18, 10, 14, 17, 5, 9, 13, 16, 0, 4, 8, 12, 1, 3, 7, 11, 2, 6];

  const listeners = new Set();
  const S = {
    capacity: CAPACITY, unit: UNIT, low: LOW,
    slots: new Array(CAPACITY).fill("box"), // 'box' | 'out' | 'returning'
    outStack: [],                             // most recently removed last
    power: true, phase: "run", bootT: 0,      // phase: 'off' | 'boot' | 'run'
    reading: CAPACITY * UNIT,                 // simulated filtered net reading (g)
    vel: 0,
    display: CAPACITY * UNIT,                 // value shown (with noise while settling)
    stable: true, window: [],
    qty: CAPACITY,                            // measured quantity
    lastStableQty: CAPACITY,
    log: [], history: [],
    t0: performance.now(),
    lastUpdate: Date.now(),
    offNotified: false,
    activity: 0,                               // seconds of Wi-Fi LED activity
  };

  function emit(type, data) { listeners.forEach((fn) => { try { fn(type, data); } catch (e) { console.error(e); } }); }
  function now() { return (performance.now() - S.t0) / 1000; }
  function inBox() { return S.slots.filter((s) => s === "box").length; }
  function outCount() { return S.slots.filter((s) => s === "out").length; }
  function physNet() { return inBox() * UNIT; }

  function addLog(type, text, sub, delta) {
    const e = { id: Math.random().toString(36).slice(2), time: new Date(), type, text, sub: sub || "", delta: delta == null ? null : delta, qty: S.qty };
    S.log.unshift(e);
    if (S.log.length > 80) S.log.pop();
    emit("log", e);
  }
  function pushHistory() {
    S.history.push({ t: now(), q: S.qty, on: S.power });
    if (S.history.length > 120) S.history.shift();
  }

  /* ---------------- physical actions ---------------- */
  function remove(n, index) {
    const avail = inBox();
    if (avail === 0) { emit("toast", { msg: "The bin is empty — there is nothing to remove.", warn: true }); return 0; }
    let take = [];
    if (index != null) { if (S.slots[index] === "box") take = [index]; }
    else {
      for (const i of PICK_ORDER) { if (S.slots[i] === "box") take.push(i); if (take.length >= n) break; }
    }
    if (index == null && n > avail) emit("toast", { msg: `Only ${avail} left in the bin — removed ${avail}, quantity cannot go below zero.`, warn: true });
    take.forEach((i, k) => {
      S.slots[i] = "out"; S.outStack.push(i);
      emit("pot", { index: i, to: "out", delay: k * 110 });
    });
    if (take.length) kick(-1, take.length);
    powerHint();
    emit("physical", { inBox: inBox(), out: outCount() });
    return take.length;
  }

  function ret(n, index) {
    const avail = outCount();
    if (avail === 0) { emit("toast", { msg: "All 20 parts are already in the bin — nothing to return.", warn: true }); return 0; }
    let give = [];
    if (index != null) { if (S.slots[index] === "out") give = [index]; }
    else {
      for (let k = S.outStack.length - 1; k >= 0 && give.length < n; k--) { const i = S.outStack[k]; if (S.slots[i] === "out") give.push(i); }
    }
    if (index == null && n > avail) emit("toast", { msg: `Only ${avail} removed — returned ${avail}. The bin holds a maximum of ${CAPACITY}.`, warn: true });
    give.forEach((i, k) => {
      S.slots[i] = "returning";
      S.outStack = S.outStack.filter((x) => x !== i);
      emit("pot", { index: i, to: "box", delay: k * 110 });
      setTimeout(() => {
        if (S.slots[i] !== "returning") return;
        S.slots[i] = "box"; kick(+1, 1);
        emit("physical", { inBox: inBox(), out: outCount() });
      }, RETURN_DELAY + k * 110);
    });
    powerHint();
    emit("physical", { inBox: inBox(), out: outCount() });
    return give.length;
  }

  function powerHint() {
    if (!S.power && !S.offNotified) {
      S.offNotified = true;
      emit("toast", { msg: "System is OFF — the change will be detected when the system is switched on again.", warn: true });
    }
  }

  // a hand touching the bin disturbs the reading
  function kick(dir, n) {
    if (S.phase !== "run") return;
    S.vel += dir * (18 + 6 * Math.min(n, 5)) * (0.7 + Math.random() * 0.6);
    S.stable = false; S.window = [];
    emit("unstable");
  }

  /* ---------------- power ---------------- */
  function setPower(on) {
    if (on === S.power) return;
    S.power = on;
    if (on) {
      S.phase = "boot"; S.bootT = 0; S.offNotified = false;
      addLog("sys", "System switched ON", "Start-up: loading saved calibration (no auto-tare)");
    } else {
      S.phase = "off";
      addLog("sys", "System switched OFF", "Dashboard shows last known values");
    }
    pushHistory();
    emit("power", { on });
  }

  function reset() {
    S.slots.fill("box"); S.outStack = [];
    S.power = true; S.phase = "run"; S.bootT = 0;
    S.reading = CAPACITY * UNIT; S.vel = 0; S.display = S.reading;
    S.stable = true; S.window = []; S.qty = CAPACITY; S.lastStableQty = CAPACITY;
    S.log = []; S.history = []; S.offNotified = false; S.t0 = performance.now();
    addLog("sys", "Simulation reset", "20 potentiometers in the bin, system on");
    pushHistory();
    emit("reset");
    emit("power", { on: true });
  }

  /* ---------------- simulated sensor + firmware loop ---------------- */
  function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  function tick(dt) {
    if (S.phase === "off") { emit("tick"); return; }
    if (S.phase === "boot") {
      S.bootT += dt;
      if (S.bootT >= BOOT_TIME) {
        S.phase = "run";
        // first reading after start-up: settles from the saved offset
        S.reading = physNet() + (Math.random() - 0.5) * 6; S.vel = 0;
        S.stable = false; S.window = [];
        S.startupCheck = true;
      }
      emit("tick"); return;
    }
    // spring-damper response of the load cell + HX711 filtering
    const target = physNet();
    const k = 55, c = 8.5;
    const steps = Math.max(1, Math.ceil(dt / 0.01));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const a = k * (target - S.reading) - c * S.vel;
      S.vel += a * h; S.reading += S.vel * h;
    }
    // stability check over a 0.6 s window
    S.window.push({ t: now(), v: S.reading });
    // keep ≥ 4 samples so slow machines (long frames) can still reach 'stable'
    while (S.window.length > 4 && now() - S.window[0].t > 0.6) S.window.shift();
    const vals = S.window.map((w) => w.v);
    const range = vals.length ? Math.max(...vals) - Math.min(...vals) : 99;
    const span = S.window.length ? now() - S.window[0].t : 0;
    const wasStable = S.stable;
    S.stable = span > 0.5 && range < 0.35 && Math.abs(S.vel) < 0.4;

    if (S.stable) {
      // averaged reading converges — show the filtered value
      if (Math.abs(S.reading - target) < 0.2) { S.reading = target; S.vel = 0; }
      S.display = S.reading;
      if (!wasStable) onStable();
    } else {
      S.display = S.reading + gauss() * 0.25;
    }
    S.activity = Math.max(0, S.activity - dt);
    emit("tick");
  }

  function onStable() {
    const q = Math.max(0, Math.round(S.reading / UNIT));
    const prev = S.qty;
    if (q !== prev) {
      const d = q - prev;
      S.qty = q;
      S.lastUpdate = Date.now(); S.activity = 0.6;
      if (S.startupCheck) {
        addLog(d < 0 ? "remove" : "return", d < 0 ? "Change detected at start-up" : "Change detected at start-up",
          `${Math.abs(d)} pc${Math.abs(d) > 1 ? "s" : ""} ${d < 0 ? "removed" : "returned"} while the system was off`, d);
      } else {
        addLog(d < 0 ? "remove" : "return", d < 0 ? `Removed ${-d} pc${-d > 1 ? "s" : ""}` : `Returned ${d} pc${d > 1 ? "s" : ""}`,
          `Net ${fmt(S.reading)} g → ${q} pcs`, d);
      }
      // low-stock notifications
      if (q === 0 && prev > 0) addLog("alert", "OUT OF STOCK", "Bin is empty — restock now");
      else if (q <= LOW && prev > LOW) addLog("alert", "Low-stock alert", `Quantity ${q} ≤ limit ${LOW}`);
      else if (q > LOW && prev <= LOW) addLog("sys", "Stock above limit again", `Quantity ${q} > ${LOW}`);
      pushHistory();
      emit("qty", { qty: q, delta: d });
    } else if (S.startupCheck) {
      S.lastUpdate = Date.now();
      addLog("sys", "Start-up check: no change", `${q} pcs confirmed`);
    }
    S.startupCheck = false;
    emit("stable");
  }

  function fmt(g) { return (Math.round(g * 10) / 10).toFixed(1); }

  // independent of rendering so the dashboard stays in sync on every slide
  let last = performance.now();
  setInterval(() => {
    const t = performance.now();
    const dt = Math.min(0.25, (t - last) / 1000); last = t;
    tick(dt);
  }, 33);

  addLog("sys", "Simulation started", "20 potentiometers · assumed 5 g each");
  pushHistory();

  App.store = {
    state: S,
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    remove, ret, reset, setPower,
    togglePower() { setPower(!S.power); },
    inBox, outCount, physNet, fmt, now,
    get status() {
      if (S.phase === "off") return "off";
      if (S.qty === 0) return "out";
      if (S.qty <= LOW) return "low";
      return "ok";
    },
  };
})();
