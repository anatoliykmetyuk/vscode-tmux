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

## 4. Manual testing procedure

1. **F5** to open the Extension Development Host (or install the VSIX into Cursor and reload).
2. In a normal terminal (outside the editor is fine), **start a named tmux server** so a socket file exists under `/tmp/tmux-<uid>/` (on macOS, `ls /private/tmp/tmux-$(id -u)/` should show a file named `foobar` after this):

   ```bash
   tmux -L foobar new-session -d -s testsession
   ```

3. In the host window: open the **tmux** view in the **activity bar** (left sidebar).
4. The tree shows **foobar** as a server group with **testsession** underneath.
5. Click **testsession** — an integrated terminal opens running `tmux attach-session -t $0 -L foobar`.
6. You now have a fully interactive tmux session in the integrated terminal. Detach with `Ctrl-b d` or exit the session to close the terminal.

**Sanity check on disk** (optional):

```bash
ls /private/tmp/tmux-$(id -u)/
```

You should see socket entries such as `default` and/or `foobar` matching what appears in the tree.

## 5. Where things live in code

- **Discovery**: [`src/discovery.ts`](src/discovery.ts) — `tmuxSocketDirectory()` uses `$TMUX_TMPDIR` or `/tmp`, then `tmux-<uid>/`, same layout as tmux.
- **Tree view**: [`src/treeDataProvider.ts`](src/treeDataProvider.ts) — `TreeDataProvider` with server groups and session items.
- **Terminal management**: [`src/terminalManager.ts`](src/terminalManager.ts) — tracks open terminals, creates/focuses them on session click.
- **Entry point**: [`src/extension.ts`](src/extension.ts) — registers tree view, commands, poll timer.
