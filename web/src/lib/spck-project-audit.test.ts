import { describe, expect, it } from "vitest";

import {
  auditSpckProject,
  classifySpckUrl,
  countCleanFeatures,
} from "./spck-project-audit";

describe("classifySpckUrl", () => {
  it("nhận diện chính xác slide Canva/Google Slides, GitHub, Drive, demo và localhost", () => {
    expect(classifySpckUrl("https://canva.link/ggqzg2dhimgb3np")).toEqual({
      kind: "slide",
      platform: "Canva",
    });
    expect(
      classifySpckUrl("https://www.canva.com/design/DAHWYFxCgng/edit")
    ).toEqual({
      kind: "slide",
      platform: "Canva",
    });
    expect(
      classifySpckUrl("https://docs.google.com/presentation/d/1geXTiFJ1/edit")
    ).toEqual({
      kind: "slide",
      platform: "Google Slides",
    });
    expect(classifySpckUrl("https://my-site.my.canva.site")).toEqual({
      kind: "live_demo",
      platform: "Canva Website",
    });
    expect(
      classifySpckUrl(
        "https://corncard.github.io/sturdy-guacamole-cooffee/coffee_slides.html"
      )
    ).toEqual({
      kind: "web_slide",
      platform: "Web Slide",
    });
    expect(
      classifySpckUrl("https://github.com/PHUCVO1502/Phan-Tich-Nha")
    ).toEqual({
      kind: "github_repo",
      platform: "GitHub",
    });
    expect(classifySpckUrl("https://github.com/PHUCVO1502")).toEqual({
      kind: "github_incomplete",
      platform: "GitHub",
    });
    expect(
      classifySpckUrl("https://drive.google.com/drive/folders/1Z77Q4oKd")
    ).toEqual({
      kind: "google_drive",
      platform: "Google Drive",
    });
    expect(
      classifySpckUrl("https://phantichthitruongnha.streamlit.app/")
    ).toEqual({
      kind: "live_demo",
      platform: "Streamlit",
    });
    expect(classifySpckUrl("http://localhost:8501")).toEqual({
      kind: "localhost",
      platform: "localhost",
    });
  });
});

describe("countCleanFeatures", () => {
  it("bỏ qua dòng tiêu đề Markdown copy-paste thừa", () => {
    expect(
      countCleanFeatures([
        "## CÁC CHỨC NĂNG CHÍNH CỦA DỰ ÁN",
        "1. Đọc dữ liệu",
        "2. Trực quan hóa",
        "Các chức năng chính của dự án",
      ])
    ).toBe(2);
  });
});

describe("auditSpckProject", () => {
  it("trả cảnh báo khi học viên chưa khai báo sản phẩm", () => {
    const res = auditSpckProject(null, 12);
    expect(res.hasProject).toBe(false);
    expect(res.badges.map((b) => b.label)).toEqual(["⚠️ Chưa nhập SPCK"]);
  });

  it("nhận diện đúng học viên có GitHub + Streamlit nhưng thiếu slide ở buổi 12", () => {
    const res = auditSpckProject(
      {
        id: "p1",
        name: "Phân tích thị trường bất động sản",
        description: "Dự đoán giá nhà trên 1.500 tin đăng.",
        features: ["Làm sạch dữ liệu", "Mô hình dự đoán"],
        repo_url: "https://github.com/PHUCVO1502/Phan-Tich-Nha",
        demo_url: "https://phantichthitruongnha.streamlit.app/",
        extra_notes: null,
        image_urls: ["https://i.ibb.co/1.png", "https://i.ibb.co/2.png"],
      },
      12
    );

    expect(res.slideStatus).toBe("missing");
    expect(res.repoStatus).toBe("valid");
    expect(res.demoStatus).toBe("valid");
    expect(res.badges.map((b) => b.label)).toEqual([
      "⚠️ Thiếu slide",
      "💻 GitHub",
      "🌐 Demo (Streamlit)",
      "🖼️ 2 ảnh",
    ]);
  });

  it("không báo cảnh báo khi học viên dán link Drive vào ô GitHub/Demo tùy chọn mà vẫn ghi nhận Slide Canva", () => {
    const drive = "https://drive.google.com/drive/folders/1Z77Q4oKd";
    const res = auditSpckProject(
      {
        id: "p2",
        name: "Phân tích steam games",
        description: "8.000 game trên Steam.",
        features: ["Lọc dữ liệu", "Tạo chỉ số mới"],
        repo_url: drive,
        demo_url: drive,
        extra_notes: "https://canva.link/ggqzg2dhimgb3np",
        image_urls: ["https://i.ibb.co/1.png"],
      },
      12
    );

    expect(res.slideStatus).toBe("present");
    expect(res.repoStatus).toBe("wrong_drive");
    expect(res.duplicateRepoDemo).toBe(true);
    expect(res.badges.map((b) => b.label)).toEqual([
      "🎞️ Slide Canva",
      "📁 Drive",
      "🖼️ 1 ảnh",
    ]);
  });

  it("cảnh báo thiếu chức năng khi ô features trống nhưng vẫn nhận diện Slide Canva", () => {
    const res = auditSpckProject(
      {
        id: "p3",
        name: "Dự đoán nghỉ việc nhân viên",
        description: "1.470 nhân viên.",
        features: [],
        extra_notes: "https://canva.link/lwxjzqmh6r27dvm",
        image_urls: ["https://i.ibb.co/1.png"],
      },
      12
    );

    expect(res.hasFeatures).toBe(false);
    expect(res.slideStatus).toBe("present");
    expect(res.badges.map((b) => b.label)).toContain("⚠️ Thiếu chức năng");
    expect(res.badges.map((b) => b.label)).toContain("🎞️ Slide Canva");
  });

  it("ghi nhận🌐 Web Slide khi học viên sáng tạo tự dựng trang web trình chiếu (coffee_slides.html)", () => {
    const res = auditSpckProject(
      {
        id: "p-coffee",
        name: "Phân tích Doanh thu Chuỗi Cửa hàng Cà phê",
        description: "Khảo sát 149.116 giao dịch tại 3 chi nhánh ở New York.",
        features: ["Làm sạch dữ liệu", "Phân tích khung giờ cao điểm"],
        repo_url: "https://github.com/corncard/sturdy-guacamole-cooffee",
        extra_notes:
          "https://corncard.github.io/sturdy-guacamole-cooffee/coffee_slides.html",
        image_urls: ["https://i.ibb.co/1.png"],
      },
      12
    );

    expect(res.slideStatus).toBe("present");
    expect(res.slidePlatform).toBe("Web Slide");
    expect(res.badges.map((b) => b.label)).toEqual([
      "🌐 Web Slide",
      "💻 GitHub",
      "🖼️ 1 ảnh",
    ]);
  });

  it("không nhắc thiếu slide sớm ở buổi 10", () => {
    const res = auditSpckProject(
      {
        id: "p4",
        name: "Dự án mới",
        description: "Đang chọn dữ liệu.",
        features: ["Khám phá dữ liệu"],
      },
      10
    );

    expect(res.badges.map((b) => b.label)).not.toContain("⚠️ Thiếu slide");
  });
});
