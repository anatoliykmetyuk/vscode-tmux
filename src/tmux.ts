import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export type ServerConfig = {
  id: string;
  label: string;
  /** Named socket: `tmux -L name`. Omit for the default server (no `-L`). */
  socketName?: string;
};

export type SessionRow = {
  sessionId: string;
  sessionName: string;
};

/** `attach-session -t`: use `$123` for numeric id; avoid `$$` if id already includes `$`. */
export function attachSessionTarget(sessionId: string): string {
  const s = String(sessionId).trim();
  if (s.startsWith("$")) {
    return s;
  }
  return `$${s}`;
}

export function socketPrefixArgs(s: ServerConfig): string[] {
  if (s.socketName) {
    return ["-L", s.socketName];
  }
  return [];
}

/** Parses `list-sessions -F '#{session_id}\\t#{session_name}'` stdout. */
export function parseListSessionsStdout(stdout: string): SessionRow[] {
  const lines = stdout.trim().split("\n").filter(Boolean);
  const out: SessionRow[] = [];
  for (const line of lines) {
    const tab = line.indexOf("\t");
    if (tab < 0) continue;
    const sessionId = line.slice(0, tab);
    const sessionName = line.slice(tab + 1);
    out.push({ sessionId, sessionName });
  }
  return out;
}

export async function listSessions(
  tmuxPath: string,
  server: ServerConfig
): Promise<SessionRow[]> {
  const args = [
    ...socketPrefixArgs(server),
    "list-sessions",
    "-F",
    "#{session_id}\t#{session_name}",
  ];
  const { stdout } = await execFileAsync(tmuxPath, args, {
    maxBuffer: 1024 * 1024,
  });
  return parseListSessionsStdout(stdout);
}

/** Read-only pane buffer for display in the webview (no PTY / no integrated terminal). */
export async function capturePane(
  tmuxPath: string,
  server: ServerConfig,
  sessionId: string
): Promise<string> {
  const args = [
    ...socketPrefixArgs(server),
    "capture-pane",
    "-p",
    "-e",
    "-t",
    attachSessionTarget(sessionId),
  ];
  const { stdout } = await execFileAsync(tmuxPath, args, {
    maxBuffer: 10 * 1024 * 1024,
  });
  return stdout;
}
