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
function createApi(manager, newId = () => globalThis.crypto.randomUUID()) {
  return {
    /** Newest stable update for `name`: { installed, registry, target, blocked } or null when none/not updatable. */
    async latest(name) {
      var _a;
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
    STYLE_ID = "dsuk-style";
    CSS = `
.dsuk-card { --dsuk-line: color-mix(in srgb, var(--dsw-alias-label-primary, #888) 12%, transparent);
  position: fixed; right: 16px; bottom: 16px; z-index: 9999; box-sizing: border-box; width: 348px; max-width: calc(100vw - 32px);
  max-height: min(60vh, 520px); overflow: auto; padding: 6px; border-radius: 16px; font: 13px/1.4 inherit; font-family: inherit;
  color: var(--dsw-alias-label-primary, #111); background: var(--dsw-alias-bg-base, #fff);
  border: 1px solid var(--dsuk-line); box-shadow: 0 12px 40px rgba(0,0,0,.22), 0 2px 8px rgba(0,0,0,.08);
  animation: dsuk-in 220ms cubic-bezier(.2,.8,.2,1); }
@keyframes dsuk-in { from { opacity: 0; transform: translateY(8px) scale(.98); } }
@media (prefers-reduced-motion: reduce) { .dsuk-card, .dsuk-spin, .dsuk-bar::after { animation: none !important; } }
.dsuk-head { display: flex; align-items: center; gap: 8px; padding: 8px 10px 6px; font-weight: 600; font-size: 13px; }
.dsuk-head svg { flex: none; color: var(--dsw-alias-label-secondary, #666); }
.dsuk-count { margin-left: auto; min-width: 18px; padding: 0 6px; border-radius: 9px; text-align: center; font-size: 11.5px; font-weight: 600;
  background: var(--dsw-alias-bg-skeleton, rgba(127,127,127,.15)); color: var(--dsw-alias-label-secondary, #666); }
.dsuk-row { display: flex; flex-direction: column; gap: 8px; padding: 10px; border-radius: 12px; }
.dsuk-row + .dsuk-row { border-top: 1px solid var(--dsuk-line); border-radius: 0; }
.dsuk-main { display: flex; align-items: center; gap: 10px; min-width: 0; }
.dsuk-icon { flex: none; display: inline-flex; color: var(--dsw-alias-label-secondary, #666); }
.dsuk-ok { color: var(--dsw-alias-state-success-primary, #1a9d55); }
.dsuk-warn { color: var(--dsw-alias-state-warning-primary, #c77d0a); }
.dsuk-err { color: var(--dsw-alias-state-error-primary, #d33); }
.dsuk-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.dsuk-name { font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsuk-sub { font-size: 12px; color: var(--dsw-alias-label-caption, #888); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsuk-sub b { font-weight: 550; color: var(--dsw-alias-label-secondary, #666); font-variant-numeric: tabular-nums; }
.dsuk-actions { display: flex; justify-content: flex-end; gap: 6px; }
.dsuk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 12px; border-radius: 9px; border: 1px solid transparent;
  font: inherit; font-size: 12.5px; font-weight: 550; line-height: 1.2; cursor: pointer; white-space: nowrap;
  transition: background 120ms ease, opacity 120ms ease, color 120ms ease; }
.dsuk-btn:focus-visible { outline: 2px solid var(--dsw-alias-label-secondary, #666); outline-offset: 2px; }
.dsuk-btn:disabled { opacity: .4; cursor: default; }
.dsuk-primary { background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-label-primary, #111)); color: var(--dsw-alias-label-primary-inverted, var(--dsw-alias-bg-base, #fff)); }
.dsuk-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-label-primary, #111)); opacity: .88; }
.dsuk-ghost { background: transparent; color: var(--dsw-alias-label-secondary, #666); }
.dsuk-ghost:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12)); color: var(--dsw-alias-label-primary, #111); }
.dsuk-bar-actions { padding: 0 10px 8px; }
.dsuk-bar { position: relative; height: 3px; border-radius: 2px; overflow: hidden; background: var(--dsw-alias-bg-skeleton, rgba(127,127,127,.15)); }
.dsuk-bar::after { content: ''; position: absolute; inset: 0 auto 0 0; width: 38%; border-radius: 2px; background: var(--dsw-alias-label-primary, #111); opacity: .75;
  animation: dsuk-slide 1.1s ease-in-out infinite; }
@keyframes dsuk-slide { from { transform: translateX(-100%); } to { transform: translateX(270%); } }
.dsuk-spin { animation: dsuk-rot 900ms linear infinite; }
@keyframes dsuk-rot { to { transform: rotate(360deg); } }
.dsuk-note { font-size: 12px; color: var(--dsw-alias-label-secondary, #666); }
.dsuk-msg { font-size: 12px; color: var(--dsw-alias-state-error-primary, #d33); }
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
      error: ["M12 8v4", "M12 16h.01", "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z"]
    };
  }
});

// node_modules/dsh-update-kit/src/card.js
function describe(name, r, a) {
  const later = button("Later", () => a.dismiss(name));
  switch (r.phase) {
    case "running":
      return { icon: ["spin", "", "dsuk-spin"], sub: sub("Updating\u2026"), bar: true };
    case "restarting":
      return { icon: ["spin", "", "dsuk-spin"], sub: sub("Restarting dsh\u2026"), bar: true };
    case "error":
      return { icon: ["error", "dsuk-err"], sub: sub(r.msg), foot: [later, button("Retry", () => a.update(name), "primary")] };
    case "done":
      return { icon: ["check", "dsuk-ok"], sub: sub("Updated to ", { b: r.from }, ". Reload to use it."), foot: [button("Reload", a.reload, "primary")] };
    case "restart":
      return {
        icon: ["restart", "dsuk-warn"],
        sub: sub("Updated to ", { b: r.from }, ". ", r.msg || "Restart dsh to apply it."),
        // With several waiting, one shared button in the header restarts for all of them.
        foot: a.sharedRestart ? void 0 : r.canRestart ? [button("Restart now", a.restartNow, "primary")] : [el("span", "dsuk-note", "Restart dsh yourself to apply this update.")]
      };
    default:
      if (r.blocked) return { icon: ["warn", "dsuk-warn"], sub: sub("Version ", { b: r.newest }, " needs a different dsh"), foot: [later] };
      return { icon: ["up", ""], sub: sub({ b: r.from }, " \u2192 ", { b: r.to }), foot: [later, button("Update", () => a.update(name), "primary")] };
  }
}
function buildRow(name, r, a) {
  var _a;
  const d = describe(name, r, a);
  const row = el("div", "dsuk-row");
  const main = el("div", "dsuk-main");
  const ic = el("span", `dsuk-icon ${(_a = d.icon[1]) != null ? _a : ""}`);
  ic.append(icon(d.icon[0], d.icon[2]));
  const title = el("span", "dsuk-name", name);
  title.title = name;
  const text = el("div", "dsuk-text");
  text.append(title, d.sub);
  main.append(ic, text);
  row.append(main);
  if (d.bar) row.append(el("div", "dsuk-bar"));
  if (d.foot) {
    const f = el("div", "dsuk-actions");
    f.append(...d.foot);
    row.append(f);
  }
  return row;
}
function headerActions(rows, a) {
  const all = [...rows.values()];
  const idle = all.filter((r) => r.phase === "idle" && !r.blocked).length;
  const restartable = all.filter((r) => r.phase === "restart");
  const out = [];
  if (idle >= 2) out.push(button("Update all", a.updateAll, "primary"));
  if (restartable.length >= 2 && restartable.every((r) => r.canRestart)) out.push(button("Restart now", a.restartNow, "primary"));
  return out;
}
function createCard() {
  let host = null;
  return {
    render({ rows, ...actions }) {
      if (rows.size === 0) {
        host == null ? void 0 : host.remove();
        host = null;
        return;
      }
      if (!host) {
        ensureCardStyles();
        host = el("div", "dsuk-card");
        host.setAttribute("role", "status");
        host.setAttribute("aria-live", "polite");
        host.dataset.dshUpdateKit = "";
        document.body.appendChild(host);
      }
      const head = el("div", "dsuk-head");
      head.append(icon("up"), el("span", "", "Plugin updates"), el("span", "dsuk-count", String(rows.size)));
      const bar = headerActions(rows, actions);
      const sharedRestart = bar.length > 0 && [...rows.values()].filter((r) => r.phase === "restart").length >= 2;
      const rowActions = { ...actions, sharedRestart };
      const toolbar = bar.length ? Object.assign(el("div", "dsuk-actions dsuk-bar-actions"), {}) : null;
      toolbar == null ? void 0 : toolbar.append(...bar);
      host.replaceChildren(head, ...toolbar ? [toolbar] : [], ...[...rows].map(([name, r]) => buildRow(name, r, rowActions)));
    },
    destroy() {
      host == null ? void 0 : host.remove();
      host = null;
    }
  };
}
var el, button, sub;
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
      const b = el("button", `dsuk-btn dsuk-${kind}`, label);
      b.type = "button";
      b.onclick = onClick;
      return b;
    };
    sub = (...parts) => {
      const s = el("span", "dsuk-sub");
      for (const p of parts) s.append(typeof p === "string" ? p : Object.assign(el("b"), { textContent: p.b }));
      return s;
    };
  }
});

// node_modules/dsh-update-kit/src/constants.js
var GLOBAL_KEY, DISMISS_KEY, FIRST_CHECK_MS, CHECK_EVERY_MS;
var init_constants = __esm({
  "node_modules/dsh-update-kit/src/constants.js"() {
    GLOBAL_KEY = "__dshUpdateKit";
    DISMISS_KEY = "dshUpdateKit.dismissed";
    FIRST_CHECK_MS = 3e3;
    CHECK_EVERY_MS = 6 * 36e5;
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
function createKit({ api, restart, dismissed, view, reload = () => location.reload() }) {
  const names = /* @__PURE__ */ new Set();
  const rows = /* @__PURE__ */ new Map();
  let timer = 0;
  let dead = false;
  const render = () => {
    if (!dead) view.render({ rows, update, updateAll, dismiss, restartNow, reload });
  };
  const schedule = (ms) => {
    if (!dead) {
      clearTimeout(timer);
      timer = setTimeout(check, ms);
    }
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
    if (dead) return;
    for (const name of [...names]) await checkOne(name);
    render();
    schedule(CHECK_EVERY_MS);
  }
  async function update(name) {
    const row = rows.get(name);
    if (!row || row.phase === "running" || row.blocked) return;
    Object.assign(row, { phase: "running", msg: "" });
    render();
    const result = await api.update(name, row.to, row.registry);
    if (!result.ok) Object.assign(row, { phase: "error", msg: result.message });
    else Object.assign(row, { from: row.to, phase: result.restart ? "restart" : "done", canRestart: result.restart && await restart.supported() });
    render();
  }
  async function updateAll() {
    for (const [name, row] of [...rows]) if (row.phase === "idle" && !row.blocked) await update(name);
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
  return {
    names,
    rows,
    check,
    render,
    add(name) {
      names.add(name);
      schedule(FIRST_CHECK_MS);
    },
    remove(name) {
      names.delete(name);
      rows.delete(name);
      render();
    },
    destroy() {
      dead = true;
      clearTimeout(timer);
      view.destroy();
    }
  };
}
var init_kit = __esm({
  "node_modules/dsh-update-kit/src/kit.js"() {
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
  const kit = (_c = window[_b = GLOBAL_KEY]) != null ? _c : window[_b] = createKit({ api: createApi(manager), restart: createRestart(), dismissed: createDismissed(), view: createCard() });
  kit.add(packageName);
  return () => {
    kit.remove(packageName);
    if (kit.names.size === 0) {
      kit.destroy();
      delete window[GLOBAL_KEY];
    }
  };
}
var init_src = __esm({
  "node_modules/dsh-update-kit/src/index.js"() {
    init_api();
    init_card();
    init_constants();
    init_dismissed();
    init_kit();
    init_restart();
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
