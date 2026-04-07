import { readdirSync, statSync } from "fs";
import { join } from "path";
import type { ServerConfig } from "./tmux";

/**
 * Directory where tmux stores per-user sockets: `$TMUX_TMPDIR/tmux-<uid>/`
 * (same layout as tmux; on macOS `/tmp` → `/private/tmp`, e.g. `/private/tmp/tmux-501/`).
 */
export function tmuxSocketDirectory(): string {
  const uid = typeof process.getuid === "function" ? process.getuid() : 0;
  const base = process.env.TMUX_TMPDIR?.trim() || "/tmp";
  return join(base, `tmux-${uid}`);
}

/** One entry per socket name in the tmux socket dir (`default` = default server, no `-L`). */
export function discoverServers(): ServerConfig[] {
  const dir = tmuxSocketDirectory();
  let names: string[] = [];
  try {
    names = readdirSync(dir);
  } catch {
    return [];
  }

  const sorted = [...names].sort((a, b) => {
    if (a === "default") return -1;
    if (b === "default") return 1;
    return a.localeCompare(b);
  });

  const out: ServerConfig[] = [];
  for (const name of sorted) {
    if (name.startsWith(".")) continue;
    const full = join(dir, name);
    try {
      const st = statSync(full);
      if (!st.isSocket() && !st.isFile()) continue;
    } catch {
      continue;
    }
    if (name === "default") {
      out.push({ id: "default", label: "Default" });
    } else {
      out.push({ id: name, label: name, socketName: name });
    }
  }
  return out;
}
