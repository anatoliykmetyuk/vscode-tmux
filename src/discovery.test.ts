import { afterEach, describe, expect, it } from "vitest";
import { tmuxSocketDirectory } from "./discovery";

describe("tmuxSocketDirectory", () => {
  afterEach(() => {
    delete process.env.TMUX_TMPDIR;
  });

  it("uses TMUX_TMPDIR when set", () => {
    process.env.TMUX_TMPDIR = "/custom";
    expect(tmuxSocketDirectory()).toMatch(/\/custom\/tmux-\d+$/);
  });

  it("uses /tmp when TMUX_TMPDIR is unset (matches tmux; macOS resolves to /private/tmp/...)", () => {
    expect(tmuxSocketDirectory()).toMatch(/^\/tmp\/tmux-\d+$/);
  });
});
