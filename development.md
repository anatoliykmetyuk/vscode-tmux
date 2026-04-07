# Development loop

Local extension development only.

## 1. One-time setup

1. Open this folder in Cursor (or VS Code).
2. Run `npm install`.
3. Packaging uses **`@vscode/vsce`** from devDependencies (`npx vsce` works the same).

Before a commit or a VSIX build, run **`npm run ci`** (compile + lint + test), matching GitHub Actions.

## 2. Inner loop (recommended): Extension Development Host

1. Run `npm run watch` in a terminal (TypeScript rebuild on save), **or** rely on the build task when launching.
2. **Run → Start Debugging** (or **F5**) with the **Run Extension** launch config.
3. A new window opens (Extension Development Host) with this extension loaded.
4. Edit `src/*.ts` → save → TS recompiles → in the host window run **Developer: Reload Window** from the Command Palette to load the latest compiled JS.

## 3. Alternate loop: install VSIX into your real Cursor

1. `npm run compile`
2. `npm run pack` → writes `package.vsix` in the project root.
3. `cursor --install-extension ./package.vsix`
4. **Developer: Reload Window** in Cursor so the new version is active.

Or run `./scripts/reinstall.sh` from the repo root (same steps).

## 4. Manual testing procedure (tmux panel)

1. **F5** to open the Extension Development Host (or install the VSIX into Cursor and reload).
2. In a normal terminal (outside the editor is fine), **start a named tmux server** so a socket file exists under `/tmp/tmux-<uid>/` (on macOS, `ls /private/tmp/tmux-$(id -u)/` should show a file named `foobar` after this):

   ```bash
   tmux -L foobar new-session -d -s testsession
   ```

3. In the host window: bottom panel → **tmux** → **Sessions**.
4. **Top**: **Server** dropdown — pick **foobar** (and **Default** if a `default` socket exists). **Refresh** re-scans sockets and sessions.
5. **Left column**: session list — click a session to **watch** it (highlight).  
6. **Right column**: **Pane** — live text from `tmux capture-pane` (updates on a timer). Nothing opens in the **integrated terminal**, so focus stays on this panel.

**Sanity check on disk** (optional):

```bash
ls /private/tmp/tmux-$(id -u)/
```

You should see socket entries such as `default` and/or `foobar` matching what appears in the dropdown.

**If `list-sessions` errors with `no server running on …/foobar`:** the path is still the right autodiscovery path; it usually means no live server on that socket. Create one with step 2 again (or kill stray sessions and recreate).

## 5. Where things live in code

- **Discovery**: [`src/discovery.ts`](src/discovery.ts) — `tmuxSocketDirectory()` uses `$TMUX_TMPDIR` or `/tmp`, then `tmux-<uid>/`, same layout as tmux.
- **UI**: [`src/sessionsWebview.ts`](src/sessionsWebview.ts) — webview dropdown + refresh.
