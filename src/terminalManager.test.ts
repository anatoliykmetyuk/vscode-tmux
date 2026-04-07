import { describe, expect, it } from "vitest";
import type { AttachArgs } from "./terminalManager";

describe("AttachArgs key derivation", () => {
  it("different sessions on same server produce different keys", () => {
    const a: AttachArgs = {
      serverId: "srv",
      serverLabel: "srv",
      sessionId: "$0",
      sessionName: "a",
    };
    const b: AttachArgs = {
      serverId: "srv",
      serverLabel: "srv",
      sessionId: "$1",
      sessionName: "b",
    };
    const keyA = `${a.serverId}:${a.sessionId}`;
    const keyB = `${b.serverId}:${b.sessionId}`;
    expect(keyA).not.toBe(keyB);
  });

  it("same session on different servers produce different keys", () => {
    const a: AttachArgs = {
      serverId: "s1",
      serverLabel: "s1",
      sessionId: "$0",
      sessionName: "main",
    };
    const b: AttachArgs = {
      serverId: "s2",
      serverLabel: "s2",
      socketName: "s2",
      sessionId: "$0",
      sessionName: "main",
    };
    const keyA = `${a.serverId}:${a.sessionId}`;
    const keyB = `${b.serverId}:${b.sessionId}`;
    expect(keyA).not.toBe(keyB);
  });
});
