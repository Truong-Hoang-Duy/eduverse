import type { CourseTrackKey } from "@/lib/course-theme";

import { createStarterDronePyCode } from "./pedagogy-upgrades";

export type IdeLanguage = "html" | "javascript" | "python" | "markdown";

export interface IdeFile {
  id: string;
  name: string;
  language: IdeLanguage;
  content: string;
}

export interface TerminalLine {
  id: string;
  kind: "cmd" | "stdout" | "stderr" | "info" | "success";
  text: string;
}

export interface IdeChallenge {
  id: string;
  title: string;
  fileName: string;
  hint: string;
  check: (files: IdeFile[], lastOutput: string[]) => boolean;
}

export function detectLanguageFromFilename(name: string): IdeLanguage {
  const lower = name.trim().toLowerCase();
  if (lower.endsWith(".py")) return "python";
  if (lower.endsWith(".js") || lower.endsWith(".ts")) return "javascript";
  if (lower.endsWith(".md")) return "markdown";
  return "html";
}

/** Tạo bộ file khởi đầu sinh động cho VS Code trong phòng 3D (chơi & sửa chạy ngay!). */
export function createStarterIdeFiles(opts: {
  studentName: string;
  classCode: string;
  courseName: string;
  trackKey: CourseTrackKey;
}): IdeFile[] {
  const safeName = opts.studentName.replace(/["'<>]/g, "");
  const safeClass = opts.classCode.replace(/["'<>]/g, "");

  const gameHtml: IdeFile = {
    id: "game-html",
    name: "game.html",
    language: "html",
    content: `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <style>
    /* Thử đổi màu nền, cỡ chữ hoặc tốc độ sao bên dưới rồi bấm Chạy! */
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: system-ui, sans-serif;
      background: linear-gradient(135deg, #1e1b4b, #312e81);
      color: #fff;
      overflow: hidden;
    }
    h2 { margin: 0 0 6px; font-size: 20px; }
    .hud { font-size: 14px; color: #fde047; margin-bottom: 10px; font-weight: 700; }
    #stage {
      position: relative;
      width: 320px;
      height: 220px;
      border-radius: 18px;
      background: rgba(15, 23, 42, 0.8);
      border: 2px solid #6366f1;
      overflow: hidden;
    }
    #star {
      position: absolute;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      border: none;
      background: radial-gradient(circle, #fef08a, #f59e0b);
      font-size: 22px;
      cursor: pointer;
      transition: transform 0.12s;
      box-shadow: 0 0 18px #f59e0b;
    }
    #star:hover { transform: scale(1.18); }
  </style>
</head>
<body>
  <h2>🚀 Bắt Sao · Lớp ${safeClass}</h2>
  <div class="hud">Điểm của ${safeName}: <span id="score">0</span> ⭐</div>
  <div id="stage">
    <button id="star" title="Bấm bắt sao!">✦</button>
  </div>

  <script>
    // Thử chỉnh POINTS_PER_CLICK = 50 hoặc SPEED_MS = 700 để "hack" game!
    const POINTS_PER_CLICK = 10;
    const SPEED_MS = 1200;

    let score = 0;
    const star = document.getElementById("star");
    const scoreEl = document.getElementById("score");

    function moveStar() {
      const x = Math.floor(Math.random() * 265);
      const y = Math.floor(Math.random() * 165);
      star.style.left = x + "px";
      star.style.top = y + "px";
    }

    star.addEventListener("click", () => {
      score += POINTS_PER_CLICK;
      scoreEl.textContent = score;
      console.log("Bắt trúng sao! Tổng điểm:", score);
      moveStar();
    });

    moveStar();
    setInterval(moveStar, SPEED_MS);
  </script>
</body>
</html>`,
  };

  const mainPy: IdeFile = {
    id: "main-py",
    name: "main.py",
    language: "python",
    content: `# Chào mừng ${safeName} đến với CodeLuma VS Code (Lớp ${safeClass})!
# Bấm Ctrl+Enter hoặc nút ▶ Chạy để xem kết quả trong Terminal nhé.

ten = "${safeName}"
lop = "${safeClass}"
print("Xin chào", ten, "từ lớp", lop, "🚀")

# Thử đổi số tang = 7 để vẽ tháp sao cao hơn!
tang = 5
for i in range(1, tang + 1):
    print("✦ " * i)

tong = 0
for n in range(1, 11):
    if n % 2 == 0:
        tong = tong + n

print("Tổng các số chẵn từ 1 đến 10 là:", tong)
`,
  };

  const appJs: IdeFile = {
    id: "app-js",
    name: "app.js",
    language: "javascript",
    content: `// Sân chơi JavaScript — Bấm ▶ Chạy (Ctrl+Enter) xem kết quả dưới Terminal!
const student = "${safeName}";
const skills = ["Logic", "Sáng tạo", "Debug", "Làm sản phẩm"];

console.log(\`👋 Xin chào \${student}!\`);
console.log("⚡ Các siêu năng lực lập trình hôm nay:");

skills.forEach((skill, idx) => {
  console.log(\`  \${idx + 1}. \${skill} ✓\`);
});

const luckyNumber = Math.floor(Math.random() * 100) + 1;
console.log("🎲 Con số may mắn của em hôm nay:", luckyNumber);
`,
  };

  const readmeMd: IdeFile = {
    id: "readme-md",
    name: "README.md",
    language: "markdown",
    content: `# ✦ CodeLuma VS Code · Lớp ${safeClass}

Chào **${safeName}**! Em đang ngồi tại bàn máy tính 3D của khóa **${opts.courseName}**.

## Gợi ý nghịch vui trên IDE:
1. Mở \`game.html\` → Đổi \`POINTS_PER_CLICK = 10\` thành \`100\`, đổi màu nền rồi bấm **▶ Chạy** để chơi ngay bản game em tự mod!
2. Mở \`main.py\` → Thử thay \`tang = 5\` thành \`8\` hoặc viết thêm vòng lặp \`for\`.
3. Mở \`app.js\` → Thử viết hàm tính toán hoặc in lời nhắn vui.
4. Gõ lệnh \`neofetch\` hoặc \`help\` ngay trong khung **Terminal** bên dưới!
5. Bấm **🎉 Khoe lên lớp** để khoe với thầy và các bạn trong phòng 3D!
`,
  };

  const dronePy: IdeFile = {
    id: "drone-3d-py",
    name: "drone_3d.py",
    language: "python",
    content: createStarterDronePyCode(safeName, safeClass),
  };

  // Sắp xếp file mặc định đầu tiên hợp đúng môn học của lớp
  if (opts.trackKey === "app" || opts.trackKey === "cs") {
    return [mainPy, dronePy, gameHtml, appJs, readmeMd];
  }
  return [gameHtml, dronePy, mainPy, appJs, readmeMd];
}

export const IDE_CHALLENGES: IdeChallenge[] = [
  {
    id: "mod-game-points",
    title: "Mod game: Tăng điểm mỗi lần bắt sao ≥ 50",
    fileName: "game.html",
    hint: "Mở game.html và sửa dòng POINTS_PER_CLICK thành số >= 50.",
    check: (files) => {
      const f = files.find((x) => x.name === "game.html");
      if (!f) return false;
      const m = /(?:const|let|var)\s+POINTS_PER_CLICK\s*=\s*(\d+)/.exec(
        f.content
      );
      return Boolean(m && Number(m[1]) >= 50);
    },
  },
  {
    id: "python-tall-tower",
    title: "Python: In tháp sao cao ít nhất 7 tầng",
    fileName: "main.py",
    hint: "Trong main.py đổi biến tang = 7 (hoặc cao hơn) rồi bấm ▶ Chạy.",
    check: (_files, lastOutput) =>
      lastOutput.some((line) => (line.match(/✦/g)?.length ?? 0) >= 7),
  },
  {
    id: "js-custom-log",
    title: "JavaScript: In thêm 1 dòng console.log của riêng em",
    fileName: "app.js",
    hint: "Mở app.js, thêm console.log(...) bất kỳ rồi bấm ▶ Chạy.",
    check: (files) => {
      const f = files.find((x) => x.name === "app.js");
      if (!f) return false;
      return (f.content.match(/console\.log\s*\(/g)?.length ?? 0) >= 5;
    },
  },
];

// ============================================================================
// TRÌNH CHẠY MINI-PYTHON AN TOÀN 100% THUẦN TYPESCRIPT (KHÔNG EVAL!)
// Hỗ trợ: print(), biến, số học (+,-,*,/,//,%,**), chuỗi nhân ("*" * 5),
// len(), range(), if/elif/else, for ... in range(...), while (có giới hạn bước).
// ============================================================================

type PyValue = number | string | boolean | PyValue[];

function evalPyExpr(exprRaw: string, env: Record<string, PyValue>): PyValue {
  const expr = exprRaw.trim();
  if (!expr) return "";

  // String literal "..." hoặc '...'
  if (
    (expr.startsWith('"') && expr.endsWith('"') && expr.indexOf('"', 1) === expr.length - 1) ||
    (expr.startsWith("'") && expr.endsWith("'") && expr.indexOf("'", 1) === expr.length - 1)
  ) {
    return expr.slice(1, -1);
  }

  // f-string cơ bản: f"Xin chào {ten}"
  if (
    (expr.startsWith('f"') && expr.endsWith('"')) ||
    (expr.startsWith("f'") && expr.endsWith("'"))
  ) {
    const inner = expr.slice(2, -1);
    return inner.replace(/\{([^}]+)\}/g, (_, sub: string) =>
      formatPyValue(evalPyExpr(sub, env))
    );
  }

  if (expr === "True") return true;
  if (expr === "False") return false;
  if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);

  // List literal [1, 2, 3]
  if (expr.startsWith("[") && expr.endsWith("]")) {
    const inner = expr.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevel(inner, ",").map((item) => evalPyExpr(item, env));
  }

  // Ngoặc bao toàn bộ (a + b)
  if (expr.startsWith("(") && expr.endsWith(")") && isOuterParenWrapped(expr)) {
    return evalPyExpr(expr.slice(1, -1), env);
  }

  // Hàm built-in cơ bản: len(...), int(...), str(...), abs(...), sum(...), max(...), min(...)
  const fnMatch = /^([a-zA-Z_]\w*)\((.*)\)$/.exec(expr);
  if (fnMatch && isOuterParenWrapped(expr.slice(fnMatch[1].length))) {
    const fnName = fnMatch[1];
    const args = fnMatch[2].trim()
      ? splitTopLevel(fnMatch[2], ",").map((a) => evalPyExpr(a, env))
      : [];
    if (fnName === "len" && args[0] !== undefined) {
      const target = args[0];
      if (typeof target === "string" || Array.isArray(target)) return target.length;
      return 0;
    }
    if (fnName === "int") return Math.trunc(Number(args[0] ?? 0));
    if (fnName === "float") return Number(args[0] ?? 0);
    if (fnName === "str") return formatPyValue(args[0] ?? "");
    if (fnName === "abs") return Math.abs(Number(args[0] ?? 0));
    if (fnName === "sum" && Array.isArray(args[0])) {
      return args[0].reduce<number>((acc, v) => acc + Number(v), 0);
    }
    if (fnName === "max") {
      const nums = (Array.isArray(args[0]) ? args[0] : args).map(Number);
      return nums.length > 0 ? Math.max(...nums) : 0;
    }
    if (fnName === "min") {
      const nums = (Array.isArray(args[0]) ? args[0] : args).map(Number);
      return nums.length > 0 ? Math.min(...nums) : 0;
    }
  }

  // So sánh & logic theo thứ tự ưu tiên thấp → cao
  for (const op of [" or ", " and "]) {
    const parts = splitTopLevelWord(expr, op);
    if (parts.length > 1) {
      if (op === " or ") return parts.some((p) => Boolean(evalPyExpr(p, env)));
      return parts.every((p) => Boolean(evalPyExpr(p, env)));
    }
  }
  if (expr.startsWith("not ")) {
    return !Boolean(evalPyExpr(expr.slice(4), env));
  }

  for (const op of ["==", "!=", "<=", ">=", "<", ">"]) {
    const idx = findTopLevelOp(expr, op);
    if (idx !== -1) {
      const left = evalPyExpr(expr.slice(0, idx), env);
      const right = evalPyExpr(expr.slice(idx + op.length), env);
      switch (op) {
        case "==":
          return left === right;
        case "!=":
          return left !== right;
        case "<=":
          return Number(left) <= Number(right);
        case ">=":
          return Number(left) >= Number(right);
        case "<":
          return Number(left) < Number(right);
        case ">":
          return Number(left) > Number(right);
      }
    }
  }

  // Cộng / Trừ (quét từ phải sang trái để giữ kết hợp trái)
  const addIdx = findTopLevelAddSub(expr);
  if (addIdx !== -1) {
    const op = expr[addIdx];
    const left = evalPyExpr(expr.slice(0, addIdx), env);
    const right = evalPyExpr(expr.slice(addIdx + 1), env);
    if (op === "+") {
      if (typeof left === "string" || typeof right === "string") {
        return formatPyValue(left) + formatPyValue(right);
      }
      return Number(left) + Number(right);
    }
    return Number(left) - Number(right);
  }

  // Nhân / Chia / Chia lấy dư / Chia nguyên
  const mulOp = findTopLevelMulDiv(expr);
  if (mulOp) {
    const left = evalPyExpr(expr.slice(0, mulOp.index), env);
    const right = evalPyExpr(expr.slice(mulOp.index + mulOp.op.length), env);
    if (mulOp.op === "*") {
      if (typeof left === "string" && typeof right === "number") {
        return left.repeat(Math.max(0, Math.min(80, Math.trunc(right))));
      }
      if (typeof right === "string" && typeof left === "number") {
        return right.repeat(Math.max(0, Math.min(80, Math.trunc(left))));
      }
      return Number(left) * Number(right);
    }
    if (mulOp.op === "//") {
      const denom = Number(right);
      if (denom === 0) throw new Error("ZeroDivisionError: Không thể chia cho 0");
      return Math.floor(Number(left) / denom);
    }
    if (mulOp.op === "/") {
      const denom = Number(right);
      if (denom === 0) throw new Error("ZeroDivisionError: Không thể chia cho 0");
      return Number(left) / denom;
    }
    if (mulOp.op === "%") {
      const denom = Number(right);
      if (denom === 0) throw new Error("ZeroDivisionError: Không thể chia lấy dư cho 0");
      return Number(left) % denom;
    }
  }

  // Lũy thừa **
  const powIdx = findTopLevelOp(expr, "**");
  if (powIdx !== -1) {
    const left = Number(evalPyExpr(expr.slice(0, powIdx), env));
    const right = Number(evalPyExpr(expr.slice(powIdx + 2), env));
    return Math.pow(left, right);
  }

  // Biến số
  if (/^[a-zA-Z_]\w*$/.test(expr)) {
    if (expr in env) return env[expr];
    throw new Error(`NameError: Biến '${expr}' chưa được khai báo`);
  }

  throw new Error(`SyntaxError: Không hiểu biểu thức '${expr}'`);
}

function formatPyValue(val: PyValue): string {
  if (typeof val === "boolean") return val ? "True" : "False";
  if (Array.isArray(val)) return `[${val.map(formatPyValue).join(", ")}]`;
  return String(val);
}

function isOuterParenWrapped(str: string): boolean {
  if (!str.startsWith("(") || !str.endsWith(")")) return false;
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      if (ch === quote && str[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth === 0 && i < str.length - 1) return false;
    }
  }
  return depth === 0;
}

function splitTopLevel(str: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let cur = "";
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      cur += ch;
      if (ch === quote && str[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === "(" || ch === "[") {
      depth += 1;
      cur += ch;
    } else if (ch === ")" || ch === "]") {
      depth -= 1;
      cur += ch;
    } else if (ch === sep && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function splitTopLevelWord(str: string, word: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let last = 0;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      if (ch === quote && str[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (depth === 0 && str.slice(i, i + word.length) === word) {
      out.push(str.slice(last, i).trim());
      last = i + word.length;
      i += word.length - 1;
    }
  }
  if (last === 0) return [str];
  out.push(str.slice(last).trim());
  return out;
}

function findTopLevelOp(str: string, op: string): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      if (ch === quote && str[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (depth === 0 && str.slice(i, i + op.length) === op) {
      // Tránh bắt nhầm '=' trong '==' / '!=' / '<=' / '>='
      if (op === "<" && str[i + 1] === "=") continue;
      if (op === ">" && str[i + 1] === "=") continue;
      return i;
    }
  }
  return -1;
}

function findTopLevelAddSub(str: string): number {
  let depth = 0;
  let quote: string | null = null;
  let found = -1;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      if (ch === quote && str[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (depth === 0 && (ch === "+" || ch === "-") && i > 0) {
      const prev = str.slice(0, i).trimEnd();
      const prevChar = prev[prev.length - 1] ?? "";
      if (!"+-*/%(=<>!,[".includes(prevChar)) {
        found = i;
      }
    }
  }
  return found;
}

function findTopLevelMulDiv(str: string): { index: number; op: string } | null {
  let depth = 0;
  let quote: string | null = null;
  let found: { index: number; op: string } | null = null;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      if (ch === quote && str[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (depth === 0) {
      if (str.slice(i, i + 2) === "**") {
        i += 1;
        continue;
      }
      if (str.slice(i, i + 2) === "//") {
        found = { index: i, op: "//" };
        i += 1;
      } else if (ch === "*" || ch === "/" || ch === "%") {
        found = { index: i, op: ch };
      }
    }
  }
  return found;
}

interface PyParsedLine {
  lineNo: number;
  indent: number;
  text: string;
}

function stripInlineComment(line: string): string {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (ch === quote && line[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "#") return line.slice(0, i);
  }
  return line;
}

/** Chạy code Mini-Python an toàn 100% ở client (có chặn vòng lặp vô hạn). */
export function runMiniPython(source: string): {
  stdout: string[];
  error: string | null;
} {
  const rawLines = source.split(/\r?\n/);
  const lines: PyParsedLine[] = [];
  rawLines.forEach((raw, idx) => {
    const noComment = stripInlineComment(raw);
    const trimmed = noComment.trim();
    if (!trimmed) return;
    const indent = noComment.length - noComment.trimStart().length;
    lines.push({ lineNo: idx + 1, indent, text: trimmed });
  });

  const env: Record<string, PyValue> = {};
  const stdout: string[] = [];
  let steps = 0;
  const MAX_STEPS = 4000;

  const execBlock = (startIdx: number, expectedIndent: number): number => {
    let i = startIdx;
    while (i < lines.length && lines[i].indent >= expectedIndent) {
      if (lines[i].indent > expectedIndent) {
        throw new Error(`IndentationError (dòng ${lines[i].lineNo}): Thụt lề không khớp`);
      }
      steps += 1;
      if (steps > MAX_STEPS) {
        throw new Error("TimeoutError: Chương trình chạy quá nhiều bước (kiểm tra vòng lặp vô hạn nhé!)");
      }

      const cur = lines[i];
      const text = cur.text;

      // print(...)
      if (text.startsWith("print(") && text.endsWith(")")) {
        const inner = text.slice(6, -1).trim();
        const parts = inner
          ? splitTopLevel(inner, ",").map((arg) => formatPyValue(evalPyExpr(arg, env)))
          : [];
        stdout.push(parts.join(" "));
        i += 1;
        continue;
      }

      // Lệnh điều khiển Drone 3D & Thú cưng trực tiếp ngoài Thành phố (drone.* / pet.*)
      if (/^(drone|pet)\.[a-zA-Z_]\w*\(.*\)$/.test(text)) {
        stdout.push(`🚁 [3D World] ${text}`);
        i += 1;
        continue;
      }

      // for x in range(...): hoặc for x in list:
      const forMatch = /^for\s+([a-zA-Z_]\w*)\s+in\s+(.+):$/.exec(text);
      if (forMatch) {
        const varName = forMatch[1];
        const iterRaw = forMatch[2].trim();
        let items: PyValue[] = [];
        const rangeMatch = /^range\((.*)\)$/.exec(iterRaw);
        if (rangeMatch) {
          const rArgs = splitTopLevel(rangeMatch[1], ",").map((a) =>
            Math.trunc(Number(evalPyExpr(a, env)))
          );
          let start = 0;
          let stop = 0;
          let step = 1;
          if (rArgs.length === 1) stop = rArgs[0];
          else if (rArgs.length === 2) [start, stop] = rArgs;
          else if (rArgs.length >= 3) [start, stop, step] = rArgs;
          if (step === 0) throw new Error(`ValueError (dòng ${cur.lineNo}): bước nhảy range() không thể bằng 0`);
          for (
            let v = start;
            step > 0 ? v < stop : v > stop;
            v += step
          ) {
            items.push(v);
            if (items.length > 500) break;
          }
        } else {
          const val = evalPyExpr(iterRaw, env);
          if (Array.isArray(val)) items = val;
          else if (typeof val === "string") items = val.split("");
        }

        const bodyStart = i + 1;
        const bodyIndent =
          bodyStart < lines.length ? lines[bodyStart].indent : expectedIndent + 4;
        let blockEnd = bodyStart;
        while (blockEnd < lines.length && lines[blockEnd].indent >= bodyIndent) {
          blockEnd += 1;
        }
        for (const item of items) {
          env[varName] = item;
          if (bodyStart < blockEnd) {
            execBlock(bodyStart, bodyIndent);
          }
        }
        i = blockEnd;
        continue;
      }

      // while cond:
      const whileMatch = /^while\s+(.+):$/.exec(text);
      if (whileMatch) {
        const condExpr = whileMatch[1];
        const bodyStart = i + 1;
        const bodyIndent =
          bodyStart < lines.length ? lines[bodyStart].indent : expectedIndent + 4;
        let blockEnd = bodyStart;
        while (blockEnd < lines.length && lines[blockEnd].indent >= bodyIndent) {
          blockEnd += 1;
        }
        while (Boolean(evalPyExpr(condExpr, env))) {
          steps += 1;
          if (steps > MAX_STEPS) {
            throw new Error("TimeoutError: Vòng lặp while vượt quá giới hạn an toàn!");
          }
          if (bodyStart < blockEnd) {
            execBlock(bodyStart, bodyIndent);
          }
        }
        i = blockEnd;
        continue;
      }

      // if / elif / else
      const ifMatch = /^if\s+(.+):$/.exec(text);
      if (ifMatch) {
        let matched = false;
        let cursor = i;
        while (cursor < lines.length && lines[cursor].indent === expectedIndent) {
          const head = lines[cursor].text;
          let condExpr: string | null = null;
          let isElse = false;
          if (cursor === i) {
            condExpr = ifMatch[1];
          } else if (head.startsWith("elif ") && head.endsWith(":")) {
            condExpr = head.slice(5, -1);
          } else if (head === "else:") {
            isElse = true;
          } else {
            break;
          }
          const bStart = cursor + 1;
          const bIndent =
            bStart < lines.length ? lines[bStart].indent : expectedIndent + 4;
          let bEnd = bStart;
          while (bEnd < lines.length && lines[bEnd].indent >= bIndent) {
            bEnd += 1;
          }
          if (!matched && (isElse || (condExpr !== null && Boolean(evalPyExpr(condExpr, env))))) {
            matched = true;
            if (bStart < bEnd) execBlock(bStart, bIndent);
          }
          cursor = bEnd;
          if (isElse) break;
        }
        i = cursor;
        continue;
      }

      // Gán biến có toán tử rút gọn (+=, -=, *=)
      const augAssign = /^([a-zA-Z_]\w*)\s*(\+=|-=|\*=)\s*(.+)$/.exec(text);
      if (augAssign) {
        const [, varName, op, rhs] = augAssign;
        const curVal = env[varName] ?? 0;
        const addVal = evalPyExpr(rhs, env);
        if (op === "+=") {
          env[varName] =
            typeof curVal === "string" || typeof addVal === "string"
              ? formatPyValue(curVal) + formatPyValue(addVal)
              : Number(curVal) + Number(addVal);
        } else if (op === "-=") {
          env[varName] = Number(curVal) - Number(addVal);
        } else {
          env[varName] = Number(curVal) * Number(addVal);
        }
        i += 1;
        continue;
      }

      // Gán biến thường x = expr
      const assignMatch = /^([a-zA-Z_]\w*)\s*=\s*(.+)$/.exec(text);
      if (assignMatch) {
        const [, varName, rhs] = assignMatch;
        env[varName] = evalPyExpr(rhs, env);
        i += 1;
        continue;
      }

      // Bỏ qua pass
      if (text === "pass") {
        i += 1;
        continue;
      }

      throw new Error(`SyntaxError (dòng ${cur.lineNo}): Chưa hỗ trợ câu lệnh '${text}'`);
    }
    return i;
  };

  try {
    if (lines.length > 0) {
      execBlock(0, lines[0].indent);
    }
    return { stdout, error: null };
  } catch (err: unknown) {
    return {
      stdout,
      error: err instanceof Error ? err.message : "Lỗi chạy Python",
    };
  }
}

/** Xử lý các lệnh Terminal vui (help, ls, whoami, neofetch, date, clear, run). */
export function runTerminalCommand(
  rawCmd: string,
  ctx: {
    studentName: string;
    classCode: string;
    courseName: string;
    files: IdeFile[];
  }
): { action: "clear" | "run" | "output"; fileName?: string; lines: string[] } {
  const parts = rawCmd.trim().split(/\s+/);
  const cmd = (parts[0] ?? "").toLowerCase();

  if (!cmd) return { action: "output", lines: [] };
  if (cmd === "clear" || cmd === "cls") {
    return { action: "clear", lines: [] };
  }
  if (cmd === "help") {
    return {
      action: "output",
      lines: [
        "Các lệnh hỗ trợ trong CodeLuma Terminal:",
        "  ls            — Liệt kê các tệp trong dự án",
        "  python main.py — Chạy tệp Python",
        "  node app.js    — Chạy tệp JavaScript",
        "  neofetch      — Hiển thị cấu hình máy tính 3D siêu ngầu",
        "  whoami        — Xem tên lập trình viên đang ngồi máy",
        "  date          — Xem giờ hệ thống",
        "  clear         — Xóa màn hình Terminal",
      ],
    };
  }
  if (cmd === "ls" || cmd === "dir") {
    return {
      action: "output",
      lines: [ctx.files.map((f) => f.name).join("    ")],
    };
  }
  if (cmd === "whoami") {
    return {
      action: "output",
      lines: [`${ctx.studentName} @ codeluma-${ctx.classCode.toLowerCase()}`],
    };
  }
  if (cmd === "date") {
    return {
      action: "output",
      lines: [new Date().toLocaleString("vi-VN")],
    };
  }
  if (cmd === "neofetch") {
    return {
      action: "output",
      lines: [
        "    < ✦ >     CodeLuma Studio OS 3D",
        `   /     \\    Coder : ${ctx.studentName}`,
        `  |  IDE  |   Class : Lớp ${ctx.classCode}`,
        `   \\     /    Track : ${ctx.courseName}`,
        "    =====     Engine: VS Code Mini Sandbox · 60 FPS",
      ],
    };
  }
  if (cmd === "python" || cmd === "python3" || cmd === "node") {
    const target = parts[1];
    return { action: "run", fileName: target, lines: [] };
  }
  return {
    action: "output",
    lines: [`bash: ${cmd}: không tìm thấy lệnh (gõ 'help' để xem danh sách lệnh)`],
  };
}

/** Bọc HTML hoặc JS vào iframe srcDoc cô lập hoàn toàn, đẩy console.log về Terminal qua postMessage. */
export function buildSandboxedPreviewHtml(
  file: IdeFile,
  runToken: string
): string {
  const bridgeScript = `<script>
(function(){
  const TOKEN = ${JSON.stringify(runToken)};
  const send = (kind, args) => {
    try {
      const text = args.map(a => typeof a === "object" ? JSON.stringify(a) : String(a)).join(" ");
      parent.postMessage({ source: "codeluma-ide", token: TOKEN, kind, text }, "*");
    } catch (_) {}
  };
  const origLog = console.log;
  const origErr = console.error;
  console.log = function(...a){ origLog && origLog.apply(console, a); send("stdout", a); };
  console.error = function(...a){ origErr && origErr.apply(console, a); send("stderr", a); };
  window.addEventListener("error", (e) => send("stderr", [e.message || "Lỗi runtime"]));
})();
</script>`;

  if (file.language === "javascript") {
    return `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8">${bridgeScript}</head><body style="margin:0;background:#0f172a;color:#e2e8f0;font-family:monospace;padding:14px;font-size:13px;"><div style="color:#38bdf8;font-weight:700;margin-bottom:8px;">⚡ JavaScript Output (${file.name})</div><div id="out" style="white-space:pre-wrap;line-height:1.6;"></div><script>
const __out = document.getElementById("out");
const __prev = console.log;
console.log = function(...a){ __prev(...a); __out.textContent += a.map(x => typeof x === "object" ? JSON.stringify(x) : String(x)).join(" ") + "\\n"; };
try {
${file.content}
} catch (err) {
  console.error(err && err.message ? err.message : String(err));
  __out.innerHTML += '<span style="color:#fb7185">' + String(err) + '</span>\\n';
}
</script></body></html>`;
  }

  // HTML file: chèn bridgeScript vào đầu <head> hoặc đầu file
  if (file.content.includes("<head>")) {
    return file.content.replace("<head>", `<head>${bridgeScript}`);
  }
  return `${bridgeScript}${file.content}`;
}
