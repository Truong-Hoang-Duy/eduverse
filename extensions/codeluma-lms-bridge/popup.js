function normalizeKey(name) {
  return String(name || "")
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function render(queue, hwQueue) {
  const root = document.getElementById("content");
  if (!root) return;

  const hasReviews =
    queue && Array.isArray(queue.students) && queue.students.length > 0;
  const hasHw =
    hwQueue && Array.isArray(hwQueue.results) && hwQueue.results.length > 0;

  if (!hasReviews && !hasHw) {
    root.innerHTML = `
      <div class="empty">
        Chưa có dữ liệu tạm nào trong hàng đợi.<br />
        • <strong>Chấm bài tập:</strong> Mở tab <em>Submission</em> trên LMS để chấm 1-click hoặc gom hàng loạt.<br />
        • <strong>Nhận xét buổi học:</strong> Bấm <strong>🚀 Gửi cả lớp sang LMS</strong> trên CodeLuma.
      </div>
      <div class="actions">
        <button id="open-lms" class="btn-primary">Mở MindX LMS</button>
      </div>
    `;
    document.getElementById("open-lms")?.addEventListener("click", () => {
      chrome.tabs.create({ url: "https://lms.mindx.edu.vn/admin/classes?tab=0" });
    });
    return;
  }

  root.innerHTML = "";

  if (hasHw) {
    const hwFilledSet = new Set(hwQueue.filledKeys || []);
    const hwFilledCount = hwQueue.results.filter((r) =>
      hwFilledSet.has(r.key)
    ).length;

    const hwMeta = document.createElement("div");
    hwMeta.className = "meta";
    hwMeta.innerHTML = `
      <strong>⚡ Chấm bài tập · ${hwQueue.classCode || "MindX LMS"}</strong><br />
      Đã điền điểm: <strong>${hwFilledCount}/${hwQueue.results.length}</strong> bài nộp
    `;
    root.appendChild(hwMeta);

    const hwUl = document.createElement("ul");
    hwUl.className = "list";
    for (const r of hwQueue.results) {
      const li = document.createElement("li");
      const filled = hwFilledSet.has(r.key);
      const nameSpan = document.createElement("span");
      nameSpan.textContent = `${r.studentName}${r.sessionNumber ? ` (B${r.sessionNumber})` : ""}`;
      const isRedo = Number(r.score) < 50;
      const statusSpan = document.createElement("span");
      statusSpan.className = filled ? "status-filled" : "status-ready";
      statusSpan.textContent = isRedo
        ? filled
          ? "✓ Làm lại"
          : `🔄 Làm lại (${r.score}đ)`
        : filled
          ? `✓ ${r.score}đ`
          : `⚡ ${r.score}đ`;
      li.appendChild(nameSpan);
      li.appendChild(statusSpan);
      hwUl.appendChild(li);
    }
    root.appendChild(hwUl);

    const hwClearBtn = document.createElement("button");
    hwClearBtn.className = "btn-outline";
    hwClearBtn.style.width = "100%";
    hwClearBtn.style.marginBottom = "10px";
    hwClearBtn.textContent = "Xóa tạm điểm chấm bài";
    hwClearBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "CODELUMA_CLEAR_HW_RESULTS" }, () => {
        render(queue, null);
      });
    });
    root.appendChild(hwClearBtn);
  }

  if (hasReviews) {
    const filledSet = new Set(queue.filledKeys || []);
    const filledCount = queue.students.filter((s) =>
      filledSet.has(normalizeKey(s.studentName))
    ).length;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.innerHTML = `
      <strong>📝 Nhận xét · ${queue.classCode || "Lớp học"}</strong>
      ${queue.sessionNumber ? `— Buổi ${queue.sessionNumber}` : ""}<br />
      Đã điền: <strong>${filledCount}/${queue.students.length}</strong> học viên
    `;

    const ul = document.createElement("ul");
    ul.className = "list";
    for (const s of queue.students) {
      const li = document.createElement("li");
      const filled = filledSet.has(normalizeKey(s.studentName));
      const nameSpan = document.createElement("span");
      nameSpan.textContent = s.studentName;
      const statusSpan = document.createElement("span");
      statusSpan.className = filled ? "status-filled" : "status-ready";
      statusSpan.textContent = filled ? "✓ Đã điền" : "Sẵn sàng";
      li.appendChild(nameSpan);
      li.appendChild(statusSpan);
      ul.appendChild(li);
    }

    root.appendChild(meta);
    root.appendChild(ul);
  }

  const actions = document.createElement("div");
  actions.className = "actions";

  const openBtn = document.createElement("button");
  openBtn.className = "btn-primary";
  openBtn.textContent = "Mở tab LMS";
  openBtn.addEventListener("click", async () => {
    const tabs = await chrome.tabs.query({ url: ["https://lms.mindx.edu.vn/*"] });
    if (tabs.length > 0 && tabs[0].id != null) {
      await chrome.tabs.update(tabs[0].id, { active: true });
    } else {
      await chrome.tabs.create({
        url: "https://lms.mindx.edu.vn/admin/classes?tab=0",
      });
    }
    window.close();
  });
  actions.appendChild(openBtn);

  if (hasReviews) {
    const clearBtn = document.createElement("button");
    clearBtn.className = "btn-outline";
    clearBtn.textContent = "Xóa hàng đợi NX";
    clearBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "CODELUMA_CLEAR_QUEUE" }, () => {
        render(null, hwQueue);
      });
    });
    actions.appendChild(clearBtn);
  }

  root.appendChild(actions);
}

Promise.all([
  new Promise((resolve) =>
    chrome.runtime.sendMessage({ type: "CODELUMA_GET_QUEUE" }, (r) =>
      resolve(r?.queue || null)
    )
  ),
  new Promise((resolve) =>
    chrome.runtime.sendMessage({ type: "CODELUMA_GET_HW_RESULTS" }, (r) =>
      resolve(r?.hwQueue || null)
    )
  ),
]).then(([queue, hwQueue]) => {
  render(queue, hwQueue);
});
