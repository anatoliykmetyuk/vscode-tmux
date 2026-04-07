import * as vscode from "vscode";
import { attachSessionTarget, socketPrefixArgs, type ServerConfig } from "./tmux";

export interface AttachArgs {
  serverId: string;
  serverLabel: string;
  socketName?: string;
  sessionId: string;
  sessionName: string;
}

function terminalKey(serverId: string, sessionId: string): string {
  return `${serverId}:${sessionId}`;
}

export class TerminalManager {
  private terminals = new Map<string, vscode.Terminal>();
  private disposable: vscode.Disposable;

  constructor() {
    this.disposable = vscode.window.onDidCloseTerminal((t) => {
      for (const [key, term] of this.terminals) {
        if (term === t) {
          this.terminals.delete(key);
          break;
        }
      }
    });
  }

  attach(args: AttachArgs): void {
    const cfg = vscode.workspace.getConfiguration("tmux.agents");
    const tmuxPath = cfg.get<string>("tmuxPath") || "tmux";

    const key = terminalKey(args.serverId, args.sessionId);
    const existing = this.terminals.get(key);
    if (existing && existing.exitStatus === undefined) {
      existing.show();
      return;
    }

    const server: ServerConfig = {
      id: args.serverId,
      label: args.serverLabel,
      socketName: args.socketName,
    };

    const terminal = vscode.window.createTerminal({
      name: `tmux: ${args.sessionName} (${args.serverLabel})`,
      shellPath: tmuxPath,
      shellArgs: [
        ...socketPrefixArgs(server),
        "attach-session",
        "-t",
        attachSessionTarget(args.sessionId),
      ],
    });

    this.terminals.set(key, terminal);
    terminal.show();
  }

  dispose(): void {
    this.disposable.dispose();
    for (const t of this.terminals.values()) {
      t.dispose();
    }
    this.terminals.clear();
  }
}
