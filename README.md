# tmux

VS Code / Cursor extension: bottom **tmux** panel — **top** = server picker (sockets auto-discovered under `$TMUX_TMPDIR/tmux-<uid>/` or `/tmp/tmux-<uid>/`), **left** = sessions list, **right** = **live pane text** via `tmux capture-pane` polling. **Does not use the integrated terminal** (so the UI does not jump to the Terminal tab when you pick a session).

## Requirements

- **Cursor** or **VS Code** ≥ 1.85 (see `engines.vscode` in `package.json`).
- **macOS** or **Linux** with **tmux** installed (`capture-pane` / `list-sessions`).
- **Node.js** + **npm** for building from source.

## Configure

- **`tmux.agents.tmuxPath`** — path to the `tmux` binary (default `tmux`).
- **`tmux.agents.captureIntervalMs`** — refresh interval for pane text while a session is selected (default `400`).

Servers are **auto-discovered** from the tmux socket directory (same layout tmux uses for `-L` names). The **server dropdown lists only servers that have at least one session**, plus the **currently selected** server if it is empty (so it does not vanish until you pick another server).

## Build

```bash
npm install
npm run compile
```

## Lint and tests

```bash
npm run lint
npm run test
```

CI (GitHub Actions) runs **`npm run ci`** on every push and pull request.

## Install (VSIX)

```bash
npm run pack
```

Install `package.vsix` via **Extensions: Install from VSIX…** or `cursor --install-extension ./package.vsix`.

## If you see `no server running on /private/tmp/tmux-…/foobar`

That path is **correct** for the `foobar` socket name. The message means **no tmux server is listening** on that socket (nothing to list / attach to). Start one, e.g.:

```bash
tmux -L foobar new-session -d -s testsession
```

Then **Refresh** in the **tmux** panel and select **foobar**.
