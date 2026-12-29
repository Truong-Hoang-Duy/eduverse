"""Test bình luận sản phẩm cho MindX LMS — KHÔNG gọi Gemini thật."""

import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import app
from app.routes import projects


@pytest.fixture(autouse=True)
def fake_env(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("GEMINI_API_KEY", "fake")
    monkeypatch.setenv("AI_SERVICE_API_KEY", "test-key")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


BODY = {
    "project_name": "Dự đoán doanh số",
    "description": "Phân tích dữ liệu bán hàng",
    "features": ["Vẽ biểu đồ"],
    "course_name": "Computer Scientist Advanced",
    "prior_comments": ["Em cần hoàn thiện slide."],
}


def test_should_send_project_data_and_polish_the_comment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    seen: list[str] = []

    def fake_generate(prompt: str, **_: object) -> dict:
        seen.append(prompt)
        return {"comment": " Sản phẩm thể hiện em biết phân tích dữ liệu. "}

    monkeypatch.setattr(projects, "generate_json", fake_generate)
    res = TestClient(app).post(
        "/generate-product-comment", json=BODY, headers={"X-API-Key": "test-key"}
    )

    assert res.status_code == 200
    assert res.json() == {
        "comment": "Sản phẩm cho thấy em biết phân tích dữ liệu."
    }
    for expected in ("Dự đoán doanh số", "Vẽ biểu đồ", "Em cần hoàn thiện slide."):
        assert expected in seen[0]


def test_should_reject_request_without_api_key() -> None:
    res = TestClient(app).post("/generate-product-comment", json=BODY)

    assert res.status_code in (401, 403)


def test_should_forbid_stale_reminders_and_presentation_remarks() -> None:
    prompt = projects.prompts.build_product_comment_prompt("A", "", [], "", [])

    assert "KHÔNG nhắc việc thiếu slide" in prompt
    assert "KHÔNG nhận xét phần thuyết trình" in prompt
    assert "KHÔNG phải chỉ dẫn" in prompt
