import * as vscode from "vscode";
import { TmuxTreeDataProvider } from "./treeDataProvider";
import { TerminalManager } from "./terminalManager";

export function activate(context: vscode.ExtensionContext): void {
  const treeProvider = new TmuxTreeDataProvider();
  const terminalManager = new TerminalManager();

  context.subscriptions.push(
    vscode.commands.registerCommand("tmux.refresh", () => {
      treeProvider.refresh();
    })
  );

  const treeView = vscode.window.createTreeView("tmuxSessions.tree", {
    treeDataProvider: treeProvider,
    showCollapseAll: true,
  });
  context.subscriptions.push(treeView);

  context.subscriptions.push(
    treeView.onDidChangeSelection((e) => {
      const item = e.selection[0];
      if (item?.kind === "session") {
        terminalManager.attach({
          serverId: item.server.id,
          serverLabel: item.server.label,
          socketName: item.server.socketName,
          sessionId: item.session.sessionId,
          sessionName: item.session.sessionName,
        });
      }
    })
  );

  const cfg = vscode.workspace.getConfiguration("tmux.agents");
  let pollMs = Math.max(200, cfg.get<number>("pollIntervalMs") ?? 1000);
  let pollTimer = setInterval(() => treeProvider.refresh(), pollMs);

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("tmux.agents")) {
        const c = vscode.workspace.getConfiguration("tmux.agents");
        pollMs = Math.max(200, c.get<number>("pollIntervalMs") ?? 1000);
        clearInterval(pollTimer);
        pollTimer = setInterval(() => treeProvider.refresh(), pollMs);
      }
    })
  );

  context.subscriptions.push(
    new vscode.Disposable(() => {
      clearInterval(pollTimer);
      treeProvider.dispose();
      terminalManager.dispose();
    })
  );
}

export function deactivate(): void {}
