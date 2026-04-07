# tmux

VS Code / Cursor extension: sidebar **tmux** panel — servers and sessions auto-discovered from `$TMUX_TMPDIR/tmux-<uid>/` (or `/tmp/tmux-<uid>/`). Click a session to open an **integrated terminal** running `tmux attach-session`.

## Requirements

- **Cursor** or **VS Code** ≥ 1.85 (see `engines.vscode` in `package.json`).
- **macOS** or **Linux** with **tmux** installed.
- **Node.js** + **npm** for building from source.

## Usage

1. Open the **tmux** view in the activity bar (left sidebar).
2. Servers with active sessions appear as expandable groups.
3. Click a session to open an integrated terminal attached to it via `tmux attach-session`.
4. Detach (`Ctrl-b d`) or end the session to close the terminal naturally.

## Configure

- **`tmux.agents.tmuxPath`** — path to the `tmux` binary (default `tmux`).
- **`tmux.agents.pollIntervalMs`** — how often to refresh the server/session tree (default `1000` ms).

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

That path is **correct** for the `foobar` socket name. The message means **no tmux server is listening** on that socket. Start one:

```bash
tmux -L foobar new-session -d -s testsession
```

Then click the **Refresh** button in the tmux sidebar view.
