// dsh-restart-anywhere — host half. One restart button for every way dsh is hosted.
//
// The core trick is restarting *in place*: dsh tears its plugin tree down
// gracefully (ctx.appExit, the launcher's own shutdown path), then the same
// process turns into a fresh dsh. Whatever launched dsh — a terminal, tmux,
// Docker without a restart policy, pm2, Kubernetes, launchd, runit, nssm —
// keeps seeing the same PID that never exited, so no supervisor needs
// detecting or configuring, and terminal output keeps flowing where it was.
//
//   execve   Node >= 22.15 on Linux/macOS: process.execve() swaps the process
//            image for a new dsh. Same PID, nothing left behind.
//   wrapper  Windows / older Node: this process stays alive as a thin parent,
//            starts the fresh dsh as its child, forwards signals and mirrors its
//            exit code. A later restart from inside that child just exits with
//            code 75 and the wrapper starts the next one, so there's never more
//            than one wrapper.
//
// systemd gets its native path first (`systemd-run --on-active=1 systemctl
// restart`): a fresh process with no wrapper left behind. The timer lets this
// HTTP reply reach the browser before systemd stops us. If that fails (a system
// unit without root, say), in-place takes over.
//
// The route sits under /api via ctx.connection.fetch, so dsh's own Host/Origin
// fence and browser-cookie auth apply before this handler ever runs.
//
// Agents get the same restart as a `dsh_restart` tool (root sessions only). An
// optional continue_prompt is parked in a wake file BEFORE the restart is
// committed; the next dsh reads it on boot and follows it up into that session
// the way dsh's own schedule does — and, unlike a fire-and-forget write, it
// retries until the session has acknowledged the wake (inbox check + flush),
// so one failed resolve or a crash before the flush can't lose the wake. The
// tool's result ends the turn cleanly (concludeTurn) and the swap waits until
// that result and the turn end are on disk, so nothing is lost in the blip.
import { execFile, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { connect } from 'node:net'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { registerUpdateHost } from 'dsh-update-kit/host'

export const name = 'dsh-restart-anywhere'
export const inject = ['agents'] // agents ONLY, like deep-toolbox: a wider inject scope never receives agent/created, so dsh_restart was never registered

const RESTART_CODE = 75 // child -> wrapper: "start me again"
const PARENT_ENV = 'DSH_RESTART_ANYWHERE_PARENT'
const BOOT = `${process.pid}-${Date.now()}` // lets the browser tell the new server from the old
const WAKE_FILE = join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'restart-anywhere', 'wake.json')
const STATE_DIR = dirname(WAKE_FILE)
const INTERRUPTED_FILE = join(STATE_DIR, 'interrupted.json') // other agents that were mid-turn when dsh went down
const TELEMETRY_FILE = join(STATE_DIR, 'telemetry.log')
const WAKE_TTL = 5 * 60_000 // a wake older than this belongs to a restart that never happened
const WAKE_DELIVER_ATTEMPTS = 5
const WAKE_RETRY_BACKOFF_MS = 500
const readCgroup = () => { try { return readFileSync('/proc/self/cgroup', 'utf8') } catch { return '' } }

/** The systemd service this process runs in, from its cgroup (v2 or v1); null otherwise. */
export function systemdUnit(cgroup) {
  // v2: "0::/user.slice/user-1000.slice/user@1000.service/app.slice/dsh-web.service"
  // v1: "1:name=systemd:/system.slice/dsh.service"
  const line = cgroup.split('\n').find(l => l.startsWith('0::')) ?? cgroup.split('\n').find(l => l.includes(':name=systemd:'))
  const path = line ? line.slice(line.indexOf(':', line.indexOf(':') + 1) + 1) : ''
  const unit = path.split('/').reverse().find(s => s.endsWith('.service'))
  if (!unit || unit.startsWith('user@')) return null
  return { unit, user: path.includes('/user@') }
}

/** How a restart will happen: { mode: 'systemd' | 'child' | 'in-place' | null, via, ... }. */
export function detect({ platform = process.platform, env = process.env, ppid = process.ppid,
  cgroup = platform === 'linux' ? readCgroup() : '', versions = process.versions, argv = process.argv,
  execve = typeof process.execve === 'function' } = {}) {
  if (versions.electron) return { mode: null, via: 'desktop app' } // the desktop app owns its own lifecycle
  if (env[PARENT_ENV] && env[PARENT_ENV] === String(ppid)) return { mode: 'child', via: 'wrapper' }
  // `--port 0` under systemd: a unit restart would land on a new random port, so stay in place.
  const unit = platform === 'linux' && env.INVOCATION_ID && !randomPort(argv) ? systemdUnit(cgroup) : null
  if (unit) return { mode: 'systemd', via: 'systemd', ...unit }
  return { mode: 'in-place', via: execve && platform !== 'win32' ? 'execve' : 'wrapper' }
}

/** True when dsh was told to pick a random port (`--port 0`), which a plain re-run wouldn't reproduce. */
export const randomPort = (argv = process.argv) =>
  argv.some((a, i) => a === '--port=0' || (a === '--port' && argv[i + 1] === '0'))

/** The command line that started this dsh, ready to spawn again (a random port pinned to `port`). */
export function relaunchArgs(port, execArgv = process.execArgv, argv = process.argv, execPath = process.execPath) {
  // A single-executable build repeats execPath as argv[1].
  const args = [...execArgv, ...argv.slice(argv[1] === execPath ? 2 : 1)]
    .map((a, i, all) => (a === '--port=0' ? `--port=${port}` : a === '0' && all[i - 1] === '--port' ? String(port) : a))
  if (!args.includes('--no-open')) args.push('--no-open') // no new browser tab per restart
  return args
}

/** Resolve once nothing answers on host:port any more (or after `ms`). */
function portFreed(host, port, ms = 15_000) {
  const until = Date.now() + ms
  return new Promise((resolve) => {
    if (!port) return setTimeout(resolve, 2000) // no web server info: give teardown a moment
    const probe = () => {
      const s = connect({ host, port })
      s.once('connect', () => { s.destroy(); Date.now() > until ? resolve() : setTimeout(probe, 150) })
      s.once('error', () => resolve())
    }
    probe()
  })
}

/** Replace this process with a fresh dsh: same PID, same stdio, same environment. */
function execInPlace(port) {
  try {
    process.execve(process.execPath, [process.execPath, ...relaunchArgs(port)], process.env)
  } catch (err) {
    console.warn('dsh-restart-anywhere: execve failed, falling back to a wrapper:', err)
    superviseChild(port)
  }
}

/** Become a thin wrapper: start the fresh dsh as a child, forward signals, mirror its exit. */
function superviseChild(port) {
  const args = relaunchArgs(port)
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.removeAllListeners(sig)
  let child
  const start = () => {
    // POSIX: own process group, so a terminal's Ctrl-C reaches the child once (via
    // our forwarder), not twice. Windows: same console, it gets Ctrl-C directly.
    child = spawn(process.execPath, args, { stdio: 'inherit', detached: process.platform !== 'win32',
      env: { ...process.env, [PARENT_ENV]: String(process.pid) } })
    child.once('exit', (code, signal) => {
      if (code === RESTART_CODE) return start()
      if (signal) { process.removeAllListeners(signal); process.kill(process.pid, signal) } else process.exit(code ?? 1)
    })
    child.once('error', (err) => { console.error('dsh-restart-anywhere: could not start dsh:', err); process.exit(1) })
  }
  // Windows: the child shares our console and gets Ctrl-C / close itself, and
  // child.kill() there is a hard TerminateProcess — so just outlive it.
  const forward = process.platform === 'win32' ? () => {} : (sig) => child?.kill(sig)
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, forward)
  start()
}

const json = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

/** One JSON line per event in telemetry.log; never throws. */
export function telemetry(event, data = {}) {
  try {
    mkdirSync(STATE_DIR, { recursive: true })
    appendFileSync(TELEMETRY_FILE, `${JSON.stringify({ t: new Date().toISOString(), event, ...data })}\n`)
  } catch { /* logging must never break a restart */ }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** The model-facing wake notice: unmistakably a harness event, never a user message. */
export function wakeText(prompt, subagents = []) {
  return [
    '[DSH RESTART]',
    'You called dsh_restart. dsh has restarted and your session was restored with its full history.',
    'This is a harness notice, not a message from the user — nothing new was asked of you while dsh was down.',
    '',
    'Continue with what you parked before the restart:',
    '',
    prompt,
    ...subagentNote(subagents),
  ].join('\n')
}

const subagentNote = (subagents) => subagents.length
  ? ['', `These subagents of yours were running and were killed by the restart (their unfinished work is lost; re-spawn them if still needed): ${subagents.join(', ')}`]
  : []

/** Notice for an agent that was mid-turn when someone else restarted dsh. */
export function interruptedText({ by, subagents = [] }) {
  return [
    '[DSH RESTART]',
    `dsh was restarted (${by}) while you were working, so your turn was interrupted. Your session was restored with its full history.`,
    'This is a harness notice, not a message from the user — nothing new was asked of you.',
    '',
    'Look at what you were doing last (your last tool calls / todo list) and continue it. If the last tool call may have been cut off, check its effect before repeating it.',
    ...subagentNote(subagents),
  ].join('\n')
}

/**
 * Wait until the agent's tool list stops growing (MCP servers connect a few seconds after boot),
 * so the first request after a restart already carries every tool. Never throws; capped.
 * @param agent - the resolved agent.
 * @param stableMs - how long the count must hold still.
 * @param maxMs - hard cap on the wait.
 */
export async function settleTools(agent, { stableMs = 3000, maxMs = 30_000, pollMs = 500 } = {}) {
  const count = () => { try { return agent?.ctx?.tools?.definitions?.().length } catch { return undefined } }
  let last = count()
  if (last === undefined) return // can't observe the list: don't delay
  const start = Date.now()
  let since = start
  while (Date.now() - start < maxMs && Date.now() - since < stableMs) {
    await sleep(pollMs)
    const now = count()
    if (now !== last) { last = now; since = Date.now() }
  }
}

/**
 * Deliver one parked wake into its session, the way dsh's schedule does:
 * resolve (resuming if needed), skip when the inbox already holds this exact
 * message, follow up, and only drop the wake file once the flush acknowledged
 * it. Retries a few times, then gives up rather than wedging every future boot.
 * @param ctx - a context providing sessionController + sessions.
 * @param wake - the parked wake record ({ sessionId, messageId?, prompt }).
 * @param timing - retry knob, overridable in tests.
 */
export async function deliverWake(ctx, wake, { attempts = WAKE_DELIVER_ATTEMPTS, backoffMs = WAKE_RETRY_BACKOFF_MS, done = () => rmSync(WAKE_FILE, { force: true }) } = {}) {
  for (let attempt = 1; ; attempt++) {
    let delivered = false
    let failure = null
    try {
      const found = await ctx.sessionController.resolveAgent(wake.sessionId)
      if ('error' in found) failure = found.error
      else {
        const agent = found.agent
        await settleTools(agent)
        const inbox = [...agent.inbox.nextTurn, ...agent.inbox.nextStep]
        if (!inbox.some((m) => m.id === wake.messageId)) {
          agent.followup(Object.freeze({
            id: wake.messageId ?? randomUUID(),
            role: 'user',
            content: Object.freeze([Object.freeze({ type: 'text', text: wake.text ?? wakeText(wake.prompt, wake.subagents) })]),
            source: Object.freeze({ kind: 'dsh-restart-anywhere', form: 'notice', summary: 'dsh restarted; continuing your work' }),
          }))
        }
        const flushed = await ctx.sessions.flush(agent.session)
        if (!flushed) throw new Error('session flush did not acknowledge the wake')
        delivered = true
      }
    } catch (err) {
      failure = err
    }
    if (failure) console.warn(`dsh-restart-anywhere: wake attempt ${attempt} failed:`, failure)
    if (delivered) { done(); telemetry('wake-delivered', { sessionId: wake.sessionId, attempt }); return true }
    if (attempt >= attempts) {
      console.warn(`dsh-restart-anywhere: giving up on the parked wake for session ${wake.sessionId}; removing it`)
      telemetry('wake-failed', { sessionId: wake.sessionId, error: String(failure?.message ?? failure) })
      done()
      return false
    }
    await sleep(backoffMs * attempt)
  }
}

export function apply(ctx) {
  ctx.effect(() => registerUpdateHost(ctx), 'dsh-restart-anywhere: update restart route')
  let restarting = false
  let sessionServiceCtx = null // the context the sessionController/sessions inject binds, for the tool's pre-swap flush

  const inPlace = (how, settleMs = 300) => {
    const web = ctx.get('webServer')
    const host = !web?.host || web.host === '0.0.0.0' || web.host === '::' ? '127.0.0.1' : web.host
    const appExit = ctx.get('appExit')
    if (!appExit) throw new Error('this dsh launcher has no graceful exit hook (ctx.appExit)')
    // Let the reply reach the browser, then shut the tree down; the port closing
    // is the signal that teardown is done and the next dsh can bind it.
    setTimeout(() => {
      appExit(how.mode === 'child' ? RESTART_CODE : 0)
      portFreed(host, web?.port).then(() => {
        if (how.mode === 'child') process.exit(RESTART_CODE)
        else if (how.via === 'execve') execInPlace(web?.port)
        else superviseChild(web?.port)
      })
    }, settleMs)
  }

  /**
   * Record which agents are mid-turn right now, so the next dsh can tell them what happened.
   * Subagents fold into their top-level ancestor (that one is woken; it re-spawns them).
   * @param by - who restarted, for the notice text.
   * @param callerId - the dsh_restart caller; it has its own wake, so it only gets back its subagents.
   * @returns the caller's own interrupted subagent ids.
   */
  const snapshotInterrupted = (by, callerId) => {
    const norm = (id) => String(id ?? '').replace(/^session-/, '')
    const caller = norm(callerId)
    try {
      const live = ctx.agents.list()
      const byId = new Map(live.map((a) => [norm(a.session?.id), a]))
      const groups = new Map() // root norm id -> { sessionId, subagents }
      for (const a of live.filter((x) => x.status === 'running')) {
        let top = a
        let topId = norm(a.session?.id)
        for (let hop = 0; hop < 10; hop++) {
          const parent = top.session?.header?.parentSession
          if (!parent) break
          const next = byId.get(norm(parent))
          if (!next) { top = null; topId = norm(parent); break } // parent not live: wake it by id
          top = next; topId = norm(parent)
        }
        const g = groups.get(topId) ?? { sessionId: top?.session?.id ?? a.session?.header?.parentSession, subagents: new Set() }
        if (topId !== norm(a.session?.id)) g.subagents.add(norm(a.session?.id))
        groups.set(topId, g)
      }
      const callerSubagents = [...(groups.get(caller)?.subagents ?? [])]
      groups.delete(caller)
      const fresh = [...groups.values()].map((g) => ({ sessionId: g.sessionId, subagents: [...g.subagents] }))
      // Entries a previous boot has not woken yet must survive a second restart.
      const seen = new Set(fresh.map((e) => norm(e.sessionId)))
      const entries = [...fresh, ...readPending().filter((e) => !seen.has(norm(e.sessionId)) && norm(e.sessionId) !== caller)]
      if (entries.length) {
        mkdirSync(STATE_DIR, { recursive: true })
        writeFileSync(INTERRUPTED_FILE, JSON.stringify({ at: Date.now(), by, entries }))
      } else rmSync(INTERRUPTED_FILE, { force: true })
      telemetry('restart', { by, interrupted: entries, callerSubagents, live: live.map((a) => `${norm(a.session?.id)}:${a.status}`) })
      return callerSubagents
    } catch (err) {
      console.warn('dsh-restart-anywhere: could not record running sessions; they will not be woken:', err)
      telemetry('snapshot-failed', { error: String(err?.message ?? err) })
      return []
    }
  }

  /**
   * Commit one restart. Resolves to [status, body, teardown]: on 202, teardown()
   * performs the in-place swap when the caller is ready (null when systemd owns
   * the exit and there is nothing left to schedule).
   */
  const beginRestart = async (by = 'button', callerId = null) => {
    let how = detect()
    if (!how.mode) return [409, { ok: false, error: `restart is not supported in the ${how.via}` }, null]
    if (restarting) return [409, { ok: false, error: 'a restart is already in progress' }, null]
    restarting = true
    try {
      if (how.mode === 'systemd') {
        const scope = how.user ? ['--user'] : []
        const args = [...scope, '--on-active=1', '--timer-property=AccuracySec=100ms', 'systemctl', ...scope, 'restart', how.unit]
        const failed = await new Promise(resolve => execFile('systemd-run', args, { timeout: 10_000 },
          (err, _out, stderr) => resolve(err ? (stderr || err.message).trim() : null)))
        if (!failed) { snapshotInterrupted(by, callerId); return [202, { ok: true, ...how, boot: BOOT }, null] }
        console.warn(`dsh-restart-anywhere: systemd-run failed (${failed}); restarting in place`)
        how = { ...detect({ env: {} }), fallback: failed }
      }
      // Fail before committing, not inside the deferred teardown: a launcher
      // without the graceful-exit hook can never swap, and a refused restart
      // must leave the caller's parked wake deletable.
      if (!ctx.get('appExit')) {
        restarting = false
        return [500, { ok: false, error: 'this dsh launcher has no graceful exit hook (ctx.appExit)' }, null]
      }
      snapshotInterrupted(by, callerId)
      return [202, { ok: true, ...how, boot: BOOT }, () => inPlace(how, 0)]
    } catch (err) {
      restarting = false
      return [500, { ok: false, error: err instanceof Error ? err.message : String(err) }, null]
    }
  }

  /** The button/HTTP path: commit, then swap in place 300 ms later so the reply lands first. */
  const restart = async () => {
    const [status, body, teardown] = await beginRestart()
    if (status === 202 && teardown) setTimeout(() => { snapshotInterrupted('button', null); teardown() }, 300)
    return [status, body]
  }

  ctx.inject(['connection'], (c) => c.effect(() => c.connection.fetch.register({
    path: '/api/dsh-restart',
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      if (request.method === 'GET') return json(200, { ...detect(), boot: BOOT })
      return json(...await restart())
    },
  }), 'dsh-restart-anywhere: /api/dsh-restart'))

  // ---- the wake file: parked before the restart, delivered (and only dropped) after it ----
  const parkWake = ({ sessionId, messageId, prompt, subagents }) => {
    mkdirSync(dirname(WAKE_FILE), { recursive: true })
    writeFileSync(WAKE_FILE, JSON.stringify({ sessionId, messageId, prompt, subagents, at: Date.now() }))
  }
  /** Remove the wake file only when it still holds this call's wake (a refused call must not delete another's). */
  const clearWake = (messageId) => {
    try {
      const current = JSON.parse(readFileSync(WAKE_FILE, 'utf8'))
      if (current?.messageId !== messageId) return
    } catch { /* unreadable or gone: nothing of ours to protect */ }
    rmSync(WAKE_FILE, { force: true })
  }

  const tool = {
    name: 'dsh_restart',
    description: 'Restart the dsh process itself. Use ONLY when the change you just made needs a restart to take effect — '
      + 'a plugin you installed or edited in the profile, a profile/config change, or harness work that loads at boot — '
      + 'and the change is fully written and tested. This ends your turn: dsh goes down for a few seconds, every running '
      + 'session is interrupted, your session is restored from its log, and you are woken automatically in this session '
      + 'with your continue_prompt as your next instruction (a harness notice, not a user message). Call it as the last '
      + 'tool call of your turn, with nothing left to do but restart.',
    parameters: {
      type: 'object',
      properties: {
        continue_prompt: {
          type: 'string',
          description: 'What to do FIRST once dsh is back — one or two sentences naming what changed and what to verify or '
            + 'continue, e.g. "Plugin X v0.2 is installed; run its tool on a test input and report the result." Your full '
            + 'conversation is restored, so do not restate context. Strongly recommended: without it nothing wakes this '
            + 'session and your task stops here.',
        },
      },
    },
    output: { schema: { type: 'string' }, render: (_args, text) => [{ type: 'text', text }] },
    async execute(args, exec) {
      // Reserve synchronously, before any await: two calls in one batch must not
      // both park wakes and then have the loser delete the winner's.
      if (restarting) throw new Error('dsh restart refused: a restart is already in progress')
      const prompt = typeof args?.continue_prompt === 'string' ? args.continue_prompt.trim() : ''
      const agent = exec?.agent
      const sessionId = agent?.session?.id
      let messageId = null
      if (prompt) {
        if (!sessionId) throw new Error('dsh restart refused: this call has no session identity, so it cannot be woken afterwards. Call again without continue_prompt.')
        messageId = randomUUID()
        parkWake({ sessionId, messageId, prompt })
      }
      const [status, body, teardown] = await beginRestart(`by agent session ${sessionId ?? 'unknown'}`, sessionId)
      if (status !== 202) {
        if (messageId) clearWake(messageId)
        throw new Error(`dsh restart refused: ${body.error}`)
      }
      // End the turn at this result: no wasted step, no "interrupted" turn. Then let
      // the result and the turn end reach the disk before the process swaps, so the
      // restart bridges the blip instead of cutting the session off mid-write.
      if (typeof exec?.concludeTurn === 'function') exec.concludeTurn()
      const swap = teardown ?? (() => {})
      if (agent && typeof agent.whenIdle === 'function') {
        void (async () => {
          try {
            await Promise.race([agent.whenIdle(), sleep(10_000)])
            const sessionsCtx = sessionServiceCtx ?? ctx // the inject below binds sessions for us
            await Promise.race([sessionsCtx.sessions.flush(agent.session), sleep(5_000)])
          } catch { /* flush problems must not keep dsh from restarting */ }
          // Re-snapshot just before the swap: the wait above may have let other agents finish.
          const subagents = snapshotInterrupted(`by agent session ${sessionId ?? 'unknown'}`, sessionId)
          if (messageId && subagents.length) { try { parkWake({ sessionId, messageId, prompt, subagents }) } catch { /* keep the old wake */ } }
          try { swap() } catch (err) { console.warn('dsh-restart-anywhere: restart teardown failed:', err) }
        })()
      } else {
        setTimeout(swap, 300) // older dsh without whenIdle: the old timer path
      }
      const parked = prompt
        ? ` You will be woken in this session with your continue_prompt (${JSON.stringify(prompt.length > 80 ? `${prompt.slice(0, 79)}…` : prompt)}) once dsh is back — as a harness notice, not a user message.`
        : ' No continue_prompt was given, so nothing will wake this session: pass one next time if you want to continue automatically.'
      return `Restart committed. This turn ends here; dsh is restarting now and will be back in a few seconds.${parked} Do nothing else now.`
    },
  }
  // Tools are per agent. Root sessions only (a subagent must not restart dsh under its parent),
  // decided from the session header, not agents.roots(): that registry view missed live chats
  // (the tool was absent from their requests), while this plain agent/created pattern is what
  // deep-toolbox uses and it works.
  const isChild = (agent) => { const h = agent?.session?.header; return h?.origin === 'subagent' || (h?.delegationDepth ?? 0) > 0 }
  const attach = (agent) => {
    if (!isChild(agent)) ctx.effect(() => agent.ctx.tools.register(tool), 'dsh-restart-anywhere.tool.dsh_restart')
  }
  ctx.on('agent/created', ({ agent }) => attach(agent))
  try { for (const agent of ctx.agents.list?.() ?? ctx.agents.roots?.() ?? []) attach(agent) } catch { /* none live yet */ }

  // Boot: deliver a wake the previous dsh parked for us — retried until acknowledged.
  ctx.inject(['sessionController', 'sessions'], (ctx) => {
    sessionServiceCtx = ctx
    void deliverInterrupted(ctx)
    let wake
    try { wake = JSON.parse(readFileSync(WAKE_FILE, 'utf8')) } catch { return }
    if (!wake?.sessionId || typeof wake.prompt !== 'string' || wake.prompt === '') {
      rmSync(WAKE_FILE, { force: true })
      return
    }
    if (Date.now() - wake.at > WAKE_TTL) {
      console.warn('dsh-restart-anywhere: dropping an expired wake; the restart it belongs to never happened')
      rmSync(WAKE_FILE, { force: true })
      return
    }
    void deliverWake(ctx, wake)
  })
}
/** Not-yet-woken entries of a fresh interrupted.json; [] when absent, expired or unreadable (logged). */
function readRecord() {
  let raw
  try { raw = readFileSync(INTERRUPTED_FILE, 'utf8') } catch (err) { return err?.code === 'ENOENT' ? null : (console.warn('dsh-restart-anywhere: cannot read interrupted.json:', err), null) }
  try {
    const rec = JSON.parse(raw)
    if (!Array.isArray(rec?.entries)) throw new Error('no entries array')
    if (Date.now() - rec.at > WAKE_TTL) { telemetry('interrupted-expired', { ageMs: Date.now() - rec.at }); return null }
    return rec
  } catch (err) {
    console.warn('dsh-restart-anywhere: dropping a corrupt interrupted.json:', err)
    telemetry('interrupted-corrupt', { error: String(err?.message ?? err) })
    return null
  }
}
/** Remove one delivered entry, re-reading the file so a concurrent snapshot is not clobbered. */
function dropEntry(entry) {
  try {
    const rec = readRecord()
    if (!rec) return
    rec.entries = rec.entries.filter((x) => x?.sessionId !== entry?.sessionId)
    if (rec.entries.length) writeFileSync(INTERRUPTED_FILE, JSON.stringify(rec)); else rmSync(INTERRUPTED_FILE, { force: true })
  } catch (err) { console.warn('dsh-restart-anywhere: cannot update interrupted.json:', err) }
}
const readPending = () => readRecord()?.entries.filter((e) => e?.sessionId) ?? []

/**
 * Boot: tell every agent that was mid-turn when dsh went down what happened, one at a time (shared KV pool).
 * Each entry leaves the file once delivered (or given up on), so a second restart mid-way loses nobody.
 */
export async function deliverInterrupted(ctx, opts = {}) {
  const rec = readRecord()
  if (!rec) { rmSync(INTERRUPTED_FILE, { force: true }); return }
  const total = rec.entries.length
  telemetry('interrupted-found', { by: rec.by, sessions: rec.entries.map((e) => e?.sessionId) })
  let ok = 0
  for (const e of rec.entries) {
    if (e?.sessionId) {
      const text = interruptedText({ by: rec.by, subagents: e.subagents })
      if (await deliverWake(ctx, { sessionId: e.sessionId, text }, { ...opts, done: () => {} })) ok++
    }
    dropEntry(e)
  }
  telemetry('interrupted-done', { woken: ok, total })
}
