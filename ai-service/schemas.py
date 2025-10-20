from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from enum import Enum


class QuestionType(str, Enum):
    """Type of question to generate."""
    TEXT = "text"
    NUMBER = "number"
    BOOLEAN = "boolean"
    SELECT = "select"
    MULTISELECT = "multiselect"
    DATE = "date"
    TEXTAREA = "textarea"


class Answer(BaseModel):
    """User's answer to a question."""
    question_id: str
    question_text: str
    value: str
    

class ProductContext(BaseModel):
    """Context about the product being evaluated."""
    name: str
    category: str
    description: Optional[str] = None
    company: Optional[str] = None


class GenerateQuestionsRequest(BaseModel):
    """Request to generate follow-up questions."""
    product_context: ProductContext
    answers_so_far: List[Answer] = Field(default_factory=list)
    last_question: Optional[str] = None
    step_number: int = 1
    max_questions: int = Field(default=3, le=5)
    
    class Config:
        json_schema_extra = {
            "example": {
                "product_context": {
                    "name": "Organic Face Cream",
                    "category": "Skincare",
                    "description": "Natural moisturizer for sensitive skin"
                },
                "answers_so_far": [
                    {
                        "question_id": "q1",
                        "question_text": "Are all ingredients organic?",
                        "value": "yes"
                    }
                ],
                "last_question": "Are all ingredients organic?",
                "step_number": 2,
                "max_questions": 3
            }
        }


class GeneratedQuestion(BaseModel):
    """A single generated question."""
    id: str
    text: str
    type: QuestionType
    required: bool = True
    options: Optional[List[str]] = None
    placeholder: Optional[str] = None
    help_text: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None


class GenerateQuestionsResponse(BaseModel):
    """Response with generated follow-up questions."""
    follow_up_questions: List[GeneratedQuestion]
    intent_tags: List[str] = Field(default_factory=list)
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    reasoning: Optional[str] = None
    is_mock: bool = False
    
    class Config:
        json_schema_extra = {
            "example": {
                "follow_up_questions": [
                    {
                        "id": "q2",
                        "text": "What percentage of ingredients are certified organic?",
                        "type": "number",
                        "required": True,
                        "help_text": "Enter a value between 0-100"
                    },
                    {
                        "id": "q3",
                        "text": "Is the packaging recyclable or biodegradable?",
                        "type": "boolean",
                        "required": True
                    }
                ],
                "intent_tags": ["sustainability", "ingredient-safety"],
                "confidence": 0.92,
                "is_mock": False
            }
        }


class HealthCheckResponse(BaseModel):
    """Health check response."""
    status: str
    version: str
    environment: str
    openai_configured: bool
    mock_mode: bool


# Report Generation Schemas
class ReportAnswer(BaseModel):
    """Answer for report generation."""
    question: str
    category: Optional[str] = None
    answer: str


class ReportProduct(BaseModel):
    """Product info for report generation."""
    name: str
    description: Optional[str] = None
    category: str


class ReportCompany(BaseModel):
    """Company info for report generation."""
    name: str
    website: Optional[str] = None


class GenerateReportRequest(BaseModel):
    """Request to generate a transparency report."""
    product: ReportProduct
    company: ReportCompany
    answers: List[ReportAnswer]
    scraped_data: Optional[Dict[str, Any]] = None
    
    class Config:
        json_schema_extra = {
            "example": {
                "product": {
                    "name": "Organic Face Cream",
                    "description": "Natural moisturizer",
                    "category": "Skincare"
                },
                "company": {
                    "name": "GreenTech Solutions",
                    "website": "https://greentech.com"
                },
                "answers": [
                    {
                        "question": "Are all ingredients organic?",
                        "category": "ingredients",
                        "answer": "Yes"
                    }
                ]
            }
        }


class GenerateReportResponse(BaseModel):
    """Response with generated report."""
    report: str
    score: float = Field(ge=0.0, le=100.0)
    insights: List[str] = Field(default_factory=list)
    strengths: List[str] = Field(default_factory=list)
    weaknesses: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)
    is_mock: bool = False
