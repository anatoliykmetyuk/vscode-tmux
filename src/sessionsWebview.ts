import * as vscode from "vscode";
import { discoverServers } from "./discovery";
import {
  capturePane,
  listSessions,
  ServerConfig,
  type SessionRow,
} from "./tmux";

export const ACTIVE_SERVER_KEY = "tmuxAgents.activeServerId";

function serversDiscovered(): ServerConfig[] {
  return discoverServers();
}

function getNonce(): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < 32; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function getHtml(webview: vscode.Webview, nonce: string): string {
  const csp = [
    `default-src 'none'`,
    `style-src ${webview.cspSource} 'unsafe-inline'`,
    `script-src 'nonce-${nonce}'`,
  ].join("; ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />
  <style>
    * { box-sizing: border-box; }
    body { font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); color: var(--vscode-foreground); padding: 8px; margin: 0; height: 100vh; display: flex; flex-direction: column; min-height: 220px; }
    h3 { margin: 0 0 6px 0; font-size: 0.95em; font-weight: 600; opacity: 0.95; }
    #top { flex: 0 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid var(--vscode-panel-border); }
    #top label { margin: 0; font-weight: 500; }
    #server { flex: 1 1 160px; min-width: 120px; padding: 4px 8px; background: var(--vscode-dropdown-background); color: var(--vscode-dropdown-foreground); border: 1px solid var(--vscode-dropdown-border); }
    #refresh { padding: 4px 12px; cursor: pointer; }
    #split { flex: 1 1 auto; display: flex; gap: 10px; min-height: 0; }
    #col-left, #col-right { flex: 1 1 50%; min-width: 0; display: flex; flex-direction: column; border: 1px solid var(--vscode-panel-border); border-radius: 4px; padding: 8px; overflow: hidden; }
    #col-left { min-height: 120px; }
    #sessions { list-style: none; padding: 0; margin: 0; overflow-y: auto; flex: 1 1 auto; }
    #sessions li { padding: 8px 10px; cursor: pointer; border-radius: 3px; border: 1px solid transparent; }
    #sessions li:hover { background: var(--vscode-list-hoverBackground); }
    #sessions li.selected { background: var(--vscode-list-activeSelectionBackground); color: var(--vscode-list-activeSelectionForeground); border-color: var(--vscode-focusBorder); }
    #session-meta { font-size: 0.9em; margin-bottom: 6px; opacity: 0.95; }
    #pane-output { flex: 1 1 auto; min-height: 0; margin: 0; padding: 8px; overflow: auto; white-space: pre-wrap; word-break: break-word; font-family: var(--vscode-editor-font-family), monospace; font-size: 12px; line-height: 1.35; background: var(--vscode-editor-background); color: var(--vscode-editor-foreground); border: 1px solid var(--vscode-panel-border); border-radius: 3px; }
    #err { color: var(--vscode-errorForeground); margin-top: 8px; white-space: pre-wrap; flex: 0 0 auto; }
  </style>
</head>
<body>
  <div id="top">
    <label for="server">Server</label>
    <select id="server" aria-label="Tmux server">
      <option value="">Pick a server…</option>
    </select>
    <button type="button" id="refresh">Refresh</button>
  </div>
  <div id="split">
    <div id="col-left">
      <h3>Sessions</h3>
      <ul id="sessions"></ul>
    </div>
    <div id="col-right">
      <h3>Pane</h3>
      <div id="session-meta">Pick a server, then a session. Output stays in this panel (no Terminal tab).</div>
      <pre id="pane-output"></pre>
    </div>
  </div>
  <div id="err"></div>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const serverEl = document.getElementById('server');
    const sessionsEl = document.getElementById('sessions');
    const metaEl = document.getElementById('session-meta');
    const paneEl = document.getElementById('pane-output');
    const errEl = document.getElementById('err');

    function clearErr() { errEl.textContent = ''; }

    function attachTarget(sessionId) {
      var s = String(sessionId).trim();
      if (s.charAt(0) === '$') return s;
      return '$' + s;
    }

    function escapeHtml(t) {
      return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    function setMeta(serverLabel, row) {
      if (!row) {
        metaEl.textContent = 'Pick a server, then a session. Output stays in this panel (no Terminal tab).';
        paneEl.textContent = '';
        return;
      }
      metaEl.innerHTML = '<strong>' + escapeHtml(row.sessionName) + '</strong> · server <code>' + escapeHtml(serverLabel) + '</code> · target <code>' + escapeHtml(attachTarget(row.sessionId)) + '</code>';
    }

    function selectedServerLabel() {
      var o = serverEl.options[serverEl.selectedIndex];
      return o ? o.textContent : '';
    }

    window.addEventListener('message', (event) => {
      const msg = event.data;
      if (msg.type === 'init') {
        clearErr();
        while (serverEl.options.length > 1) serverEl.remove(1);
        for (const s of msg.servers) {
          const opt = document.createElement('option');
          opt.value = s.id;
          opt.textContent = s.label;
          serverEl.appendChild(opt);
        }
        serverEl.value = msg.selectedServerId || '';
        renderSessions(msg.sessions || []);
        setMeta(selectedServerLabel(), null);
      }
      if (msg.type === 'sessions') {
        clearErr();
        document.querySelectorAll('#sessions li').forEach(function(el) { el.classList.remove('selected'); });
        setMeta(selectedServerLabel(), null);
        renderSessions(msg.sessions || []);
      }
      if (msg.type === 'pane') {
        paneEl.textContent = msg.text != null ? msg.text : '';
      }
      if (msg.type === 'paneError') {
        paneEl.textContent = 'Error: ' + (msg.message || '');
      }
      if (msg.type === 'error') {
        errEl.textContent = msg.message || String(msg);
      }
    });

    function renderSessions(rows) {
      sessionsEl.innerHTML = '';
      for (const row of rows) {
        const li = document.createElement('li');
        li.textContent = row.sessionName + ' (' + attachTarget(row.sessionId) + ')';
        li.addEventListener('click', () => {
          document.querySelectorAll('#sessions li').forEach(function(el) { el.classList.remove('selected'); });
          li.classList.add('selected');
          setMeta(selectedServerLabel(), row);
          vscode.postMessage({
            type: 'watchSession',
            serverId: serverEl.value,
            sessionId: row.sessionId,
            sessionName: row.sessionName,
          });
        });
        sessionsEl.appendChild(li);
      }
    }

    serverEl.addEventListener('change', () => {
      clearErr();
      document.querySelectorAll('#sessions li').forEach(function(el) { el.classList.remove('selected'); });
      setMeta(selectedServerLabel(), null);
      vscode.postMessage({ type: 'serverChange', serverId: serverEl.value });
    });
    document.getElementById('refresh').addEventListener('click', () => {
      clearErr();
      vscode.postMessage({ type: 'refresh' });
    });
    vscode.postMessage({ type: 'ready' });
  </script>
</body>
</html>`;
}

export class SessionsWebviewProvider implements vscode.WebviewViewProvider {
  private view: vscode.WebviewView | undefined;
  private paneTimer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly context: vscode.ExtensionContext) {}

  dispose(): void {
    this.clearPanePoll();
  }

  private clearPanePoll(): void {
    if (this.paneTimer !== undefined) {
      clearInterval(this.paneTimer);
      this.paneTimer = undefined;
    }
  }

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.view = webviewView;
    webviewView.webview.options = { enableScripts: true };
    const nonce = getNonce();
    webviewView.webview.html = getHtml(webviewView.webview, nonce);

    webviewView.onDidDispose(() => {
      this.clearPanePoll();
      this.view = undefined;
    });

    webviewView.webview.onDidReceiveMessage(async (msg) => {
      if (msg.type === "ready") {
        await this.sendInit();
        return;
      }
      if (msg.type === "serverChange") {
        this.clearPanePoll();
        this.view?.webview.postMessage({ type: "pane", text: "" });
        const id = typeof msg.serverId === "string" ? msg.serverId : "";
        if (id === "") {
          await this.context.workspaceState.update(ACTIVE_SERVER_KEY, "");
          this.postSessions([]);
          return;
        }
        await this.context.workspaceState.update(ACTIVE_SERVER_KEY, id);
        await this.loadAndPostSessions();
        return;
      }
      if (msg.type === "refresh") {
        await this.sendInit();
        return;
      }
      if (msg.type === "watchSession") {
        const serverId = msg.serverId as string;
        const sessionId = msg.sessionId as string;
        const server = serversDiscovered().find((s) => s.id === serverId);
        if (server) {
          this.startPaneWatch(server, sessionId);
        }
      }
    });
  }

  async refreshSessions(): Promise<void> {
    await this.sendInit();
  }

  async reloadFromSettings(): Promise<void> {
    await this.sendInit();
  }

  private startPaneWatch(server: ServerConfig, sessionId: string): void {
    this.clearPanePoll();
    const cfg = vscode.workspace.getConfiguration("tmux.agents");
    const tmuxPath = cfg.get<string>("tmuxPath") || "tmux";
    const interval = cfg.get<number>("captureIntervalMs") ?? 400;

    const tick = async (): Promise<void> => {
      try {
        const text = await capturePane(tmuxPath, server, sessionId);
        this.view?.webview.postMessage({ type: "pane", text });
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        this.view?.webview.postMessage({ type: "paneError", message });
      }
    };

    void tick();
    this.paneTimer = setInterval(() => {
      void tick();
    }, interval);
  }

  private async sendInit(): Promise<void> {
    this.clearPanePoll();
    this.view?.webview.postMessage({ type: "pane", text: "" });

    const servers = serversDiscovered();
    let selectedServerId =
      this.context.workspaceState.get<string>(ACTIVE_SERVER_KEY) ?? "";
    if (selectedServerId && !servers.some((s) => s.id === selectedServerId)) {
      await this.context.workspaceState.update(ACTIVE_SERVER_KEY, "");
      selectedServerId = "";
    }
    let sessions: SessionRow[] = [];
    if (selectedServerId) {
      const server = servers.find((s) => s.id === selectedServerId);
      if (server) {
        sessions = await this.fetchSessions(server);
      }
    }
    this.view?.webview.postMessage({
      type: "init",
      servers,
      selectedServerId,
      sessions,
    });
  }

  private postSessions(sessions: SessionRow[]): void {
    this.view?.webview.postMessage({ type: "sessions", sessions });
  }

  private async loadAndPostSessions(): Promise<void> {
    this.clearPanePoll();
    this.view?.webview.postMessage({ type: "pane", text: "" });

    const id = this.context.workspaceState.get<string>(ACTIVE_SERVER_KEY);
    if (!id) {
      this.postSessions([]);
      return;
    }
    const server = serversDiscovered().find((s) => s.id === id);
    if (!server) {
      this.postSessions([]);
      return;
    }
    const sessions = await this.fetchSessions(server);
    this.postSessions(sessions);
  }

  private async fetchSessions(server: ServerConfig): Promise<SessionRow[]> {
    const cfg = vscode.workspace.getConfiguration("tmux.agents");
    const tmuxPath = cfg.get<string>("tmuxPath") || "tmux";
    try {
      return await listSessions(tmuxPath, server);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      this.view?.webview.postMessage({ type: "error", message });
      return [];
    }
  }
}
