"""Test cho endpoint sinh câu hỏi trắc nghiệm Đấu trường 3D (/generate-classroom-quiz)."""

import pytest
from fastapi.testclient import TestClient

from app import prompts
from app.config import get_settings
from app.main import app


@pytest.fixture(autouse=True)
def fake_env(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("GEMINI_API_KEY", "fake")
    monkeypatch.setenv("AI_SERVICE_API_KEY", "test-key")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_build_classroom_quiz_prompt_includes_topics_and_rules() -> None:
    prompt = prompts.build_classroom_quiz_prompt(
        course_name="Lập trình Web",
        course_code="JSA",
        class_code="JSA01",
        recent_topics=["Buổi 4: Flexbox và Grid", "Buổi 5: DOM Event click"],
        topic_hint="Ôn tập Flexbox",
        count=5,
    )

    assert "ĐÚNG 5 câu hỏi" in prompt
    assert "Flexbox và Grid" in prompt
    assert "Ôn tập Flexbox" in prompt
    assert "KHÔNG dùng 'con'" in prompt


def test_generate_classroom_quiz_endpoint_returns_valid_questions(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def fake_generate_json(prompt, response_schema, api_key=None, provider=None):
        assert "JSA01" in prompt
        return {
            "questions": [
                {
                    "question": "Thuộc tính nào bật Flexbox trong CSS?",
                    "options": [
                        "display: flex",
                        "color: red",
                        "font-size: 16px",
                        "border: none",
                    ],
                    "correct_index": 0,
                    "explanation": "Em dùng display: flex để sắp xếp phần tử theo hàng hoặc cột.",
                }
            ]
        }

    monkeypatch.setattr("app.routes.projects.generate_json", fake_generate_json)

    client = TestClient(app)
    res = client.post(
        "/generate-classroom-quiz",
        headers={"X-API-Key": "test-key"},
        json={
            "course_name": "Lập trình Web",
            "course_code": "JSA",
            "class_code": "JSA01",
            "recent_topics": ["Buổi 4: Flexbox"],
            "count": 5,
        },
    )

    assert res.status_code == 200
    data = res.json()
    assert len(data["questions"]) == 1
    assert data["questions"][0]["correct_index"] == 0
    assert len(data["questions"][0]["options"]) == 4
