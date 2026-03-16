import { describe, expect, it, mock } from "bun:test";
import { Command } from "commander";
import { createAuthCommand } from "../../../../src/application/cli/commands/auth.ts";

describe("auth logout command", () => {
  it("calls logout on the oauth client", async () => {
    const logoutFn = mock(() => Promise.resolve());
    const fakeClient = {
      generateAuthUrl: mock(),
      exchangeCode: mock(),
      authenticate: mock(),
      logout: logoutFn,
      startLoginFlow: mock(),
    };
    const cmd = createAuthCommand(fakeClient as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync(["node", "test", "auth", "logout"]);

    expect(logoutFn).toHaveBeenCalledTimes(1);
  });
});

describe("auth status command", () => {
  it("reports authenticated when tokens exist", async () => {
    const authenticateFn = mock(() => Promise.resolve(true));
    const fakeClient = {
      generateAuthUrl: mock(),
      exchangeCode: mock(),
      authenticate: authenticateFn,
      logout: mock(),
      startLoginFlow: mock(),
    };
    const cmd = createAuthCommand(fakeClient as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync(["node", "test", "auth", "status"]);

    expect(authenticateFn).toHaveBeenCalledTimes(1);
  });

  it("reports not authenticated when no tokens", async () => {
    const authenticateFn = mock(() => Promise.resolve(false));
    const fakeClient = {
      generateAuthUrl: mock(),
      exchangeCode: mock(),
      authenticate: authenticateFn,
      logout: mock(),
      startLoginFlow: mock(),
    };
    const cmd = createAuthCommand(fakeClient as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync(["node", "test", "auth", "status"]);

    expect(authenticateFn).toHaveBeenCalledTimes(1);
  });
});
