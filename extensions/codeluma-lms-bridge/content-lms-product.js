/**
 * Nút "✨ Điền sản phẩm" trong popup "Sản phẩm của học sinh" trên MindX LMS.
 *
 * - Buổi 5 và 9: lấy bài kiểm tra CP1/CP2 từ tab Submission của chính LMS (tệp
 *   nộp, điểm, note chấm), thumbnail là logo MindX. Không cần CodeLuma/AI.
 * - Buổi khác: lấy sản phẩm cuối khóa của học viên từ CodeLuma (tiêu đề, ảnh,
 *   link) kèm bình luận AI.
 * KHÔNG bấm Save: giáo viên soát lại rồi tự lưu.
 *
 * LMS dồn mọi sản phẩm của 1 em vào CÙNG một <form> và lặp lại id của các ô, nên
 * mọi truy vấn phải nằm trong thẻ (card) của một sản phẩm CHƯA LƯU.
 */

(function initLmsProductFill() {
  const BAR_ATTR = "data-codeluma-product-bar";
  const THUMBNAIL_RATIO = 16 / 9;
  /** Định dạng ô ảnh của LMS nhận trực tiếp; loại khác được đổi sang PNG. */
  const LMS_IMAGE_TYPES = ["image/png", "image/jpeg"];

  /** Buổi kiểm tra định kỳ → bài kiểm tra lần mấy (CP1, CP2). */
  const CHECKPOINT_BY_SESSION = { 5: 1, 9: 2 };
  const MAX_DOCUMENTS = 10;
  /** Ô tài liệu của LMS chỉ khai các loại này bằng MIME, không có đuôi. */
  const MIME_BY_EXTENSION = {
    csv: "text/csv",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };

  let fillInProgress = false;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function normalizeText(str) {
    return String(str || "")
      .normalize("NFC")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  async function waitFor(check, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const value = check();
      if (value) return value;
      if (Date.now() > deadline) return null;
      await sleep(100);
    }
  }

  function sendToBackground(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (res) => {
          const runtimeError = chrome.runtime.lastError?.message;
          resolve(
            runtimeError || !res
              ? { ok: false, error: runtimeError || "Tiện ích không phản hồi." }
              : res
          );
        });
      } catch {
        resolve({
          ok: false,
          error: "Tiện ích vừa được cập nhật — hãy F5 trang LMS rồi thử lại.",
        });
      }
    });
  }

  /** Hỏi lms-page-reader.js (chạy trong trang LMS); null khi quá thời gian. */
  function askPageReader(type, resultType, payload, timeoutMs) {
    const requestId = `product-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    return new Promise((resolve) => {
      function finish(result) {
        window.removeEventListener("message", onMessage);
        clearTimeout(timer);
        resolve(result);
      }
      function onMessage(event) {
        const data = event.data;
        if (
          event.source !== window ||
          data?.source !== "codeluma-lms-page-reader" ||
          data.type !== resultType ||
          data.requestId !== requestId
        ) {
          return;
        }
        finish(data);
      }
      window.addEventListener("message", onMessage);
      const timer = setTimeout(() => finish(null), timeoutMs);
      window.postMessage(
        { source: "codeluma-lms-content", type, requestId, ...payload },
        "*"
      );
    });
  }

  /** Mã lớp và số buổi đang mở. */
  async function readLmsPageInfo() {
    const res = await askPageReader(
      "READ_LMS_PAGE_INFO",
      "LMS_PAGE_INFO_RESULT",
      {},
      1500
    );
    return {
      classCode: String(res?.info?.classCode || "").trim(),
      sessionNumber: res?.info?.sessionNumber || null,
    };
  }

  // ---------- Đọc cấu trúc popup ----------

  function findAddProductButton(dialog) {
    return Array.from(dialog.querySelectorAll("button")).find(
      (b) => normalizeText(b.textContent) === "thêm sản phẩm học viên"
    );
  }

  function readDialogStudentName(dialog) {
    return dialog.querySelector("h3")?.textContent?.trim() || "";
  }

  /** Mỗi sản phẩm = khối lớn nhất chứa đúng 1 ô Tiêu đề. */
  function listProductCards(dialog) {
    return Array.from(dialog.querySelectorAll("input#title")).map((title) => {
      let card = title;
      while (
        card.parentElement &&
        card.parentElement !== dialog &&
        card.parentElement.tagName !== "FORM" &&
        card.parentElement.querySelectorAll("input#title").length === 1
      ) {
        card = card.parentElement;
      }
      return card;
    });
  }

  /** Sản phẩm đã lưu luôn có mốc "dd/mm/yyyy hh:mm" ở phần đầu thẻ. */
  function isUnsavedCard(card) {
    const head = normalizeText(card.innerText).slice(0, 120);
    return !/\d{1,2}\/\d{1,2}\/\d{4} \d{1,2}:\d{2}/.test(head);
  }

  async function getUnsavedCard(dialog) {
    const cards = listProductCards(dialog);
    const unsaved = cards.filter(isUnsavedCard);
    if (unsaved.length > 0) return unsaved[unsaved.length - 1];
    if (cards.length > 0) {
      throw new Error(
        "Em đã có sản phẩm lưu trên LMS nên không điền đè. Muốn nộp thêm: bấm “Thêm sản phẩm học viên” rồi bấm lại nút này."
      );
    }
    findAddProductButton(dialog)?.click();
    const card = await waitFor(
      () => listProductCards(dialog).find(isUnsavedCard),
      4000
    );
    if (!card) throw new Error("Không mở được form sản phẩm trên LMS.");
    return card;
  }

  // ---------- Điền từng ô ----------

  function setNativeValue(element, value) {
    const proto =
      element.tagName === "TEXTAREA"
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  }

  /** Nút "Thêm" cùng hàng với 1 ô nhập. */
  function findRowAddButton(input, card) {
    let node = input.parentElement;
    while (node && node !== card.parentElement) {
      const button = Array.from(node.querySelectorAll("button")).find((b) =>
        ["thêm", "add"].includes(normalizeText(b.textContent))
      );
      if (button) return button;
      node = node.parentElement;
    }
    return null;
  }

  function hasLink(card, url) {
    return Array.from(card.querySelectorAll("a[href]")).some(
      (a) => a.getAttribute("href") === url
    );
  }

  async function addRelatedLink(card, link) {
    if (hasLink(card, link.url)) return true;
    const nameInput = card.querySelector("input#inputRelativeUrlName");
    const urlInput = card.querySelector("input#inputRelativeUrl");
    if (!nameInput || !urlInput) return false;
    setNativeValue(nameInput, link.name);
    setNativeValue(urlInput, link.url);
    await sleep(150);
    findRowAddButton(urlInput, card)?.click();
    return Boolean(await waitFor(() => hasLink(card, link.url), 1500));
  }

  async function addYoutubeVideo(card, url) {
    const input = card.querySelector("input#inputYoutube");
    if (!input) return false;
    setNativeValue(input, url);
    await sleep(150);
    findRowAddButton(input, card)?.click();
    // LMS xóa trắng ô nhập sau khi nhận video.
    return Boolean(await waitFor(() => input.value === "", 1500));
  }

  async function loadImage(message, index = 0) {
    const res = await sendToBackground(message);
    if (!res.ok) throw new Error(res.error);
    const bytes = Uint8Array.from(atob(res.contentB64), (c) => c.charCodeAt(0));
    let blob = new Blob([bytes], { type: res.mimeType });
    const bitmap = await createImageBitmap(blob);
    const ratio = bitmap.width / bitmap.height;
    if (!LMS_IMAGE_TYPES.includes(res.mimeType)) {
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext("2d").drawImage(bitmap, 0, 0);
      blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Không đổi được ảnh sang PNG.");
    }
    bitmap.close();
    const ext = blob.type === "image/jpeg" ? "jpg" : "png";
    return {
      ratio,
      file: new File([blob], `san-pham-${index + 1}.${ext}`, { type: blob.type }),
    };
  }

  function putFiles(input, files) {
    const transfer = new DataTransfer();
    files.forEach((f) => transfer.items.add(f));
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  const countImages = (card) => card.querySelectorAll("img").length;

  // ---------- Buổi kiểm tra: tệp nộp + đánh giá từ tab Submission ----------

  function fileNameFromResponse(res, url) {
    const header = res.headers.get("content-disposition") || "";
    const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)?.[1];
    const plain = /filename="?([^";]+)"?/i.exec(header)?.[1];
    try {
      if (encoded) return decodeURIComponent(encoded.trim());
    } catch {
      // Tên mã hóa hỏng: dùng tên thường bên dưới.
    }
    return plain?.trim() || new URL(url).pathname.split("/").pop();
  }

  async function downloadSubmission(url) {
    const { protocol, hostname } = new URL(url);
    if (protocol !== "https:" || !hostname.endsWith(".mindx.edu.vn")) {
      throw new Error("Tệp nộp không nằm trên máy chủ MindX.");
    }
    const res = await fetch(url, {
      credentials: "omit",
      signal: AbortSignal.timeout(60000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const name = fileNameFromResponse(res, url);
    const ext = name.split(".").pop().toLowerCase();
    const blob = await res.blob();
    return new File([blob], name, {
      type: MIME_BY_EXTENSION[ext] || blob.type,
    });
  }

  function isAcceptedByInput(input, file) {
    const accepted = input.accept.split(",").map((s) => s.trim().toLowerCase());
    const ext = `.${file.name.split(".").pop().toLowerCase()}`;
    return accepted.includes(ext) || accepted.includes(file.type);
  }

  /** Đưa tệp vào ô "Tài liệu đính kèm"; loại LMS không nhận (.txt...) thì gắn link. */
  async function fillDocuments(card, urls) {
    if (urls.length === 0) return "⚠️ em chưa nộp tệp";
    const input = Array.from(card.querySelectorAll('input[type="file"]')).find(
      (i) => !i.accept.startsWith("image/")
    );
    const files = [];
    const links = [];
    for (const url of urls.slice(0, MAX_DOCUMENTS)) {
      try {
        const file = await downloadSubmission(url);
        if (input && isAcceptedByInput(input, file)) files.push(file);
        else links.push({ name: file.name, url });
      } catch {
        links.push({ name: "Bài nộp của học viên", url });
      }
    }

    const parts = [];
    const pending = files.filter((f) => !card.innerText.includes(f.name));
    if (pending.length > 0) putFiles(input, pending);
    if (files.length > 0) {
      const shown = await waitFor(
        () => files.every((f) => card.innerText.includes(f.name)),
        30000
      );
      parts.push(shown ? `${files.length} tệp` : "⚠️ LMS chưa hiện đủ tệp");
    }
    let linkCount = 0;
    for (const link of links) {
      if (await addRelatedLink(card, link)) linkCount++;
    }
    if (links.length > 0) {
      parts.push(
        linkCount === links.length
          ? `${linkCount} link bài nộp (LMS không nhận loại tệp này)`
          : `⚠️ ${linkCount}/${links.length} link bài nộp`
      );
    }
    return parts.join(", ");
  }

  /** Hai dòng điểm đúng dạng mà content-lms.js đọc để điền phiếu buổi 5/9. */
  function buildCheckpointComment({ practice, quiz }) {
    const scores = [];
    if (!/thực\s*hành\s*[:-]\s*\d/i.test(practice.note)) {
      scores.push(`Thực hành: ${practice.score}/100`);
    }
    if (quiz && !/trắc\s*nghiệm\s*[:-]\s*\d/i.test(practice.note)) {
      scores.push(`Trắc nghiệm: ${quiz.correct}/${quiz.total}`);
    }
    return [scores.join("\n"), practice.note].filter(Boolean).join("\n\n");
  }

  async function fillCheckpoint(dialog, sessionNumber, setStatus) {
    const studentName = readDialogStudentName(dialog);
    setStatus("⏳ Đang lấy bài kiểm tra từ tab Submission...");
    const res = await askPageReader(
      "READ_CHECKPOINT_SUBMISSION",
      "CHECKPOINT_SUBMISSION_RESULT",
      { studentName, checkpointIndex: CHECKPOINT_BY_SESSION[sessionNumber] },
      30000
    );
    if (!res?.ok) {
      throw new Error(res?.error || "LMS không phản hồi — hãy F5 trang rồi thử lại.");
    }
    const { submission } = res;
    if (submission.attachments.length === 0 && !submission.practice) {
      throw new Error(`${studentName} chưa nộp ${submission.title}.`);
    }
    const assertSameStudent = (card) => {
      if (
        !dialog.isConnected ||
        readDialogStudentName(dialog) !== studentName ||
        (card && !card.isConnected)
      ) {
        throw new Error("Popup đã đổi trong lúc điền nên dừng lại.");
      }
    };
    assertSameStudent();

    const card = await getUnsavedCard(dialog);
    const summary = ["tiêu đề"];
    setNativeValue(
      card.querySelector("input#title"),
      submission.title.slice(0, 100)
    );

    const commentBox = card.querySelector("textarea#comment");
    if (commentBox?.value.trim()) {
      summary.push("giữ bình luận đang có");
    } else if (commentBox && submission.practice?.note) {
      setNativeValue(commentBox, buildCheckpointComment(submission));
      summary.push("đánh giá");
    } else {
      summary.push(
        submission.practice
          ? "⚠️ bài chấm chưa có note"
          : "⚠️ bài chưa chấm nên chưa có đánh giá"
      );
    }

    setStatus("⏳ Đang đưa thumbnail và tệp nộp lên LMS...");
    if (countImages(card) > 0) {
      summary.push("giữ nguyên ảnh đang có");
    } else {
      const logo = await loadImage({ type: "CODELUMA_GET_CHECKPOINT_THUMBNAIL" });
      const thumbnailInput = Array.from(
        card.querySelectorAll('input[type="file"]')
      ).find((i) => i.accept.startsWith("image/") && !i.multiple);
      if (thumbnailInput) putFiles(thumbnailInput, [logo.file]);
      summary.push(
        (await waitFor(() => countImages(card) >= 1, 15000))
          ? "thumbnail"
          : "⚠️ LMS chưa nhận ảnh thumbnail"
      );
    }
    assertSameStudent(card);
    summary.push(await fillDocuments(card, submission.attachments));
    assertSameStudent(card);

    setStatus(`Đã điền: ${summary.join(", ")}. Hãy soát lại rồi tự bấm Save.`);
  }

  async function fillImages(card, urls) {
    if (urls.length === 0) return "chưa có ảnh trên CodeLuma";
    if (countImages(card) > 0) return "giữ nguyên ảnh đang có";

    const settled = await Promise.allSettled(
      urls.map((url, index) =>
        loadImage({ type: "CODELUMA_FETCH_PRODUCT_IMAGE", url }, index)
      )
    );
    const images = settled
      .filter((r) => r.status === "fulfilled")
      .map((r) => r.value);
    const failed = settled.length - images.length;
    if (images.length === 0) return `⚠️ không tải được ${failed} ảnh`;

    const findInput = (multiple) =>
      Array.from(card.querySelectorAll('input[type="file"]')).find(
        (i) => i.accept.startsWith("image/") && i.multiple === multiple
      );
    const thumbnail = images.reduce((best, img) =>
      Math.abs(img.ratio - THUMBNAIL_RATIO) <
      Math.abs(best.ratio - THUMBNAIL_RATIO)
        ? img
        : best
    );

    const thumbnailInput = findInput(false);
    if (!thumbnailInput) return "⚠️ không thấy ô ảnh thumbnail";
    putFiles(thumbnailInput, [thumbnail.file]);
    // Chờ LMS hiện thumbnail rồi mới thêm ảnh: 2 lần cập nhật sát nhau có thể đè nhau.
    if (!(await waitFor(() => countImages(card) >= 1, 15000))) {
      return "⚠️ LMS chưa nhận ảnh thumbnail";
    }
    const galleryInput = findInput(true);
    if (!galleryInput) return "thumbnail, ⚠️ không thấy ô Tải hình ảnh";
    putFiles(
      galleryInput,
      images.map((i) => i.file)
    );
    const done = await waitFor(
      () => countImages(card) >= images.length + 1,
      25000
    );
    const failedNote = failed > 0 ? `, ⚠️ ${failed} ảnh không tải được` : "";
    return done
      ? `thumbnail + ${images.length} ảnh${failedNote}`
      : `⚠️ LMS chưa nhận đủ ảnh${failedNote}`;
  }

  // ---------- Luồng chính ----------

  async function fillProduct(dialog, classCode, setStatus) {
    const studentName = readDialogStudentName(dialog);
    // Popup có thể bị đóng hoặc mở sang em khác trong lúc chờ mạng/AI.
    const assertSameStudent = (card) => {
      if (
        !dialog.isConnected ||
        readDialogStudentName(dialog) !== studentName ||
        (card && !card.isConnected)
      ) {
        throw new Error("Popup đã đổi trong lúc điền nên dừng lại.");
      }
    };

    setStatus("⏳ Đang lấy sản phẩm từ CodeLuma...");
    const request = { classCode, studentName };
    const res = await sendToBackground({
      type: "CODELUMA_GET_STUDENT_PRODUCT",
      payload: { ...request, part: "product" },
    });
    if (!res.ok) throw new Error(res.error || "Không lấy được sản phẩm.");
    assertSameStudent();

    const product = res.product;
    const card = await getUnsavedCard(dialog);
    const summary = ["tiêu đề"];
    setNativeValue(card.querySelector("input#title"), product.title);

    // Chạy song song với phần còn lại vì AI có thể mất cả phút.
    const commentBox = card.querySelector("textarea#comment");
    const shouldWriteComment = Boolean(commentBox && !commentBox.value.trim());
    const commentPromise = shouldWriteComment
      ? sendToBackground({
          type: "CODELUMA_GET_STUDENT_PRODUCT",
          payload: { ...request, part: "comment" },
        })
      : null;

    let linkCount = 0;
    for (const link of product.links) {
      if (await addRelatedLink(card, link)) linkCount++;
    }
    let videoCount = 0;
    for (const url of product.youtubeUrls) {
      if (await addYoutubeVideo(card, url)) videoCount++;
    }
    const wanted = product.links.length + product.youtubeUrls.length;
    const added = linkCount + videoCount;
    if (wanted > 0) {
      summary.push(added === wanted ? `${added} link` : `⚠️ ${added}/${wanted} link`);
    }
    if (!product.hasSlideLink) summary.push("⚠️ không thấy link Canva/Google Slides");

    setStatus("⏳ Đang đưa ảnh lên LMS...");
    summary.push(await fillImages(card, product.imageUrls));
    assertSameStudent(card);

    if (commentPromise) {
      setStatus(`⏳ Đã điền ${summary.join(", ")}. AI đang viết bình luận...`);
      const commentRes = await commentPromise;
      assertSameStudent(card);
      const box = card.querySelector("textarea#comment");
      if (box?.value.trim()) {
        summary.push("giữ bình luận bạn vừa nhập");
      } else if (commentRes.ok && commentRes.comment && box) {
        setNativeValue(box, commentRes.comment);
        summary.push("bình luận AI");
      } else {
        summary.push(
          `⚠️ chưa có bình luận (${commentRes.error || "AI không trả nội dung"})`
        );
      }
    } else {
      summary.push("giữ bình luận đang có");
    }

    setStatus(`Đã điền: ${summary.join(", ")}. Hãy soát lại rồi tự bấm Save.`);
  }

  async function fillDialog(dialog, setStatus) {
    const { classCode, sessionNumber } = await readLmsPageInfo();
    if (!classCode || !sessionNumber) {
      throw new Error(
        "Không đọc được mã lớp hoặc số buổi trên LMS — hãy F5 trang rồi thử lại."
      );
    }
    if (CHECKPOINT_BY_SESSION[sessionNumber]) {
      await fillCheckpoint(dialog, sessionNumber, setStatus);
    } else {
      await fillProduct(dialog, classCode, setStatus);
    }
  }

  function attachBar(dialog) {
    if (dialog.querySelector(`[${BAR_ATTR}]`)) return;
    const heading = dialog.querySelector("h3");
    if (!findAddProductButton(dialog) || !heading?.textContent?.trim()) return;

    const bar = document.createElement("div");
    bar.setAttribute(BAR_ATTR, "1");
    Object.assign(bar.style, {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "12px",
      flex: "1 1 0",
      minWidth: "0",
      marginLeft: "16px",
      padding: "6px 12px",
      borderRadius: "8px",
      border: "1px solid #c7d2fe",
      background: "#eef2ff",
      color: "#312e81",
      fontFamily: "Inter, system-ui, -apple-system, sans-serif",
      fontSize: "12px",
    });

    const status = document.createElement("span");
    status.setAttribute("role", "status");
    status.textContent =
      "🚀 CodeLuma: điền tiêu đề, ảnh, link và bình luận AI từ sản phẩm em đã nhập.";

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "✨ Điền sản phẩm";
    Object.assign(button.style, {
      flexShrink: "0",
      height: "34px",
      padding: "0 14px",
      border: "none",
      borderRadius: "8px",
      background: "#4f46e5",
      color: "#ffffff",
      fontSize: "13px",
      fontWeight: "600",
      cursor: "pointer",
    });
    button.addEventListener("click", async () => {
      if (fillInProgress) return;
      fillInProgress = true;
      button.disabled = true;
      button.style.opacity = "0.6";
      try {
        await fillDialog(dialog, (text) => {
          status.textContent = text;
        });
      } catch (err) {
        status.textContent = `⚠️ ${err instanceof Error ? err.message : "Không điền được sản phẩm."}`;
      } finally {
        fillInProgress = false;
        button.disabled = false;
        button.style.opacity = "1";
      }
    });

    bar.append(status, button);
    // Phần đầu popup là sticky nên nút và trạng thái luôn thấy khi cuộn form dài.
    heading.parentElement.appendChild(bar);

    void readLmsPageInfo().then(({ sessionNumber }) => {
      if (!CHECKPOINT_BY_SESSION[sessionNumber] || fillInProgress) return;
      status.textContent = `🚀 CodeLuma: điền bài kiểm tra buổi ${sessionNumber} từ tab Submission (tệp nộp, điểm, đánh giá).`;
      button.textContent = "✨ Điền bài kiểm tra";
    });
  }

  function scan() {
    document
      .querySelectorAll('div.MuiDialog-paper[role="dialog"]')
      .forEach(attachBar);
  }

  let debounceTimer = null;
  new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(scan, 250);
  }).observe(document.body, { childList: true, subtree: true });
  scan();
})();
