import * as vscode from "vscode";
import { discoverServers } from "./discovery";
import {
  listSessions,
  type ServerConfig,
  type SessionRow,
} from "./tmux";

export type ServerItem = {
  kind: "server";
  server: ServerConfig;
};

export type SessionItem = {
  kind: "session";
  server: ServerConfig;
  session: SessionRow;
};

export type TmuxItem = ServerItem | SessionItem;

export class TmuxTreeDataProvider
  implements vscode.TreeDataProvider<TmuxItem>
{
  private _onDidChange = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this._onDidChange.event;

  refresh(): void {
    this._onDidChange.fire();
  }

  getTreeItem(element: TmuxItem): vscode.TreeItem {
    if (element.kind === "server") {
      const item = new vscode.TreeItem(
        element.server.label,
        vscode.TreeItemCollapsibleState.Expanded
      );
      item.contextValue = "tmuxServer";
      item.iconPath = new vscode.ThemeIcon("server");
      return item;
    }

    const { session } = element;
    const item = new vscode.TreeItem(
      session.sessionName,
      vscode.TreeItemCollapsibleState.None
    );
    item.contextValue = "tmuxSession";
    item.iconPath = new vscode.ThemeIcon("terminal");
    item.description = session.sessionId;
    return item;
  }

  async getChildren(element?: TmuxItem): Promise<TmuxItem[]> {
    const cfg = vscode.workspace.getConfiguration("tmux.agents");
    const tmuxPath = cfg.get<string>("tmuxPath") || "tmux";

    if (!element) {
      const servers = discoverServers();
      const items: TmuxItem[] = [];
      for (const server of servers) {
        let rows: SessionRow[];
        try {
          rows = await listSessions(tmuxPath, server);
        } catch {
          rows = [];
        }
        if (rows.length > 0) {
          items.push({ kind: "server", server });
        }
      }
      return items;
    }

    if (element.kind === "server") {
      try {
        const rows = await listSessions(tmuxPath, element.server);
        return rows.map((session) => ({
          kind: "session" as const,
          server: element.server,
          session,
        }));
      } catch {
        return [];
      }
    }

    return [];
  }

  dispose(): void {
    this._onDidChange.dispose();
  }
}
