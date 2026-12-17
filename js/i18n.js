/* ==========================================================================
   Bilingual support (English / Arabic).

   The slides are authored in English. This module translates the rendered
   DOM in place from the dictionary in js/i18n-ar.js and switches the
   document to RTL. It never touches application state, so changing the
   language keeps the current slide, the simulation, the inventory
   quantity and the dashboard history exactly as they are.

   • Static text is translated element by element ("units": an element
     whose content is plain text plus simple inline tags), or text node by
     text node when an element also contains icons, inputs or live values.
   • Text written later by the simulation, dashboard, log or toasts is
     caught by a MutationObserver and translated as it appears.
   • The original English is remembered for every node, so switching back
     restores it exactly.
   ========================================================================== */
(function () {
  "use strict";
  const App = (window.App = window.App || {});
  const DICT = window.I18N_AR || { s: {}, p: [] };
  const KEY = "smart-inventory-lang";
  const ROOT = document.getElementById("stage");

  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const INLINE = new Set(["SPAN", "B", "STRONG", "I", "EM", "SMALL", "BR", "SUP", "SUB", "KBD", "CODE", "A", "U", "tspan"]);
  const SKIP = new Set(["SCRIPT", "STYLE", "CANVAS", "TEXTAREA", "INPUT", "SELECT", "OPTION", "TIME"]);
  const ATTRS = ["title", "aria-label", "alt", "placeholder"];
  // pure numbers, units, symbols and technical tokens are left as they are
  const NEUTRAL = /^[\d\s.,:;%+\-−–—/×÷=≈≤≥<>()[\]#°Ωµ→←↑↓·•●○◐|'"*!?&;]*$/;

  const unitRec = new WeakMap();   // element → { en: originalHTML, ar: translatedHTML }
  const textRec = new WeakMap();   // text node → { en, ar }
  const attrRec = new WeakMap();   // element → { attr: { en, ar } }
  const missing = new Set();       // keys without a translation (for QA)

  let lang = "en";

  function lookup(key) {
    if (!key || NEUTRAL.test(key)) return null;
    const hit = DICT.s[key];
    if (hit != null) return hit;
    for (const [re, rep] of DICT.p) {
      re.lastIndex = 0;
      if (re.test(key)) { re.lastIndex = 0; return key.replace(re, rep); }
    }
    // untranslated technical values ("3.3 V", "95.0 g", "GPIO 21, 22") keep
    // their left-to-right order inside the RTL layout
    if (/[A-Za-z]{2,}/.test(key)) missing.add(key);
    if (!/[<\u0600-\u06FF\u200e]/.test(key) && /[A-Za-z0-9]/.test(key)) return "\u200e" + key + "\u200e";
    return null;
  }

  function skip(el) {
    return SKIP.has(el.tagName) || el.hasAttribute("data-i18n-skip");
  }
  function hasDirectText(el) {
    for (const n of el.childNodes) if (n.nodeType === 3 && n.data.trim()) return true;
    return false;
  }
  function pureInline(el) {
    const all = el.getElementsByTagName("*");
    for (const c of all) if (!INLINE.has(c.tagName) || c.id || c.hasAttribute("data-i18n-skip")) return false;
    return true;
  }

  function translateAttrs(el) {
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const cur = el.getAttribute(a);
      let rec = attrRec.get(el);
      if (rec && rec[a] && rec[a].ar === cur) continue;          // already ours
      const ar = lookup(norm(cur));
      if (ar == null) continue;
      if (!rec) attrRec.set(el, (rec = {}));
      rec[a] = { en: cur, ar };
      el.setAttribute(a, ar);
    }
  }

  function translateText(node) {
    const en = node.data;
    const key = norm(en);
    if (!key) return;
    const rec = textRec.get(node);
    if (rec && rec.ar === en) return;                             // already ours
    const ar = lookup(key);
    if (ar == null) return;
    const lead = en.match(/^\s*/)[0], trail = en.match(/\s*$/)[0];
    node.data = lead + ar + trail;
    textRec.set(node, { en, ar: node.data });
  }

  function translateEl(el) {
    if (el.nodeType !== 1 || skip(el)) return;
    translateAttrs(el);
    const rec = unitRec.get(el);
    if (rec && rec.ar === el.innerHTML) return;                   // already ours
    if (hasDirectText(el) && pureInline(el)) {
      const html = el.innerHTML;
      const ar = lookup(norm(html));
      if (ar != null) {
        el.innerHTML = html.match(/^\s*/)[0] + ar + html.match(/\s*$/)[0];
        unitRec.set(el, { en: html, ar: el.innerHTML });
        return;
      }
    }
    for (const n of Array.from(el.childNodes)) {
      if (n.nodeType === 3) translateText(n);
      else if (n.nodeType === 1) translateEl(n);
    }
  }

  function restoreAll() {
    const els = [ROOT, ...ROOT.querySelectorAll("*")];
    for (const el of els) {
      if (!el.isConnected) continue;
      const r = unitRec.get(el);
      if (r && el.innerHTML === r.ar) el.innerHTML = r.en;
      const ra = attrRec.get(el);
      if (ra) for (const a in ra) if (el.getAttribute(a) === ra[a].ar) el.setAttribute(a, ra[a].en);
    }
    const w = document.createTreeWalker(ROOT, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const r = textRec.get(n);
      if (r && n.data === r.ar) n.data = r.en;
    }
  }

  /* ---------- live content written by the app ---------- */
  const obs = new MutationObserver((records) => {
    if (lang !== "ar") return;
    const targets = new Set();
    for (const r of records) {
      if (r.type === "characterData") translateText(r.target);
      else if (r.type === "attributes") translateAttrs(r.target);
      else {
        const t = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        if (t) targets.add(t);
      }
    }
    for (const t of targets) if (t.isConnected) translateEl(t);
    obs.takeRecords();                                            // drop our own writes
  });
  obs.observe(ROOT, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTRS });

  /* ---------- switching ---------- */
  function setLang(l, opts) {
    l = l === "ar" ? "ar" : "en";
    const changed = l !== lang;
    lang = l;
    const html = document.documentElement;
    html.lang = l;
    html.dir = l === "ar" ? "rtl" : "ltr";
    if (changed || (opts && opts.force)) {
      if (l === "ar") translateEl(ROOT); else restoreAll();
      obs.takeRecords();
    }
    document.querySelectorAll("[data-lang]").forEach((b) => {
      const on = b.dataset.lang === l;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    updateTitle();
    try { localStorage.setItem(KEY, l); } catch (e) { /* private mode */ }
    if (changed) {
      if (App.viewer) setTimeout(() => App.viewer.resize(), 30);
      document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: l } }));
    }
  }

  function updateTitle() {
    if (lang !== "ar") return;
    const m = document.title.match(/^(\d+) · (.+) — Smart Inventory System$/);
    if (m) document.title = `${m[1]} · ${lookup(m[2]) || m[2]} — ${DICT.s["Smart Inventory System"] || "Smart Inventory System"}`;
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (b) { e.preventDefault(); setLang(b.dataset.lang); }
  });

  App.i18n = {
    get lang() { return lang; },
    set: setLang,
    toggle() { setLang(lang === "ar" ? "en" : "ar"); },
    t(en) { return lang === "ar" ? (lookup(norm(en)) ?? en) : en; },
    updateTitle,
    missing,
  };

  // initial language: ?lang= in the URL, then the last choice, then English
  let start = "en";
  try { start = localStorage.getItem(KEY) || "en"; } catch (e) { /* ignore */ }
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "ar" || q === "en") start = q;
  setLang(start, { force: start === "ar" });
})();
