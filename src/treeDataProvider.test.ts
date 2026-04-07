import { describe, expect, it } from "vitest";
import type { ServerItem, SessionItem } from "./treeDataProvider";
import type { ServerConfig, SessionRow } from "./tmux";

describe("TmuxItem shapes", () => {
  const server: ServerConfig = { id: "foo", label: "foo", socketName: "foo" };
  const session: SessionRow = { sessionId: "$0", sessionName: "main" };

  it("ServerItem has kind server", () => {
    const item: ServerItem = { kind: "server", server };
    expect(item.kind).toBe("server");
    expect(item.server.id).toBe("foo");
  });

  it("SessionItem carries both server and session", () => {
    const item: SessionItem = { kind: "session", server, session };
    expect(item.kind).toBe("session");
    expect(item.session.sessionName).toBe("main");
    expect(item.server.socketName).toBe("foo");
  });
});
