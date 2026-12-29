from fastapi import APIRouter

from app import prompts
from app.llm import generate_json
from app.routes.reviews import polish_review_phrasing
from app.schemas import (
    GenerateClassroomQuizRequest,
    GenerateClassroomQuizResponse,
    ProductCommentRequest,
    ProductCommentResponse,
    SuggestCodeSnippetRequest,
    SuggestCodeSnippetResponse,
    SuggestFeaturesRequest,
    SuggestFeaturesResponse,
)

router = APIRouter()


@router.post("/generate-product-comment", response_model=ProductCommentResponse)
def generate_product_comment(body: ProductCommentRequest) -> ProductCommentResponse:
    prompt = prompts.build_product_comment_prompt(
        project_name=body.project_name,
        description=body.description,
        features=body.features,
        course_name=body.course_name,
        prior_comments=body.prior_comments,
    )
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {"comment": {"type": "string"}},
            "required": ["comment"],
        },
        api_key=body.api_key,
        provider=body.provider,
    )
    response = ProductCommentResponse(**data)
    return ProductCommentResponse(
        comment=polish_review_phrasing(response.comment).strip()
    )


@router.post("/suggest-features", response_model=SuggestFeaturesResponse)
def suggest_features(body: SuggestFeaturesRequest) -> SuggestFeaturesResponse:
    prompt = prompts.build_suggest_features_prompt(
        project_name=body.project_name,
        description=body.description,
        existing_features=body.existing_features,
        course_code=body.course_code,
        desired_difficulty=body.desired_difficulty,
    )
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {
                "suggestions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "name": {"type": "string"},
                            "description": {"type": "string"},
                            "difficulty": {
                                "type": "string",
                                "enum": ["easy", "medium", "hard"],
                            },
                        },
                        "required": ["name", "description", "difficulty"],
                    },
                }
            },
            "required": ["suggestions"],
        },
        api_key=body.api_key,
        provider=body.provider,
    )
    return SuggestFeaturesResponse(**data)


@router.post("/suggest-code-snippet", response_model=SuggestCodeSnippetResponse)
def suggest_code_snippet(
    body: SuggestCodeSnippetRequest,
) -> SuggestCodeSnippetResponse:
    prompt = prompts.build_suggest_code_snippet_prompt(
        code=body.code,
        teacher_hint=body.teacher_hint,
    )
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {
                "title": {"type": "string"},
                "usage_guide": {"type": "string"},
                "category": {
                    "type": "string",
                    "enum": [
                        "scratch",
                        "gamemaker",
                        "app",
                        "web",
                        "cs",
                    ],
                },
            },
            "required": ["title", "category"],
        },
        api_key=body.api_key,
        provider=body.provider,
    )
    return SuggestCodeSnippetResponse(**data)


@router.post("/generate-classroom-quiz", response_model=GenerateClassroomQuizResponse)
def generate_classroom_quiz(
    body: GenerateClassroomQuizRequest,
) -> GenerateClassroomQuizResponse:
    prompt = prompts.build_classroom_quiz_prompt(
        course_name=body.course_name,
        course_code=body.course_code,
        class_code=body.class_code,
        recent_topics=body.recent_topics,
        topic_hint=body.topic_hint,
        count=body.count,
    )
    data = generate_json(
        prompt,
        response_schema={
            "type": "object",
            "properties": {
                "questions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "question": {"type": "string"},
                            "options": {
                                "type": "array",
                                "items": {"type": "string"},
                            },
                            "correct_index": {"type": "integer"},
                            "explanation": {"type": "string"},
                        },
                        "required": [
                            "question",
                            "options",
                            "correct_index",
                            "explanation",
                        ],
                    },
                }
            },
            "required": ["questions"],
        },
        api_key=body.api_key,
        provider=body.provider,
    )
    raw_items = data.get("questions") if isinstance(data, dict) else []
    cleaned = []
    for item in raw_items or []:
        if not isinstance(item, dict):
            continue
        opts = [str(o).strip() for o in (item.get("options") or []) if str(o).strip()]
        if len(opts) < 4:
            continue
        idx = int(item.get("correct_index", 0))
        if idx < 0 or idx > 3:
            idx = 0
        cleaned.append(
            {
                "question": str(item.get("question", "")).strip(),
                "options": opts[:4],
                "correct_index": idx,
                "explanation": str(item.get("explanation", "")).strip(),
            }
        )
    return GenerateClassroomQuizResponse(questions=cleaned[: body.count])


