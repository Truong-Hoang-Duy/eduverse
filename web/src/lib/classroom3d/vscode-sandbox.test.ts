import { describe, expect, it } from "vitest";

import {
  IDE_CHALLENGES,
  buildSandboxedPreviewHtml,
  createStarterIdeFiles,
  detectLanguageFromFilename,
  runMiniPython,
  runTerminalCommand,
} from "./vscode-sandbox";

describe("classroom3d VS Code sandbox", () => {
  it("creates course-adapted starter files with playable game, python, and js", () => {
    const webFiles = createStarterIdeFiles({
      studentName: "Minh Anh",
      classCode: "WEB01",
      courseName: "Lập trình Web",
      trackKey: "web",
    });
    expect(webFiles[0].name).toBe("game.html");
    expect(webFiles.map((f) => f.name)).toContain("main.py");
    expect(webFiles.map((f) => f.name)).toContain("app.js");

    const csFiles = createStarterIdeFiles({
      studentName: "Minh Anh",
      classCode: "CSA01",
      courseName: "Computer Science",
      trackKey: "cs",
    });
    expect(csFiles[0].name).toBe("main.py");
    expect(detectLanguageFromFilename("demo.py")).toBe("python");
    expect(detectLanguageFromFilename("script.js")).toBe("javascript");
    expect(detectLanguageFromFilename("index.html")).toBe("html");
  });

  it("executes mini-Python safely (print, variables, for range, if, f-strings, infinite loop guard)", () => {
    const res = runMiniPython(`
ten = "An"
tang = 3
for i in range(1, tang + 1):
    print("✦" * i)
tong = 0
for n in range(1, 7):
    if n % 2 == 0:
        tong += n
print(f"Chào {ten}: {tong}")
`);
    expect(res.error).toBeNull();
    expect(res.stdout).toEqual(["✦", "✦✦", "✦✦✦", "Chào An: 12"]);

    const infinite = runMiniPython(`
x = 1
while x > 0:
    x += 1
`);
    expect(infinite.error).toContain("vượt quá giới hạn");

    const divZero = runMiniPython(`print(10 / 0)`);
    expect(divZero.error).toContain("ZeroDivisionError");
  });

  it("handles terminal commands, challenges, and sandboxed preview html", () => {
    const files = createStarterIdeFiles({
      studentName: "Khánh",
      classCode: "JSB02",
      courseName: "Web Basic",
      trackKey: "web",
    });

    const nf = runTerminalCommand("neofetch", {
      studentName: "Khánh",
      classCode: "JSB02",
      courseName: "Web Basic",
      files,
    });
    expect(nf.action).toBe("output");
    expect(nf.lines.join("\n")).toContain("CodeLuma Studio OS 3D");

    const clear = runTerminalCommand("clear", {
      studentName: "Khánh",
      classCode: "JSB02",
      courseName: "Web Basic",
      files,
    });
    expect(clear.action).toBe("clear");

    // Mod game challenge passes when POINTS_PER_CLICK >= 50
    const modChallenge = IDE_CHALLENGES.find((c) => c.id === "mod-game-points")!;
    expect(modChallenge.check(files, [])).toBe(false);
    const modded = files.map((f) =>
      f.name === "game.html"
        ? { ...f, content: f.content.replace("POINTS_PER_CLICK = 10", "POINTS_PER_CLICK = 100") }
        : f
    );
    expect(modChallenge.check(modded, [])).toBe(true);

    const html = buildSandboxedPreviewHtml(files[0], "tok-1");
    expect(html).toContain("codeluma-ide");
    expect(html).toContain("tok-1");
  });
});
