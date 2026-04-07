import * as vscode from "vscode";
import { SessionsWebviewProvider } from "./sessionsWebview";

export function activate(context: vscode.ExtensionContext): void {
  const provider = new SessionsWebviewProvider(context);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("tmuxAgents.sessions", provider)
  );
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("tmux.agents")) {
        void provider.reloadFromSettings();
      }
    })
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("tmuxAgents.refresh", () =>
      provider.refreshSessions()
    )
  );
  context.subscriptions.push(
    new vscode.Disposable(() => provider.dispose())
  );
}

export function deactivate(): void {}
