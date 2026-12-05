import { describe, expect, it } from "vitest";
import { normalizeUsername, usernameBase, usernameProblem } from "../../src/utils/username";

describe("usernames", () => {
  it("accepts Instagram-style handles", () => {
    expect(usernameProblem("priya.shah_01")).toBeNull();
  });

  it("rejects invalid handles", () => {
    expect(usernameProblem("ab")).toMatch(/at least 3/);
    expect(usernameProblem(".priya")).toMatch(/lowercase/);
    expect(usernameProblem("priya.")).toMatch(/lowercase/);
    expect(usernameProblem("pri..ya")).toMatch(/lowercase/);
    expect(usernameProblem("Priya")).toMatch(/lowercase/);
    expect(usernameProblem("admin")).toMatch(/reserved/);
  });

  it("normalises input and builds bases from names", () => {
    expect(normalizeUsername("  @Priya.Shah ")).toBe("priya.shah");
    expect(usernameBase("Priya  Shāh!", null)).toBe("priya.shah");
    expect(usernameBase("", "jo@example.com")).toBe("jomember");
    expect(usernameProblem(usernameBase("Ó", null))).toBeNull();
  });
});
