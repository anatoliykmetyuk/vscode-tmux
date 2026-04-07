import { describe, expect, it } from "vitest";
import {
  attachSessionTarget,
  parseListSessionsStdout,
  socketPrefixArgs,
  type ServerConfig,
} from "./tmux";

describe("socketPrefixArgs", () => {
  it("returns [] for default socket", () => {
    const s: ServerConfig = { id: "a", label: "A" };
    expect(socketPrefixArgs(s)).toEqual([]);
  });

  it("uses -L when socketName is set", () => {
    const s: ServerConfig = { id: "a", label: "A", socketName: "foo" };
    expect(socketPrefixArgs(s)).toEqual(["-L", "foo"]);
  });
});

describe("attachSessionTarget", () => {
  it("prefixes $ for numeric id", () => {
    expect(attachSessionTarget("0")).toBe("$0");
  });

  it("does not double $ if tmux already returned $0", () => {
    expect(attachSessionTarget("$0")).toBe("$0");
  });
});

describe("parseListSessionsStdout", () => {
  it("returns empty for empty stdout", () => {
    expect(parseListSessionsStdout("")).toEqual([]);
    expect(parseListSessionsStdout("   \n  ")).toEqual([]);
  });

  it("parses one line", () => {
    expect(parseListSessionsStdout("0\tmysession\n")).toEqual([
      { sessionId: "0", sessionName: "mysession" },
    ]);
  });

  it("parses multiple lines", () => {
    const out = "0\tfoo\n1\tbar\n";
    expect(parseListSessionsStdout(out)).toEqual([
      { sessionId: "0", sessionName: "foo" },
      { sessionId: "1", sessionName: "bar" },
    ]);
  });

  it("skips lines without tab", () => {
    expect(parseListSessionsStdout("badline\n0\tok\n")).toEqual([
      { sessionId: "0", sessionName: "ok" },
    ]);
  });
});
