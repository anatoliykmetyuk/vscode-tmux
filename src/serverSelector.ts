import { listSessions, ServerConfig } from "./tmux";

/**
 * Which servers appear in the dropdown: non-empty, or the selected one even if empty.
 */
export function visibleServersForSelector(
  discovered: ServerConfig[],
  selectedServerId: string,
  hasSessions: (id: string) => boolean
): ServerConfig[] {
  return discovered.filter(
    (s) => hasSessions(s.id) || s.id === selectedServerId
  );
}

/**
 * Servers shown in the dropdown: any with at least one session, plus the
 * currently selected server even if it has zero sessions (until selection moves).
 */
export async function serversForDropdown(
  tmuxPath: string,
  discovered: ServerConfig[],
  selectedServerId: string
): Promise<ServerConfig[]> {
  const has = new Map<string, boolean>();
  for (const server of discovered) {
    let rows;
    try {
      rows = await listSessions(tmuxPath, server);
    } catch {
      rows = [];
    }
    has.set(server.id, rows.length > 0);
  }
  return visibleServersForSelector(
    discovered,
    selectedServerId,
    (id) => has.get(id) ?? false
  );
}
