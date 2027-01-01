<p align="center">
  <img src="https://raw.githubusercontent.com/JoblessJoe/dsh-restart-anywhere/main/.github/assets/banner.svg?v=2" alt="dsh-restart-anywhere: one restart button for the DeepSeek Harness web GUI that works with your setup" width="100%">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-restart-anywhere"><img src="https://img.shields.io/npm/v/dsh-restart-anywhere?color=34d399&label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/dsh-restart-anywhere"><img src="https://img.shields.io/npm/dm/dsh-restart-anywhere?color=34d399" alt="npm downloads"></a>
  <img src="https://img.shields.io/badge/dependencies-0-34d399" alt="zero runtime dependencies">
  <a href="https://joblessjoe.com/dsh-restart-anywhere"><img src="https://img.shields.io/badge/website-joblessjoe.com-34d399" alt="project page on joblessjoe.com"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/JoblessJoe/dsh-restart-anywhere?color=34d399" alt="MIT license"></a>
</p>

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (dsh) web GUI plugin that adds one small **Restart dsh** button above Settings. It is for the moments you need a restart: you installed a plugin, changed a config, or fixed a bug in your own plugin.

**Agents can do it too.** A `dsh_restart` tool lets an agent restart dsh after installing or editing a plugin. With a `continue_prompt`, it is woken in the same session once dsh is back and carries on.

**It works with *your* setup.** systemd, Docker, Kubernetes, pm2, a tmux pane, a plain terminal or Windows: click, and dsh is back in a few seconds. The page reloads by itself.

```bash
npx @deepseek-ai/dsh plugin --profile web add dsh-restart-anywhere
```

<p align="center">
  <img src="https://raw.githubusercontent.com/JoblessJoe/dsh-restart-anywhere/main/.github/assets/overview.png" alt="The Restart dsh button above Settings in the dsh sidebar" width="100%">
</p>

## Works with your setup

Most restart buttons kill dsh and hope something starts it again. That only works for the setup their author had. A detached "relaunch me" helper gets killed along with a systemd service. A clean exit doesn't trigger `Restart=on-failure`. A container without a restart policy just stops. And under pm2 or runit, the helper and the supervisor both start dsh and fight over the port.

dsh-restart-anywhere doesn't hand dsh's life to anyone else. It restarts dsh **in place**:

| Your setup | What happens | Leaves behind |
| --- | --- | --- |
| **systemd** (user or system unit, any `Restart=` policy) | Asks systemd to restart the unit, so you get a fresh process, exactly like `systemctl restart`. If that's not permitted (a system unit, no root), it falls back to in-place. | nothing |
| **Docker / Podman / Kubernetes** (with or without a restart policy) | In place: same PID, so the container never notices. | nothing |
| **pm2, supervisord, launchd, runit, s6, nssm, forever, …** | In place: the supervisor keeps seeing the process it started, still running. | nothing |
| **Terminal, tmux, screen, nohup** | In place: same PID, and the new dsh keeps printing to the same terminal. Ctrl-C still stops it. | nothing |
| **Windows / Node < 22.15** | Wrapper: the old process stays as a thin parent of the new dsh. It forwards Ctrl-C and exits with dsh's exit code. | the parent process |
| **dsh desktop app** | Button hidden: the app manages its own lifecycle. | n/a |

No supervisor detection, no config, no root, no helper scripts.

## How it works

1. **Graceful shutdown.** The plugin calls dsh's own exit hook (`ctx.appExit`). Every plugin tears down exactly as on a normal quit, and sessions are flushed.
2. **The process becomes the new dsh.**
   - **Linux / macOS, Node ≥ 22.15:** [`process.execve()`](https://nodejs.org/api/process.html#processexecvefile-args-env) swaps the process image for a fresh dsh with the same command line, environment and stdio. The PID doesn't change, and nothing is left behind.
   - **Windows / older Node:** the process stays alive as a small wrapper and starts the fresh dsh as its child. Later restarts reuse the same wrapper, so there's never more than one.
   - **systemd:** systemd restarts the unit itself, via a one-second transient timer, so the HTTP reply reaches your browser first.
3. **The page reloads.** The browser polls until a server with a new boot ID answers, then reloads. That works however fast or slow the restart is.

Details that make it hold up:

- **`--port 0`:** a random port is pinned on restart, so the page finds dsh again.
- **No browser-tab spam:** `--no-open` is added on relaunch.
- **Double clicks:** a second request while a restart is running gets `409`.

## Install

Into your dsh **web profile** (`web` below is the profile name; use whichever profile backs your web GUI). From a source checkout, use `pnpm dsh` instead of `npx @deepseek-ai/dsh`:

```bash
npx @deepseek-ai/dsh plugin --profile web add dsh-restart-anywhere
```

This installs the package into the profile and adds it to `dsh.profile.bundles`. Reload the browser tab, and **Restart dsh** shows up above **Settings**. If it doesn't, restart dsh one last time the old way. From then on, the button does it.

Requires dsh 0.2.0 or newer and Node 20+. There's no build step and no runtime npm dependencies.

## Using it

Click **Restart dsh** and confirm. The icon spins while dsh restarts, and the page reloads when the new dsh is up, usually within about 5 seconds.

> Running agent sessions are interrupted by a restart, but they are resumed automatically afterwards (see below). The confirmation dialog says so.

## Interrupted sessions resume by themselves

Works for the button and for `dsh_restart`. Right before dsh goes down, the plugin records every session that is mid-turn. Once dsh is back, each one is woken in its own session with a harness notice ("dsh was restarted while you were working, continue"), one at a time so they don't all load the model at once.

- **Parallel sessions:** every running session is resumed, not only the one that triggered the restart.
- **Subagents:** they can't survive a restart. Their top-level session is woken and told which subagents were killed, so it can re-spawn them if still needed.
- **Survives a second restart:** sessions not woken yet stay queued, and each one is removed only after it was delivered.
- **Expires after 5 minutes:** a record older than that is dropped, so a stale restart can't wake sessions later.
- **Logged:** `~/.dsh/restart-anywhere/telemetry.log` (one JSON line per event) shows who was running at restart (`restart`, with a `live` list), and at boot `interrupted-found`, `wake-delivered` / `wake-failed` per session, and `interrupted-done`. Failures also go to dsh's console as `dsh-restart-anywhere: …`.

## For agents: the `dsh_restart` tool

Agents get the same restart as a tool, e.g. after installing or editing a plugin they want to test.

- **`dsh_restart({ continue_prompt? })`:** restarts dsh exactly like the button. Use it only when the change you just made needs a restart to take effect (a plugin installed or edited in the profile, a config change, harness work that loads at boot) — and call it as the last tool call of your turn.
- **The turn ends cleanly.** The tool result closes the turn, then the restart waits until that result is on disk before dsh swaps — no half-written turn, no "interrupted" state in the log. dsh is back in a few seconds; your browser tab reconnects by itself.
- **`continue_prompt`:** what to do first once dsh is back. dsh then wakes you **in the same session** with that text as your next instruction — delivered as a harness notice ("[DSH RESTART] … not a message from the user"), never as something that looks like the user wrote it. Your full conversation is restored, so keep it to one or two sentences. Leave it out and the session just stays stopped.
- **The wake is delivered reliably:** it is parked before the restart is committed, and the next dsh retries until the session has acknowledged it (inbox check + durable flush), so one failed resume or a crash right after boot can't lose it.
- **Root sessions only:** subagents don't get the tool.
- A wake older than 5 minutes is dropped, so a restart that never happened can't wake a session later.

## Security

- **Login required:** the restart route is registered through dsh's own `/api` connection layer (`ctx.connection.fetch`). It only answers browsers that are logged in to your dsh, and dsh's Host/Origin fence applies.
- **Exposed instances are safe:** on an instance reachable from the internet, an unauthenticated request gets `401` and can't restart anything.
- **No shell commands:** nothing is run through a shell. The only external program is `systemd-run`, and only when dsh is a systemd service.

## Tested

Verified live with dsh 0.2.0 on Linux:

- **systemd:** user unit, with `Restart=no` and `Restart=on-failure`.
- **systemd fallback:** in place, when `systemd-run` is unavailable.
- **Plain terminal:** in place via `execve`, three restarts in a row, then Ctrl-C and SIGTERM.
- **Wrapper path:** Node without `execve`, three restarts in a row, then Ctrl-C.
- **Supervisor that only restarts on failure:** dsh stays up and the supervisor never notices.
- **`--port 0`**, and two clicks at once.
- **Parallel sessions:** two sessions mid-turn, restart with the button. Both were recorded and woken after boot and carried on with their task.
- **`dsh_restart` tool:** an agent calls it with a `continue_prompt`, under systemd and in place via `execve`. Both times it was woken in the same session within seconds and finished the task. The session still reloads cleanly afterwards.

macOS uses the same `execve` path as Linux, and Windows the same wrapper path as old Node. Neither has been run on real hardware yet, so reports are very welcome.

`npm test` runs the setup detection and command-line checks, plus the agent tool and wake-up logic against a fake dsh.

## License

MIT

> **中文简介** · DeepSeek Harness (dsh) Web 界面插件：侧边栏「设置」上方的一个小小的「重启 dsh」按钮，适用于**你的**部署方式 —— systemd、Docker / Podman、Kubernetes、pm2、supervisord、launchd、终端 / tmux / nohup、Windows。原地重启（进程 PID 不变），无需检测或配置守护进程，重启完成后页面自动刷新。Agent 也能用：`dsh_restart` 工具重启 dsh，并可在 dsh 恢复后用 `continue_prompt` 唤醒同一会话继续工作。零运行时依赖，无需配置。<br>安装：`npx @deepseek-ai/dsh plugin --profile web add dsh-restart-anywhere`
