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

  const verEl = document.getElementById("ext-version");
  if (verEl) {
    const v = chrome?.runtime?.getManifest?.()?.version || "";
    verEl.textContent = v ? `v${v}` : "";
    verEl.style.display = v ? "inline-block" : "none";
  }

  if (!hasReviews && !hasHw) {
    root.innerHTML = `
      <div class="empty-card">
        <div class="empty-status">Hàng đợi trống</div>
        <ul class="guide-list">
          <li><strong>Chấm bài:</strong> Mở tab <em>Submission</em> trên LMS</li>
          <li><strong>Nhận xét:</strong> Bấm <em>Gửi cả lớp</em> từ CodeLuma</li>
          <li><strong>Lớp học:</strong> Kéo <em>Dạy thay / Tạo lớp</em> trên LMS</li>
        </ul>
      </div>
      <div class="actions">
        <button id="open-lms" class="btn-primary">Mở MindX LMS</button>
        <button id="open-codeluma" class="btn-outline" style="flex: 0 0 auto; padding: 0 10px;">CodeLuma ↗</button>
      </div>
    `;
    document.getElementById("open-lms")?.addEventListener("click", () => {
      chrome.tabs.create({ url: "https://lms.mindx.edu.vn/admin/classes?tab=0" });
    });
    document.getElementById("open-codeluma")?.addEventListener("click", () => {
      chrome.tabs.create({ url: "https://codeluma.vercel.app/teacher/assignments" });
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
      <strong>⚡ Bài tập · ${hwQueue.classCode || "LMS"}</strong> · Đã điền <strong>${hwFilledCount}/${hwQueue.results.length}</strong>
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
    hwClearBtn.textContent = "Xóa tạm điểm";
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
      <strong>📝 Nhận xét · ${queue.classCode || "Lớp"}</strong>${queue.sessionNumber ? ` (B${queue.sessionNumber})` : ""} · <strong>${filledCount}/${queue.students.length}</strong>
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
    clearBtn.textContent = "Xóa tạm NX";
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
