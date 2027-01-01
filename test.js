import assert from 'node:assert'
import { detect, randomPort, relaunchArgs, systemdUnit } from './lib/index.js'

// systemd unit from cgroup v2 and v1
const USER_UNIT = '0::/user.slice/user-1000.slice/user@1000.service/app.slice/dsh-web.service\n'
assert.deepStrictEqual(systemdUnit(USER_UNIT), { unit: 'dsh-web.service', user: true })
assert.deepStrictEqual(systemdUnit('0::/system.slice/dsh.service\n'), { unit: 'dsh.service', user: false })
assert.deepStrictEqual(systemdUnit('12:pids:/system.slice/dsh.service\n1:name=systemd:/system.slice/dsh.service\n'), { unit: 'dsh.service', user: false })
// terminals, docker, desktop sessions: no service of our own
assert.strictEqual(systemdUnit('0::/user.slice/user-1000.slice/user@1000.service/app.slice/vte-spawn-1.scope\n'), null)
assert.strictEqual(systemdUnit('0::/user.slice/user-1000.slice/user@1000.service/init.scope\n'), null)
assert.strictEqual(systemdUnit('0::/\n'), null)
assert.strictEqual(systemdUnit(''), null)

const d = (o) => detect({ platform: 'linux', env: {}, ppid: 4242, cgroup: '', versions: {}, execve: true, argv: ['node', 'dsh', 'web'], ...o })
assert.deepStrictEqual(d({ env: { INVOCATION_ID: 'x' }, cgroup: USER_UNIT }), { mode: 'systemd', via: 'systemd', unit: 'dsh-web.service', user: true })
assert.strictEqual(d({ cgroup: USER_UNIT }).mode, 'in-place')
assert.strictEqual(d({ env: { INVOCATION_ID: 'x' }, cgroup: USER_UNIT, argv: ['node', 'dsh', 'web', '--port', '0'] }).mode, 'in-place') // random port: stay in place // service cgroup but no INVOCATION_ID: not ours
assert.deepStrictEqual(d({}), { mode: 'in-place', via: 'execve' }) // terminal, docker, pm2, k8s, ...
assert.strictEqual(d({ execve: false }).via, 'wrapper') // Node < 22.15
assert.strictEqual(d({ platform: 'darwin' }).mode, 'in-place')
assert.deepStrictEqual(d({ platform: 'win32' }), { mode: 'in-place', via: 'wrapper' })
assert.strictEqual(d({ versions: { electron: '33.0.0' } }).mode, null)
// child of an in-place wrapper; the env var leaking to a grandchild doesn't count
assert.strictEqual(d({ env: { DSH_RESTART_ANYWHERE_PARENT: '4242' } }).mode, 'child')
assert.strictEqual(d({ env: { DSH_RESTART_ANYWHERE_PARENT: '999' } }).mode, 'in-place')
assert.strictEqual(d({ env: { DSH_RESTART_ANYWHERE_PARENT: '4242', INVOCATION_ID: 'x' }, cgroup: USER_UNIT }).mode, 'child')

// relaunch command line
assert.deepStrictEqual(relaunchArgs(3080, ['--import', 'tsx/esm'], ['/n/node', '/h/bin.ts', 'web'], '/n/node'), ['--import', 'tsx/esm', '/h/bin.ts', 'web', '--no-open'])
assert.deepStrictEqual(relaunchArgs(3080, [], ['/n/node', '/h/dsh', 'web', '--no-open'], '/n/node'), ['/h/dsh', 'web', '--no-open'])
assert.deepStrictEqual(relaunchArgs(3080, [], ['/b/dsh', '/b/dsh', 'web'], '/b/dsh'), ['web', '--no-open']) // single-executable build
assert.deepStrictEqual(relaunchArgs(41234, [], ['/n/node', '/h/dsh', 'web', '--port', '0'], '/n/node'), ['/h/dsh', 'web', '--port', '41234', '--no-open'])
assert.deepStrictEqual(relaunchArgs(41234, [], ['/n/node', '/h/dsh', 'web', '--port=0'], '/n/node'), ['/h/dsh', 'web', '--port=41234', '--no-open'])
assert.deepStrictEqual(relaunchArgs(41234, [], ['/n/node', '/h/dsh', 'web', 'fix bug 0'], '/n/node'), ['/h/dsh', 'web', 'fix bug 0', '--no-open']) // only a --port value
assert.ok(randomPort(['n', 'd', '--port', '0']) && randomPort(['n', 'd', '--port=0']) && !randomPort(['n', 'd', '--port', '3080']))
console.log('ok: detect + relaunch')

// ---- dsh_restart tool + boot wake, against a fake ctx ----
const { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync, rmSync } = await import('node:fs')
const { join } = await import('node:path')
const { tmpdir } = await import('node:os')
delete process.env.INVOCATION_ID // never let a test pick the systemd path and restart a real unit
process.env.DSH_HOME = mkdtempSync(join(tmpdir(), 'dsh-ra-'))
const WAKE = join(process.env.DSH_HOME, 'restart-anywhere', 'wake.json')
const { apply, deliverWake, wakeText } = await import('./lib/index.js?wake') // fresh import picks up DSH_HOME
const execs = []
process.execve = (...a) => { execs.push(a) } // an accepted restart must not turn this test into a new dsh

/** Mount the plugin on a fake ctx; `appExit` undefined makes every restart fail (500). */
function mount({ appExit, roots = [], resolveAgent } = {}) {
  const tools = new Map(), listeners = {}, followups = [], flushed = []
  const services = { appExit, webServer: undefined }
  const agentOf = (id) => ({
    session: { id, header: id === 'sub' ? { origin: 'subagent' } : {} },
    inbox: { nextTurn: [], nextStep: [] },
    ctx: { effect: f => f(), tools: { register: t => tools.set(id, t) } },
  })
  const agents = { roots: () => roots, list: () => [] }
  const ctx = {
    get: k => services[k], effect: f => f(), on: (e, f) => { listeners[e] = f },
    connection: { fetch: { register: r => { ctx.route = r } } },
    agents,
    sessions: { flush: async s => { flushed.push(s.id); return true } },
    sessionController: { resolveAgent: resolveAgent ?? (async id => ({ agent: { ...agentOf(id), followup: m => followups.push(m) } })) },
    inject: (_deps, f) => f(ctx),
  }
  apply(ctx)
  return { ctx, tools, listeners, followups, flushed, agentOf }
}
const tick = () => new Promise(r => setTimeout(r, 20))

{ // tool goes to root agents only, including ones created later
  const m = mount({ roots: [] })
  const a = { ...m.agentOf('root') }, sub = m.agentOf('sub')
  m.ctx.agents.roots = () => [a]
  m.listeners['agent/created']({ agent: a })
  m.listeners['agent/created']({ agent: sub })
  assert.deepStrictEqual([...m.tools.keys()], ['root'])
  assert.strictEqual(m.tools.get('root').name, 'dsh_restart')
}
{ // a refused restart throws and leaves no wake file behind
  const m = mount({ roots: [] })
  const a = m.agentOf('s1'); m.ctx.agents.roots = () => [a]; m.listeners['agent/created']({ agent: a })
  await assert.rejects(m.tools.get('s1').execute({ continue_prompt: 'go on' }, { agent: a }), /dsh restart refused/)
  assert.ok(!existsSync(WAKE))
}
{ // an accepted restart parks the wake; GET still answers; render passes text through
  let exited = null
  const m = mount({ roots: [], appExit: (code) => { exited = code } })
  const a = m.agentOf('s2'); m.ctx.agents.roots = () => [a]; m.listeners['agent/created']({ agent: a })
  const tool = m.tools.get('s2')
  const text = await tool.execute({ continue_prompt: '  test plugin X  ' }, { agent: a })
  assert.match(text, /woken/)
  assert.match(text, /not a user message/)
  assert.deepStrictEqual(tool.output.render({}, 'hi'), [{ type: 'text', text: 'hi' }])
  const wake = JSON.parse(readFileSync(WAKE, 'utf8'))
  assert.strictEqual(wake.sessionId, 's2'); assert.strictEqual(wake.prompt, 'test plugin X')
  assert.ok(wake.messageId, 'the wake carries a message id for inbox-idempotent delivery')
  // a second call while restarting is refused, and must not delete the first call's wake
  await assert.rejects(tool.execute({}, { agent: a }), /already in progress/)
  assert.ok(existsSync(WAKE), 'a refused call leaves the parked wake alone')
  const res = await m.ctx.route.fetch(new Request('http://x/api/dsh-restart'))
  assert.strictEqual(res.status, 200)
  // teardown runs, then the process would exec the same dsh command line
  await new Promise(r => setTimeout(r, 2500)); assert.strictEqual(exited, 0)
  assert.strictEqual(execs.length, 1); assert.strictEqual(execs[0][0], process.execPath); assert.ok(execs[0][1].includes('--no-open'))
}
{ // no continue_prompt: no wake file, and the result says the session stays stopped
  rmSync(WAKE, { force: true })
  const m = mount({ roots: [], appExit: () => {} })
  const a = m.agentOf('s3'); m.ctx.agents.roots = () => [a]; m.listeners['agent/created']({ agent: a })
  assert.match(await m.tools.get('s3').execute({}, { agent: a }), /nothing will wake/)
  assert.ok(!existsSync(WAKE))
}
{ // the tool ends its turn cleanly when dsh supports concludeTurn, and waits for
  // idle + flush before the swap, so the result and turn end are on disk first
  let concluded = 0, exited = null, idleResolved = false
  const m = mount({ roots: [], appExit: (code) => { exited = code } })
  const agent = m.agentOf('s4')
  agent.whenIdle = () => new Promise((r) => { setTimeout(() => { idleResolved = true; r() }, 50) })
  m.ctx.agents.roots = () => [agent]; m.listeners['agent/created']({ agent })
  const tool = m.tools.get('s4')
  await tool.execute({ continue_prompt: 'continue' }, { agent, concludeTurn: () => { concluded++ } })
  assert.strictEqual(concluded, 1, 'concludeTurn ends the turn at this tool result')
  await new Promise(r => setTimeout(r, 2800))
  assert.ok(idleResolved, 'the swap waited for the agent to go idle')
  assert.ok(m.flushed.includes('s4'), 'the session was flushed before the swap')
  assert.strictEqual(exited, 0)
}
{ // a call without a session identity cannot promise a wake: refuse instead of restarting blind
  rmSync(WAKE, { force: true })
  const m = mount({ roots: [], appExit: () => {} })
  const a = m.agentOf('s5'); m.ctx.agents.roots = () => [a]; m.listeners['agent/created']({ agent: a })
  await assert.rejects(m.tools.get('s5').execute({ continue_prompt: 'x' }, {}), /no session identity/)
  assert.ok(!existsSync(WAKE))
}
const park = (w) => { mkdirSync(join(process.env.DSH_HOME, 'restart-anywhere'), { recursive: true }); writeFileSync(WAKE, typeof w === 'string' ? w : JSON.stringify(w)) }
{ // boot: a fresh wake is delivered once, as a follow-up into its session, and the file is gone
  park({ sessionId: 'sX', messageId: 'msg-1', prompt: 'carry on', at: Date.now() })
  const m = mount(); await tick()
  assert.strictEqual(m.followups.length, 1)
  assert.match(m.followups[0].content[0].text, /carry on/)
  assert.strictEqual(m.followups[0].role, 'user')
  assert.ok(Object.isFrozen(m.followups[0]))
  assert.deepStrictEqual(m.flushed, ['sX'])
  assert.ok(!existsSync(WAKE))
  const again = mount(); await tick(); assert.strictEqual(again.followups.length, 0)
}
for (const bad of [
  { sessionId: 'sX', prompt: 'old', at: Date.now() - 6 * 60_000 }, // stale
  { prompt: 'no session', at: Date.now() },
  '{not json',
]) { // boot: stale or broken wakes are dropped (and removed when readable)
  park(bad); const m = mount(); await tick()
  assert.strictEqual(m.followups.length, 0)
}
{ // the wake notice is unmistakably a harness event, never a user message
  const text = wakeText('do the thing')
  assert.match(text, /^\[DSH RESTART\]/)
  assert.match(text, /harness notice, not a message from the user/)
  assert.match(text, /do the thing$/)
}
{ // delivery is idempotent: a wake already in the inbox is not delivered twice
  const agent = { session: { id: 'sY' }, inbox: { nextTurn: [{ id: 'msg-dup' }], nextStep: [] }, followup: () => assert.fail('must not follow up again') }
  const m = mount({ resolveAgent: async () => ({ agent }) })
  park({ sessionId: 'sY', messageId: 'msg-dup', prompt: 'x', at: Date.now() })
  const ok = await deliverWake(m.ctx, { sessionId: 'sY', messageId: 'msg-dup', prompt: 'x' }, { attempts: 1 })
  assert.strictEqual(ok, true)
  assert.deepStrictEqual(m.flushed, ['sY'], 'still flushed so the boot is durable')
  assert.ok(!existsSync(WAKE))
}
{ // delivery retries a failing resolve, then delivers
  let calls = 0
  const agent = { session: { id: 'sZ' }, inbox: { nextTurn: [], nextStep: [] }, followup: () => {} }
  const m = mount({ resolveAgent: async () => { if (++calls < 3) throw new Error('session store still warming up'); return { agent } } })
  park({ sessionId: 'sZ', messageId: 'msg-z', prompt: 'retry me', at: Date.now() })
  const warn = console.warn; let warned = ''; console.warn = (...a) => { warned += a.join(' ') + '\n' }
  const ok = await deliverWake(m.ctx, { sessionId: 'sZ', messageId: 'msg-z', prompt: 'retry me' }, { attempts: 5, backoffMs: 10 })
  console.warn = warn
  assert.strictEqual(ok, true)
  assert.strictEqual(calls, 3)
  assert.match(warned, /wake attempt 1 failed/)
  assert.ok(!existsSync(WAKE))
}
{ // delivery that never succeeds gives up and removes the wake instead of wedging future boots
  const m = mount({ resolveAgent: async () => ({ error: new Error('no such session') }) })
  park({ sessionId: 'gone', messageId: 'msg-g', prompt: 'x', at: Date.now() })
  const warn = console.warn; let warned = ''; console.warn = (...a) => { warned += a.join(' ') + '\n' }
  const ok = await deliverWake(m.ctx, { sessionId: 'gone', messageId: 'msg-g', prompt: 'x' }, { attempts: 2, backoffMs: 10 })
  console.warn = warn
  assert.strictEqual(ok, false)
  assert.match(warned, /giving up/)
  assert.ok(!existsSync(WAKE))
}
{ // boot: a session that can't be resumed is retried at boot and logged when hopeless
  park({ sessionId: 'gone2', messageId: 'msg-g2', prompt: 'x', at: Date.now() })
  const warn = console.warn; let warned = ''; console.warn = (...a) => { warned = a.join(' ') }
  mount({ resolveAgent: async () => ({ error: new Error('no such session') }) }); await tick()
  console.warn = warn
  assert.match(warned, /wake attempt|giving up/)
}
{ // a restart records agents that were mid-turn (subagents fold into their root); the next boot tells them
  const INT = join(process.env.DSH_HOME, 'restart-anywhere', 'interrupted.json')
  const mk = (id, status, parentSession) => ({ id, status, session: { id, header: parentSession ? { origin: 'subagent', parentSession } : {} } })
  const live = [mk('session-R', 'running'), mk('session-C', 'running', 'session-R'), mk('session-I', 'idle')]
  const m = mount({ appExit: () => {} })
  m.ctx.agents.list = () => live
  const res = await m.ctx.route.fetch(new Request('http://x/api/dsh-restart', { method: 'POST' }))
  assert.strictEqual(res.status, 202)
  const rec = JSON.parse(readFileSync(INT, 'utf8'))
  assert.deepStrictEqual(rec.entries, [{ sessionId: 'session-R', subagents: ['C'] }]) // idle agent skipped, child folded in
  const m2 = mount({})
  await tick(); await tick() // boot delivers it on mount
  assert.strictEqual(m2.followups.length, 1)
  assert.match(m2.followups[0].content[0].text, /interrupted/)
  assert.match(m2.followups[0].content[0].text, /subagents.*C/)
  assert.ok(!existsSync(INT), 'one shot')
  assert.match(readFileSync(join(process.env.DSH_HOME, 'restart-anywhere', 'telemetry.log'), 'utf8'), /"event":"restart"/)
  await new Promise(r => setTimeout(r, 2500)) // let the teardown timer of this restart finish
}
{ // corrupt file: dropped and logged, nothing woken, no crash
  const INT = join(process.env.DSH_HOME, 'restart-anywhere', 'interrupted.json')
  writeFileSync(INT, '{not json')
  const m = mount({})
  await tick(); await tick()
  assert.strictEqual(m.followups.length, 0)
  assert.ok(!existsSync(INT))
  assert.match(readFileSync(join(process.env.DSH_HOME, 'restart-anywhere', 'telemetry.log'), 'utf8'), /interrupted-corrupt/)
}
{ // second restart mid-delivery keeps the not-yet-woken session; one failing session does not block the next
  const INT = join(process.env.DSH_HOME, 'restart-anywhere', 'interrupted.json')
  writeFileSync(INT, JSON.stringify({ at: Date.now(), by: 'x', entries: [{ sessionId: 'session-A', subagents: [] }, { sessionId: 'session-B', subagents: [] }] }))
  const m = mount({ resolveAgent: async id => id === 'session-A' ? { error: 'gone' } : { agent: { session: { id }, inbox: { nextTurn: [], nextStep: [] }, followup: () => {} } } })
  await new Promise(r => setTimeout(r, 6500)) // mount delivers on boot; session-A burns its 5 retries first
  assert.ok(!existsSync(INT), 'every entry handled, file removed')
  assert.match(readFileSync(join(process.env.DSH_HOME, 'restart-anywhere', 'telemetry.log'), 'utf8'), /"event":"interrupted-done","woken":1,"total":2/)
}
console.log('ok: tool + wake')