// dsh-restart-anywhere client bundle (esbuild CJS + __ModuleLoader__ wrapper). Generated from src/client: do not edit.
window.__ModuleLoader__.load({id:"dsh-restart-anywhere",factory:Pt=>{
var module={exports:{}},exports=module.exports,require=Pt;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// node_modules/dsh-update-kit/src/api.js
function createApi(getManager, newId = () => globalThis.crypto.randomUUID()) {
  return {
    /** Newest stable update for `name`: { installed, registry, target, blocked } or null when none/not updatable. */
    async latest(name) {
      var _a;
      const manager = getManager();
      if (!manager) return null;
      const answer = await manager.listVersions(name, {});
      if (!answer.ok || answer.value.status !== "listed") return null;
      const { installed, registry, versions } = answer.value;
      const stable = versions.filter((v) => !v.prerelease && v.bundle && !v.deprecated);
      if (stable.length === 0) return null;
      const usable = stable.find((v) => !v.incompatible);
      return { installed, registry, target: (_a = usable == null ? void 0 : usable.version) != null ? _a : null, newest: stable[0].version, blocked: usable === void 0 };
    },
    /** Install `version` over the installed copy. Resolves { ok, restart, message }; never throws. */
    async update(name, version, registry) {
      var _a;
      const manager = getManager();
      if (!manager) return { ok: false, message: "dsh is not ready, reload and try again" };
      try {
        const answer = await manager.updateBundle(name, version, { registry, requestId: newId() });
        if (!answer.ok) return { ok: false, message: answer.error.message };
        const { step, result } = answer.value;
        const failed = result.application === "failed" || result.application === "cancelled";
        if (step !== "install" || failed) return { ok: false, message: `Update ${(_a = result.application) != null ? _a : "failed"} (${step})` };
        return { ok: true, restart: result.application === "restart-required" };
      } catch (e) {
        return { ok: false, message: `Update failed (${e.message})` };
      }
    }
  };
}
var init_api = __esm({
  "node_modules/dsh-update-kit/src/api.js"() {
  }
});

// node_modules/dsh-update-kit/src/css.js
function ensureCardStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const el2 = document.createElement("style");
  el2.id = STYLE_ID;
  el2.textContent = CSS;
  document.head.appendChild(el2);
}
var STYLE_ID, CSS;
var init_css = __esm({
  "node_modules/dsh-update-kit/src/css.js"() {
    STYLE_ID = "dsk2-style";
    CSS = `
.dsk2-root { --dsk2-line: color-mix(in srgb, var(--dsw-alias-label-primary, #888) 12%, transparent);
  position: fixed; right: 16px; bottom: 16px; z-index: 9999;
  display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.dsk2-pill { display: inline-flex; align-items: center; gap: 8px; padding: 7px 12px 7px 10px; border-radius: 999px; font: inherit; font-size: 12.5px; font-weight: 550;
  color: var(--dsw-alias-label-primary, #111); background: var(--dsw-alias-bg-base, #fff); border: 1px solid var(--dsk2-line); cursor: pointer;
  box-shadow: 0 6px 20px rgba(0,0,0,.16); transition: background 120ms ease; }
.dsk2-pill:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12)); }
.dsk2-pill:focus-visible { outline: 2px solid var(--dsw-alias-label-secondary, #666); outline-offset: 2px; }
.dsk2-card { box-sizing: border-box; width: 348px; max-width: calc(100vw - 32px);
  max-height: min(60vh, 520px); overflow: auto; padding: 6px; border-radius: 16px; font: 13px/1.4 inherit; font-family: inherit;
  color: var(--dsw-alias-label-primary, #111); background: var(--dsw-alias-bg-base, #fff);
  border: 1px solid var(--dsk2-line); box-shadow: 0 12px 40px rgba(0,0,0,.22), 0 2px 8px rgba(0,0,0,.08);
  }
.dsk2-enter { animation: dsk2-in 220ms cubic-bezier(.2,.8,.2,1); }
@keyframes dsk2-in { from { opacity: 0; transform: translateY(8px) scale(.98); } }
@media (prefers-reduced-motion: reduce) { .dsk2-enter, .dsk2-spin, .dsk2-bar::after { animation: none !important; } }
.dsk2-head { display: flex; align-items: center; gap: 8px; padding: 8px 10px 6px; font-weight: 600; font-size: 13px; }
.dsk2-head svg { flex: none; color: var(--dsw-alias-label-secondary, #666); }
.dsk2-count { margin-left: auto; min-width: 18px; padding: 0 6px; border-radius: 9px; text-align: center; font-size: 11.5px; font-weight: 600;
  background: var(--dsw-alias-bg-skeleton, rgba(127,127,127,.15)); color: var(--dsw-alias-label-secondary, #666); }
.dsk2-close { margin-left: 4px; padding: 4px 6px; }
.dsk2-summary { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 2px 10px 10px; min-height: 28px; }
.dsk2-summary .dsk2-note { white-space: normal; }
.dsk2-list { border-top: 1px solid var(--dsk2-line); }
.dsk2-foot { display: flex; justify-content: center; padding: 6px 0 2px; border-top: 1px solid var(--dsk2-line); }
.dsk2-row { display: flex; flex-direction: column; gap: 8px; padding: 10px; border-radius: 12px; }
.dsk2-row + .dsk2-row { border-top: 1px solid var(--dsk2-line); border-radius: 0; }
.dsk2-main { display: flex; align-items: center; gap: 10px; min-width: 0; }
.dsk2-icon { flex: none; display: inline-flex; color: var(--dsw-alias-label-secondary, #666); }
.dsk2-ok { color: var(--dsw-alias-state-success-primary, #1a9d55); }
.dsk2-warn { color: var(--dsw-alias-state-warning-primary, #c77d0a); }
.dsk2-err { color: var(--dsw-alias-state-error-primary, #d33); }
.dsk2-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.dsk2-name { font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsk2-sub { font-size: 12px; color: var(--dsw-alias-label-caption, #888); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsk2-sub b { font-weight: 550; color: var(--dsw-alias-label-secondary, #666); font-variant-numeric: tabular-nums; }
.dsk2-actions { display: flex; justify-content: flex-end; gap: 6px; }
.dsk2-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 12px; border-radius: 9px; border: 1px solid transparent;
  font: inherit; font-size: 12.5px; font-weight: 550; line-height: 1.2; cursor: pointer; white-space: nowrap;
  transition: background 120ms ease, opacity 120ms ease, color 120ms ease; }
.dsk2-btn:focus-visible { outline: 2px solid var(--dsw-alias-label-secondary, #666); outline-offset: 2px; }
.dsk2-btn:disabled { opacity: .4; cursor: default; }
.dsk2-primary { background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-label-primary, #111)); color: var(--dsw-alias-label-primary-inverted, var(--dsw-alias-bg-base, #fff)); }
.dsk2-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-label-primary, #111)); opacity: .88; }
.dsk2-ghost { background: transparent; color: var(--dsw-alias-label-secondary, #666); }
.dsk2-ghost:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12)); color: var(--dsw-alias-label-primary, #111); }
.dsk2-bar-actions { padding: 0 10px 8px; }
.dsk2-bar { position: relative; height: 3px; border-radius: 2px; overflow: hidden; background: var(--dsw-alias-bg-skeleton, rgba(127,127,127,.15)); }
.dsk2-bar::after { content: ''; position: absolute; inset: 0 auto 0 0; width: 38%; border-radius: 2px; background: var(--dsw-alias-label-primary, #111); opacity: .75;
  animation: dsk2-slide 1.1s ease-in-out infinite; }
@keyframes dsk2-slide { from { transform: translateX(-100%); } to { transform: translateX(270%); } }
.dsk2-spin { animation: dsk2-rot 900ms linear infinite; }
@keyframes dsk2-rot { to { transform: rotate(360deg); } }
.dsk2-note { font-size: 12px; color: var(--dsw-alias-label-secondary, #666); }
.dsk2-inline { position: static; width: 100%; max-width: 640px; max-height: none; box-shadow: none; animation: none; }
.dsk2-empty { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 14px 12px 12px; }
/* Blue dot on the Plugins icon (the panel glyph holding the plugin pinwheel). */
html[data-dsk2-updates] [class*="_panelGlyph"]:has(svg[data-icon^="dsw-icon-plugin-pinwheel"]) { position: relative; }
html[data-dsk2-updates] [class*="_panelGlyph"]:has(svg[data-icon^="dsw-icon-plugin-pinwheel"])::after {
  content: ''; position: absolute; top: -3px; right: -4px; width: 8px; height: 8px; border-radius: 50%; pointer-events: none;
  background: var(--dsw-alias-state-info-primary, #3b82f6); box-shadow: 0 0 0 2px var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-base, #fff)); }
.dsk2-msg { font-size: 12px; color: var(--dsw-alias-state-error-primary, #d33); }
`;
  }
});

// node_modules/dsh-update-kit/src/icons.js
function icon(name, cls = "") {
  const s = document.createElementNS(NS, "svg");
  for (const [k, v] of Object.entries({ width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })) s.setAttribute(k, v);
  if (cls) s.setAttribute("class", cls);
  for (const d of PATHS[name]) {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    s.append(p);
  }
  return s;
}
var NS, PATHS;
var init_icons = __esm({
  "node_modules/dsh-update-kit/src/icons.js"() {
    NS = "http://www.w3.org/2000/svg";
    PATHS = {
      up: ["M12 19V5", "m5 12 7-7 7 7"],
      check: ["M20 6 9 17l-5-5"],
      spin: ["M21 12a9 9 0 1 1-6.2-8.55"],
      warn: ["M12 9v4", "M12 17h.01", "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"],
      restart: ["M21 12a9 9 0 1 1-2.64-6.36", "M21 3v6h-6"],
      clock: ["M12 6v6l4 2", "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z"],
      chevron: ["m6 9 6 6 6-6"],
      error: ["M12 8v4", "M12 16h.01", "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z"]
    };
  }
});

// node_modules/dsh-update-kit/src/card.js
function describe(name, r, a) {
  const later = button("Later", () => a.dismiss(name));
  switch (r.phase) {
    case "queued":
      return { icon: ["clock", ""], sub: sub("Waiting \xB7 ", { b: r.to }) };
    case "running":
      return { icon: ["spin", "", "dsk2-spin"], sub: sub("Installing ", { b: r.to }, "\u2026"), bar: true };
    case "restarting":
      return { icon: ["spin", "", "dsk2-spin"], sub: sub("Restarting dsh\u2026"), bar: true };
    case "error":
      return { icon: ["error", "dsk2-err"], sub: sub(r.msg), foot: [later, button("Retry", () => a.update(name), "primary")] };
    case "done":
      return { icon: ["check", "dsk2-ok"], sub: sub("Updated to ", { b: r.from }) };
    case "restart":
      return { icon: ["restart", "dsk2-warn"], sub: sub("Updated to ", { b: r.from }, " \xB7 needs a restart") };
    default:
      if (r.blocked) return { icon: ["warn", "dsk2-warn"], sub: sub("Version ", { b: r.newest }, " needs a different dsh"), foot: [later] };
      return { icon: ["up", ""], sub: sub({ b: r.from }, " \u2192 ", { b: r.to }), action: button("Update", () => a.update(name), "ghost") };
  }
}
function buildRow(name, r, a) {
  var _a;
  const d = describe(name, r, a);
  const row = el("div", "dsk2-row");
  const main = el("div", "dsk2-main");
  const ic = el("span", `dsk2-icon ${(_a = d.icon[1]) != null ? _a : ""}`);
  ic.append(icon(d.icon[0], d.icon[2]));
  const title = el("span", "dsk2-name", name);
  title.title = name;
  const text = el("div", "dsk2-text");
  text.append(title, d.sub);
  main.append(ic, text);
  if (d.action) main.append(d.action);
  row.append(main);
  if (d.bar) row.append(el("div", "dsk2-bar"));
  if (d.foot) {
    const f = el("div", "dsk2-actions");
    f.append(...d.foot);
    row.append(f);
  }
  return row;
}
function pillState(rows) {
  const restart = count(rows, "restart"), busy = count(rows, "queued", "running"), failed = count(rows, "error");
  if (restart) return ["restart", "dsk2-warn", "Restart needed"];
  const finished = count(rows, "done", "restart", "error");
  if (busy) return ["spin", "", `Updating ${finished + 1} of ${finished + busy}\u2026`];
  if (failed) return ["error", "dsk2-err", `${plural(failed, "update")} failed`];
  const waiting = count(rows, "idle");
  return ["up", "", waiting ? `${plural(waiting, "update")} available` : "Plugins up to date"];
}
function overview(rows, a) {
  const idle = [...rows.values()].filter((r) => r.phase === "idle" && !r.blocked).length;
  const busy = count(rows, "queued", "running"), restart = count(rows, "restart"), done = count(rows, "done"), finished = count(rows, "done", "restart", "error");
  if (restart) return { text: `${plural(restart, "update")} installed \xB7 restart dsh to apply`, button: button("Restart now", a.restartNow, "primary") };
  if (busy) return { text: `Installing ${finished + 1} of ${finished + busy}\u2026` };
  if (idle >= 1) return { text: `${plural(idle, "plugin")} can be updated`, button: idle >= 2 ? button("Update all", a.updateAll, "primary") : null };
  if (done) return { text: `${plural(done, "update")} installed`, button: button("Reload", a.reload, "primary") };
  return { text: "" };
}
function buildPanel(rows, a, { collapse, enter }) {
  const o = overview(rows, a);
  const head = el("div", "dsk2-head");
  head.append(icon("up"), el("span", "", "Plugin updates"), el("span", "dsk2-count", String(rows.size)));
  if (collapse) {
    const close = button("", a.toggle, "ghost");
    close.classList.add("dsk2-close");
    close.setAttribute("aria-label", "Collapse");
    close.append(icon("chevron"));
    head.append(close);
  }
  const summary = el("div", "dsk2-summary");
  summary.append(el("span", "dsk2-note", o.text));
  if (o.button) summary.append(o.button);
  const list = el("div", "dsk2-list");
  list.append(...[...rows].map(([name, r]) => buildRow(name, r, a)));
  const panel = el("div", "dsk2-card");
  panel.append(head, summary, list);
  if (count(rows, "idle") >= 2 && !count(rows, "queued", "running")) {
    const foot = el("div", "dsk2-foot");
    foot.append(button("Hide for now", a.dismissAll));
    panel.append(foot);
  }
  return panel;
}
function createCard() {
  let host = null;
  let wasOpen = false;
  return {
    render({ rows, open, ...actions }) {
      if (rows.size === 0) {
        host == null ? void 0 : host.remove();
        host = null;
        return;
      }
      if (!host) {
        ensureCardStyles();
        host = el("div", "dsk2-root");
        host.setAttribute("role", "status");
        host.setAttribute("aria-live", "polite");
        host.dataset.dshUpdateKit = "";
        document.body.appendChild(host);
      }
      const [pillIcon, tone, label] = pillState(rows);
      const pill = el("button", `dsk2-pill ${tone}`);
      pill.type = "button";
      pill.setAttribute("aria-expanded", String(open));
      pill.onclick = actions.toggle;
      pill.append(icon(pillIcon, pillIcon === "spin" ? "dsk2-spin" : ""), el("span", "", label));
      if (!open) {
        wasOpen = false;
        return host.replaceChildren(pill);
      }
      const panel = buildPanel(rows, { ...actions }, { collapse: true });
      if (!wasOpen) panel.classList.add("dsk2-enter");
      wasOpen = true;
      host.replaceChildren(panel, pill);
    },
    destroy() {
      host == null ? void 0 : host.remove();
      host = null;
    }
  };
}
function createInlineView(container) {
  return {
    render({ rows, ...actions }) {
      ensureCardStyles();
      if (rows.size === 0) {
        const empty = el("div", "dsk2-card dsk2-inline dsk2-empty");
        empty.append(el("span", "dsk2-note", "All plugins are up to date."), button("Check for updates", actions.checkNow, "ghost"));
        return container.replaceChildren(empty);
      }
      const panel = buildPanel(rows, actions, { collapse: false });
      panel.classList.add("dsk2-inline");
      container.replaceChildren(panel);
    },
    destroy() {
      container.replaceChildren();
    }
  };
}
var el, button, sub, count, plural;
var init_card = __esm({
  "node_modules/dsh-update-kit/src/card.js"() {
    init_css();
    init_icons();
    el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== void 0) e.textContent = text;
      return e;
    };
    button = (label, onClick, kind = "ghost") => {
      const b = el("button", `dsk2-btn dsk2-${kind}`, label);
      b.type = "button";
      b.onclick = onClick;
      return b;
    };
    sub = (...parts) => {
      const s = el("span", "dsk2-sub");
      for (const p of parts) s.append(typeof p === "string" ? p : Object.assign(el("b"), { textContent: p.b }));
      return s;
    };
    count = (rows, ...phases) => [...rows.values()].filter((r) => phases.includes(r.phase)).length;
    plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  }
});

// node_modules/dsh-update-kit/src/constants.js
var GLOBAL_KEY, DISMISS_KEY, FIRST_CHECK_MS, CHECK_EVERY_MS, CLICK_REFRESH_GAP_MS, FOCUS_REFRESH_GAP_MS, TAB_ID;
var init_constants = __esm({
  "node_modules/dsh-update-kit/src/constants.js"() {
    GLOBAL_KEY = "__dshUpdateKit.v2";
    DISMISS_KEY = "dshUpdateKit.dismissed";
    FIRST_CHECK_MS = 3e3;
    CHECK_EVERY_MS = 15 * 6e4;
    CLICK_REFRESH_GAP_MS = 5e3;
    FOCUS_REFRESH_GAP_MS = 2 * 6e4;
    TAB_ID = "dsh-update-kit";
  }
});

// node_modules/dsh-update-kit/src/dot.js
function createIndicator(doc = document) {
  return (on) => {
    if (on) ensureCardStyles();
    doc.documentElement.toggleAttribute("data-dsk2-updates", on);
  };
}
var init_dot = __esm({
  "node_modules/dsh-update-kit/src/dot.js"() {
    init_css();
  }
});

// node_modules/dsh-update-kit/src/dismissed.js
function createDismissed(storage = globalThis.localStorage) {
  const read = () => {
    try {
      return JSON.parse(storage.getItem(DISMISS_KEY) || "{}");
    } catch {
      return {};
    }
  };
  return {
    has: (name, version) => read()[name] === version,
    add: (name, version) => {
      try {
        storage.setItem(DISMISS_KEY, JSON.stringify({ ...read(), [name]: version }));
      } catch {
      }
    }
  };
}
var init_dismissed = __esm({
  "node_modules/dsh-update-kit/src/dismissed.js"() {
    init_constants();
  }
});

// node_modules/dsh-update-kit/src/kit.js
function createKit({ api, restart, dismissed, view, indicator = () => {
}, reload = () => location.reload() }) {
  const views = /* @__PURE__ */ new Set([view]);
  const names = /* @__PURE__ */ new Set();
  const rows = /* @__PURE__ */ new Map();
  let open = false;
  let timer = 0;
  let dead = false;
  let checking = false;
  const render = () => {
    if (dead) return;
    indicator([...rows.values()].some((r) => !r.blocked));
    const state = { rows, open, toggle, update, updateAll, dismiss, dismissAll, restartNow, reload, checkNow: check };
    const floating = views.size > 1 ? { ...state, rows: /* @__PURE__ */ new Map() } : state;
    let first = true;
    for (const v of views) {
      v.render(first ? floating : state);
      first = false;
    }
  };
  const schedule = (ms) => {
    if (!dead) {
      clearTimeout(timer);
      timer = setTimeout(check, ms);
    }
  };
  const toggle = () => {
    open = !open;
    render();
  };
  async function checkOne(name) {
    var _a;
    const row = rows.get(name);
    if (row && row.phase !== "idle") return;
    const found = await api.latest(name).catch(() => null);
    if (!found) return rows.delete(name);
    const shown = (_a = found.target) != null ? _a : found.newest;
    if (dismissed.has(name, shown)) return rows.delete(name);
    rows.set(name, { from: found.installed, to: found.target, newest: found.newest, registry: found.registry, blocked: found.blocked, phase: "idle" });
  }
  async function check() {
    if (dead || checking) return;
    checking = true;
    try {
      for (const name of [...names]) await checkOne(name);
    } finally {
      checking = false;
    }
    render();
    schedule(CHECK_EVERY_MS);
  }
  async function install(name) {
    const row = rows.get(name);
    Object.assign(row, { phase: "running", msg: "" });
    render();
    const result = await api.update(name, row.to, row.registry);
    if (!result.ok) Object.assign(row, { phase: "error", msg: result.message });
    else {
      Object.assign(row, { from: row.to, phase: result.restart ? "restart" : "done", canRestart: result.restart && await restart.supported() });
      if (result.restart) open = true;
    }
    render();
  }
  function update(name) {
    const row = rows.get(name);
    if (row && (row.phase === "idle" || row.phase === "error") && !row.blocked) return install(name);
  }
  async function updateAll() {
    var _a;
    const queue = [...rows].filter(([, r]) => (r.phase === "idle" || r.phase === "error") && !r.blocked).map(([n]) => n);
    for (const n of queue) rows.get(n).phase = "queued";
    open = true;
    render();
    for (const n of queue) if (((_a = rows.get(n)) == null ? void 0 : _a.phase) === "queued") await install(n);
  }
  async function restartNow() {
    const waiting = [...rows.values()].filter((r) => r.phase === "restart");
    for (const r of waiting) Object.assign(r, { phase: "restarting", msg: "" });
    render();
    const result = await restart.run();
    if (result.ok) return reload();
    for (const r of waiting) Object.assign(r, { phase: "restart", msg: result.message });
    render();
  }
  function dismiss(name) {
    var _a;
    const row = rows.get(name);
    dismissed.add(name, (_a = row.to) != null ? _a : row.newest);
    rows.delete(name);
    render();
  }
  function dismissAll() {
    var _a;
    for (const [name, row] of [...rows]) if (row.phase === "idle") {
      dismissed.add(name, (_a = row.to) != null ? _a : row.newest);
      rows.delete(name);
    }
    render();
  }
  return {
    names,
    rows,
    check,
    render,
    add(name) {
      names.add(name);
      schedule(FIRST_CHECK_MS);
    },
    // A plugin being updated unloads and reloads itself: keep its row so the queue survives that.
    remove(name) {
      var _a;
      names.delete(name);
      if (((_a = rows.get(name)) == null ? void 0 : _a.phase) === "idle") rows.delete(name);
      render();
    },
    /** Another place that shows the overview (the Plugins page tab). Returns the remover. */
    addView(v) {
      views.add(v);
      render();
      return () => {
        views.delete(v);
        v.destroy();
      };
    },
    destroy() {
      dead = true;
      clearTimeout(timer);
      indicator(false);
      for (const v of views) v.destroy();
    }
  };
}
var init_kit = __esm({
  "node_modules/dsh-update-kit/src/kit.js"() {
    init_constants();
  }
});

// node_modules/dsh-update-kit/src/pluginsTab.js
function makeUpdatesTab(kit) {
  return function UpdatesTab() {
    const ref = (0, import_react.useRef)(null);
    (0, import_react.useEffect)(() => {
      const view = createInlineView(ref.current);
      return kit.addView(view);
    }, []);
    return (0, import_react.createElement)("div", { ref, className: "dsk2-tab", style: { padding: "8px 4px" } });
  };
}
function registerTab(ctx, Tab) {
  return ctx.slots.inject("plugins.tab", () => ctx.slots.register({ name: "plugins.tab", id: TAB_ID, order: 5, label: () => "Updates" }, Tab));
}
var import_react;
var init_pluginsTab = __esm({
  "node_modules/dsh-update-kit/src/pluginsTab.js"() {
    import_react = require("react");
    init_card();
    init_constants();
  }
});

// node_modules/dsh-update-kit/src/restart.js
function createRestart(fetchFn = (...a) => fetch(...a), sleep2 = (ms) => new Promise((r) => setTimeout(r, ms))) {
  const info2 = async () => {
    try {
      const r = await fetchFn(RESTART_ROUTE, { cache: "no-store" });
      return r.ok ? await r.json() : null;
    } catch {
      return null;
    }
  };
  return {
    /** Does the host half exist and know how to restart this dsh? */
    supported: async () => {
      var _a;
      return ((_a = await info2()) == null ? void 0 : _a.supported) === true;
    },
    /** Restart, then wait until a server with a different boot id answers. Resolves { ok, message? }. */
    async run() {
      var _a;
      const before = await info2();
      let res;
      try {
        res = await fetchFn(RESTART_ROUTE, { method: "POST" });
      } catch (e) {
        return { ok: false, message: e.message };
      }
      if (!res.ok) return { ok: false, message: (_a = (await res.json().catch(() => ({}))).error) != null ? _a : `HTTP ${res.status}` };
      for (let i = 0; i < WAIT_TRIES; i++) {
        await sleep2(1e3);
        const now = await info2();
        if ((now == null ? void 0 : now.boot) && now.boot !== (before == null ? void 0 : before.boot)) return { ok: true };
      }
      return { ok: false, message: "dsh did not come back within 2 minutes" };
    }
  };
}
var RESTART_ROUTE, WAIT_TRIES;
var init_restart = __esm({
  "node_modules/dsh-update-kit/src/restart.js"() {
    RESTART_ROUTE = "api/dsh-update-kit/restart";
    WAIT_TRIES = 120;
  }
});

// node_modules/dsh-update-kit/src/triggers.js
function installRefreshTriggers(check, doc = document, now = Date.now) {
  let last = 0;
  const run = (gap) => {
    const t = now();
    if (t - last >= gap) {
      last = t;
      check();
    }
  };
  const onClick = (e) => {
    var _a, _b, _c;
    const row = (_b = (_a = e.target) == null ? void 0 : _a.closest) == null ? void 0 : _b.call(_a, 'button, a, [role="button"]');
    if ((_c = row == null ? void 0 : row.querySelector) == null ? void 0 : _c.call(row, PLUGINS_ICON)) run(CLICK_REFRESH_GAP_MS);
  };
  const onVisible = () => {
    if (doc.visibilityState === "visible") run(FOCUS_REFRESH_GAP_MS);
  };
  doc.addEventListener("click", onClick, true);
  doc.addEventListener("visibilitychange", onVisible);
  return () => {
    doc.removeEventListener("click", onClick, true);
    doc.removeEventListener("visibilitychange", onVisible);
  };
}
var PLUGINS_ICON;
var init_triggers = __esm({
  "node_modules/dsh-update-kit/src/triggers.js"() {
    init_constants();
    PLUGINS_ICON = 'svg[data-icon^="dsw-icon-plugin-pinwheel"]';
  }
});

// node_modules/dsh-update-kit/src/index.js
var src_exports = {};
__export(src_exports, {
  registerUpdateNotice: () => registerUpdateNotice
});
function registerUpdateNotice(ctx, packageName) {
  var _a, _b, _c;
  const manager = (_a = ctx == null ? void 0 : ctx.remote) == null ? void 0 : _a.pluginManager;
  if (typeof document === "undefined" || !manager) return () => {
  };
  const shared = (_c = window[_b = GLOBAL_KEY]) != null ? _c : window[_b] = createShared();
  shared.providers.set(packageName, manager);
  shared.ctxs.set(packageName, ctx);
  shared.kit.add(packageName);
  claimTab(shared, packageName, ctx);
  return () => {
    shared.providers.delete(packageName);
    shared.ctxs.delete(packageName);
    shared.kit.remove(packageName);
    if (shared.kit.names.size === 0) {
      shared.off();
      shared.kit.destroy();
      delete window[GLOBAL_KEY];
    }
  };
}
function createShared() {
  const providers = /* @__PURE__ */ new Map();
  const api = createApi(() => {
    var _a;
    return (_a = providers.values().next().value) != null ? _a : null;
  });
  const kit = createKit({ api, restart: createRestart(), dismissed: createDismissed(), view: createCard(), indicator: createIndicator() });
  const shared = { kit, providers, ctxs: /* @__PURE__ */ new Map(), tabOwner: null, Tab: makeUpdatesTab(kit) };
  shared.off = installRefreshTriggers(() => kit.check());
  return shared;
}
function claimTab(shared, name, ctx) {
  if (shared.tabOwner) return;
  shared.tabOwner = name;
  try {
    ctx.effect(() => {
      const off = registerTab(ctx, shared.Tab);
      return () => {
        off == null ? void 0 : off();
        if (shared.tabOwner !== name) return;
        shared.tabOwner = null;
        queueMicrotask(() => {
          for (const [n, c] of shared.ctxs) {
            claimTab(shared, n, c);
            if (shared.tabOwner) break;
          }
        });
      };
    }, "dsh-update-kit: Updates tab");
  } catch {
    shared.tabOwner = null;
  }
}
var init_src = __esm({
  "node_modules/dsh-update-kit/src/index.js"() {
    init_api();
    init_card();
    init_constants();
    init_dot();
    init_dismissed();
    init_kit();
    init_pluginsTab();
    init_restart();
    init_triggers();
  }
});

// src/client/index.js
var react = require("react");
var { registerUpdateNotice: registerUpdateNotice2 } = (init_src(), __toCommonJS(src_exports));
var h = react.createElement;
var ROUTE = "api/dsh-restart";
var base = {
  height: 32,
  border: "none",
  borderRadius: 8,
  background: "transparent",
  font: "inherit",
  fontSize: 14,
  color: "var(--dsw-alias-label-secondary, currentColor)",
  display: "flex",
  alignItems: "center",
  gap: 8,
  cursor: "pointer"
};
var wideStyle = Object.assign({}, base, { width: "100%", padding: "0 10px" });
var railStyle = Object.assign({}, base, { width: 32, padding: 0, justifyContent: "center", margin: "0 auto" });
function Icon(props) {
  return h(
    "svg",
    {
      width: 16,
      height: 16,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      style: props.spin ? { animation: "dsh-sr-spin 1s linear infinite" } : void 0
    },
    h("style", null, "@keyframes dsh-sr-spin{to{transform:rotate(360deg)}}"),
    h("path", { d: "M21 12a9 9 0 1 1-2.64-6.36" }),
    h("path", { d: "M21 3v6h-6" })
  );
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var info = () => fetch(ROUTE, { cache: "no-store" }).then((r) => r.ok ? r.json() : null, () => null);
async function waitForNewBoot(oldBoot) {
  for (let i = 0; i < 120; i++) {
    await sleep(1e3);
    const b = await info();
    if (b && b.boot && b.boot !== oldBoot) return true;
  }
  return false;
}
function RestartButton(props) {
  const [how, setHow] = react.useState(null);
  const [phase, setPhase] = react.useState("idle");
  react.useEffect(() => {
    info().then(setHow);
  }, []);
  if (!how || !how.mode) return null;
  const onClick = async () => {
    if (phase === "busy") return;
    const via = how.mode === "systemd" ? "systemd (" + how.unit + ")" : "an in-place restart";
    if (!window.confirm("Restart dsh via " + via + "?\nRunning sessions will be interrupted.")) return;
    setPhase("busy");
    try {
      const res = await fetch(ROUTE, { method: "POST" });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "HTTP " + res.status);
      if (await waitForNewBoot(how.boot)) return window.location.reload();
      throw new Error("dsh did not come back within 2 minutes");
    } catch (e) {
      setPhase("idle");
      window.alert("Restart failed: " + (e && e.message ? e.message : e));
    }
  };
  const label = phase === "busy" ? "Restarting dsh\u2026" : "Restart dsh";
  return h(
    "button",
    {
      type: "button",
      style: props.wide ? wideStyle : railStyle,
      title: label,
      "aria-label": label,
      disabled: phase === "busy",
      onClick,
      onMouseEnter: (e) => {
        e.currentTarget.style.background = "var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05))";
      },
      onMouseLeave: (e) => {
        e.currentTarget.style.background = "transparent";
      }
    },
    h(Icon, { spin: phase === "busy" }),
    props.wide ? h("span", null, label) : null
  );
}
module.exports.inject = ["slots", "remote", "remote:pluginManager"];
module.exports.apply = function(ctx) {
  ctx.effect(() => registerUpdateNotice2(ctx, "dsh-restart-anywhere"), "dsh-restart-anywhere: update notice");
  ctx.effect(
    () => ctx.slots.inject("sidebar.footer.action", () => ctx.slots.register({ name: "sidebar.footer.action", id: "dsh-restart-anywhere", order: 10 }, RestartButton)),
    "dsh-restart-anywhere: sidebar button"
  );
};

return module.exports;
}});
