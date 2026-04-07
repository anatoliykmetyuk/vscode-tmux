import { describe, expect, it } from "vitest";
import type { ServerConfig } from "./tmux";
import { visibleServersForSelector } from "./serverSelector";

describe("visibleServersForSelector", () => {
  const a: ServerConfig = { id: "a", label: "A" };
  const b: ServerConfig = { id: "b", label: "B" };
  const discovered = [a, b];

  it("shows only servers with sessions when nothing selected", () => {
    expect(
      visibleServersForSelector(discovered, "", (id) => id === "a")
    ).toEqual([a]);
  });

  it("hides empty servers", () => {
    expect(
      visibleServersForSelector(discovered, "", () => false)
    ).toEqual([]);
  });

  it("keeps selected server even when empty", () => {
    expect(
      visibleServersForSelector(discovered, "b", (id) => id === "a")
    ).toEqual([a, b]);
  });

  it("drops previously selected empty server after selection moves", () => {
    const has = (id: string) => id === "a";
    expect(visibleServersForSelector(discovered, "a", has)).toEqual([a]);
    expect(visibleServersForSelector(discovered, "b", has)).toEqual([a, b]);
    expect(visibleServersForSelector(discovered, "b", (id) => id === "b")).toEqual(
      [b]
    );
  });
});
