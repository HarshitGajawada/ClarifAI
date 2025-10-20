import json
import logging
from typing import List, Optional
from openai import AsyncOpenAI
from config import settings
from schemas import (
    GenerateQuestionsRequest,
    GenerateQuestionsResponse,
    GeneratedQuestion,
    GenerateReportRequest,
    GenerateReportResponse,
    QuestionType,
    Answer
)
from llm_prompts import (
    SYSTEM_PROMPT, 
    FEW_SHOT_EXAMPLES, 
    build_prompt,
    REPORT_SYSTEM_PROMPT,
    build_report_prompt
)

logger = logging.getLogger(__name__)


class AIService:
    """Service for generating AI-powered follow-up questions."""
    
    def __init__(self):
        self.client: Optional[AsyncOpenAI] = None
        if settings.openai_api_key:
            self.client = AsyncOpenAI(api_key=settings.openai_api_key)
            logger.info("OpenAI client initialized")
        else:
            logger.warning("No OpenAI API key found. Using mock mode.")
    
    async def generate_questions(
        self, 
        request: GenerateQuestionsRequest
    ) -> GenerateQuestionsResponse:
        """Generate follow-up questions based on product context and previous answers."""
        
        # Use mock if OpenAI is not configured or mock mode is enabled
        if not self.client or settings.enable_mock_mode:
            return self._generate_mock_questions(request)
        
        try:
            return await self._generate_openai_questions(request)
        except Exception as e:
            logger.error(f"Error generating questions with OpenAI: {e}")
            logger.info("Falling back to mock questions")
            return self._generate_mock_questions(request)
    
    async def _generate_openai_questions(
        self, 
        request: GenerateQuestionsRequest
    ) -> GenerateQuestionsResponse:
        """Generate questions using OpenAI API."""
        
        # Build prompt
        answers_text = "\n".join([
            f"- {a.question_text} → {a.value}"
            for a in request.answers_so_far
        ]) if request.answers_so_far else "No previous answers yet."
        
        prompt = build_prompt(
            product_name=request.product_context.name,
            product_category=request.product_context.category,
            product_description=request.product_context.description or "",
            answers_history=answers_text,
            step_number=request.step_number,
            max_questions=request.max_questions
        )
        
        # Call OpenAI API
        response = await self.client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT + "\n\n" + FEW_SHOT_EXAMPLES},
                {"role": "user", "content": prompt}
            ],
            temperature=settings.openai_temperature,
            max_tokens=settings.openai_max_tokens,
            response_format={"type": "json_object"}
        )
        
        # Parse response
        content = response.choices[0].message.content
        data = json.loads(content)
        
        # Validate and construct response
        questions = [
            GeneratedQuestion(
                id=q.get("id", f"q{request.step_number}_{i+1}"),
                text=q["text"],
                type=QuestionType(q["type"]),
                required=q.get("required", True),
                options=q.get("options"),
                placeholder=q.get("placeholder"),
                help_text=q.get("help_text"),
                metadata=q.get("metadata")
            )
            for i, q in enumerate(data.get("follow_up_questions", []))
        ]
        
        return GenerateQuestionsResponse(
            follow_up_questions=questions[:request.max_questions],
            intent_tags=data.get("intent_tags", []),
            confidence=data.get("confidence", 0.8),
            reasoning=data.get("reasoning"),
            is_mock=False
        )
    
    def _generate_mock_questions(
        self, 
        request: GenerateQuestionsRequest
    ) -> GenerateQuestionsResponse:
        """Generate mock questions using rule-based logic."""
        
        category = request.product_context.category.lower()
        step = request.step_number
        
        # Rule-based question generation based on category
        questions: List[GeneratedQuestion] = []
        
        if category in ["food", "beverage", "nutrition"]:
            questions = self._get_food_questions(step, request.max_questions)
        elif category in ["skincare", "cosmetics", "beauty"]:
            questions = self._get_skincare_questions(step, request.max_questions)
        elif category in ["clothing", "apparel", "fashion"]:
            questions = self._get_clothing_questions(step, request.max_questions)
        elif category in ["electronics", "technology"]:
            questions = self._get_electronics_questions(step, request.max_questions)
        else:
            questions = self._get_generic_questions(step, request.max_questions)
        
        return GenerateQuestionsResponse(
            follow_up_questions=questions[:request.max_questions],
            intent_tags=self._get_intent_tags(category),
            confidence=0.85,
            reasoning=f"Mock questions generated for {category} category at step {step}",
            is_mock=True
        )
    
    def _get_food_questions(self, step: int, max_q: int) -> List[GeneratedQuestion]:
        """Mock food-related questions."""
        all_questions = [
            GeneratedQuestion(
                id=f"q{step}_1",
                text="Does this product contain any artificial preservatives?",
                type=QuestionType.BOOLEAN,
                required=True,
                help_text="This includes additives like BHA, BHT, sodium benzoate, etc."
            ),
            GeneratedQuestion(
                id=f"q{step}_2",
                text="What percentage of ingredients are organic?",
                type=QuestionType.NUMBER,
                required=True,
                placeholder="Enter 0-100",
                help_text="Percentage of ingredients that are certified organic"
            ),
            GeneratedQuestion(
                id=f"q{step}_3",
                text="What is your product's sugar content per serving?",
                type=QuestionType.NUMBER,
                required=True,
                placeholder="Grams of sugar",
                help_text="Total sugar content in grams"
            ),
        ]
        return all_questions[:max_q]
    
    def _get_skincare_questions(self, step: int, max_q: int) -> List[GeneratedQuestion]:
        """Mock skincare-related questions."""
        all_questions = [
            GeneratedQuestion(
                id=f"q{step}_1",
                text="Has your product been dermatologically tested?",
                type=QuestionType.BOOLEAN,
                required=True,
                help_text="Testing by qualified dermatologists or labs"
            ),
            GeneratedQuestion(
                id=f"q{step}_2",
                text="Which harmful chemicals are NOT present in your product?",
                type=QuestionType.MULTISELECT,
                required=True,
                options=["Parabens", "Sulfates", "Phthalates", "Synthetic Fragrances", "Formaldehyde"],
                help_text="Select all that apply"
            ),
            GeneratedQuestion(
                id=f"q{step}_3",
                text="Is your packaging recyclable?",
                type=QuestionType.SELECT,
                required=True,
                options=["Fully recyclable", "Partially recyclable", "Not recyclable", "Biodegradable"],
            ),
        ]
        return all_questions[:max_q]
    
    def _get_clothing_questions(self, step: int, max_q: int) -> List[GeneratedQuestion]:
        """Mock clothing-related questions."""
        all_questions = [
            GeneratedQuestion(
                id=f"q{step}_1",
                text="What materials is this product made from?",
                type=QuestionType.MULTISELECT,
                required=True,
                options=["Cotton", "Polyester", "Wool", "Silk", "Recycled materials", "Other"],
            ),
            GeneratedQuestion(
                id=f"q{step}_2",
                text="Are workers in your supply chain paid fair wages?",
                type=QuestionType.BOOLEAN,
                required=True,
                help_text="Fair wages as defined by local labor laws and living wage standards"
            ),
            GeneratedQuestion(
                id=f"q{step}_3",
                text="Do you have third-party ethical certifications?",
                type=QuestionType.SELECT,
                required=False,
                options=["Fair Trade", "GOTS", "OEKO-TEX", "B Corp", "None"],
            ),
        ]
        return all_questions[:max_q]
    
    def _get_electronics_questions(self, step: int, max_q: int) -> List[GeneratedQuestion]:
        """Mock electronics-related questions."""
        all_questions = [
            GeneratedQuestion(
                id=f"q{step}_1",
                text="What is the expected product lifespan?",
                type=QuestionType.NUMBER,
                required=True,
                placeholder="Years",
                help_text="Expected duration before product needs replacement"
            ),
            GeneratedQuestion(
                id=f"q{step}_2",
                text="Is this product repairable by the user or third parties?",
                type=QuestionType.BOOLEAN,
                required=True,
                help_text="Can users access parts and repair documentation?"
            ),
            GeneratedQuestion(
                id=f"q{step}_3",
                text="What is your e-waste recycling program?",
                type=QuestionType.TEXTAREA,
                required=False,
                placeholder="Describe your take-back or recycling program",
            ),
        ]
        return all_questions[:max_q]
    
    def _get_generic_questions(self, step: int, max_q: int) -> List[GeneratedQuestion]:
        """Generic questions for uncategorized products."""
        all_questions = [
            GeneratedQuestion(
                id=f"q{step}_1",
                text="Does your product have any third-party certifications?",
                type=QuestionType.TEXTAREA,
                required=False,
                placeholder="List any certifications (e.g., ISO, organic, fair trade)",
            ),
            GeneratedQuestion(
                id=f"q{step}_2",
                text="What is your company's environmental impact score?",
                type=QuestionType.NUMBER,
                required=False,
                placeholder="1-10 scale",
                help_text="Self-assessed environmental impact (1=minimal, 10=significant)"
            ),
            GeneratedQuestion(
                id=f"q{step}_3",
                text="Is your supply chain transparent and traceable?",
                type=QuestionType.BOOLEAN,
                required=True,
                help_text="Can you trace materials from source to final product?"
            ),
        ]
        return all_questions[:max_q]
    
    def _get_intent_tags(self, category: str) -> List[str]:
        """Get relevant intent tags based on category."""
        base_tags = ["transparency", "safety"]
        
        category_tags = {
            "food": ["nutrition", "ingredient-safety", "organic"],
            "skincare": ["dermatology", "chemical-free", "sustainability"],
            "clothing": ["ethical-labor", "sustainable-materials", "certifications"],
            "electronics": ["durability", "repairability", "e-waste"],
        }
        
        for key, tags in category_tags.items():
            if key in category.lower():
                return base_tags + tags
        
        return base_tags + ["general-compliance"]
    
    async def generate_report(
        self,
        request: GenerateReportRequest
    ) -> GenerateReportResponse:
        """Generate a transparency report based on product answers."""
        
        # Use mock if OpenAI is not configured or mock mode is enabled
        if not self.client or settings.enable_mock_mode:
            return self._generate_mock_report(request)
        
        try:
            return await self._generate_openai_report(request)
        except Exception as e:
            logger.error(f"Error generating report with OpenAI: {e}")
            logger.info("Falling back to mock report")
            return self._generate_mock_report(request)
    
    async def _generate_openai_report(
        self,
        request: GenerateReportRequest
    ) -> GenerateReportResponse:
        """Generate report using OpenAI API."""
        
        prompt = build_report_prompt(
            product_name=request.product.name,
            product_category=request.product.category,
            product_description=request.product.description or "",
            company_name=request.company.name,
            answers=request.answers
        )
        
        # Call OpenAI API
        response = await self.client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": REPORT_SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=2000,
            response_format={"type": "json_object"}
        )
        
        # Parse response
        content = response.choices[0].message.content
        data = json.loads(content)
        
        return GenerateReportResponse(
            report=data.get("report", ""),
            score=data.get("score", 70.0),
            insights=data.get("insights", []),
            strengths=data.get("strengths", []),
            weaknesses=data.get("weaknesses", []),
            recommendations=data.get("recommendations", []),
            is_mock=False
        )
    
    def _generate_mock_report(
        self,
        request: GenerateReportRequest
    ) -> GenerateReportResponse:
        """Generate a mock report using template."""
        
        # Calculate basic score based on number of answers
        answer_count = len(request.answers)
        base_score = min(answer_count * 3, 100)
        
        # Build report content
        report = f"# Product Transparency Report\n\n"
        report += f"## {request.product.name}\n\n"
        report += f"**Company:** {request.company.name}\n"
        report += f"**Category:** {request.product.category}\n"
        
        if request.product.description:
            report += f"**Description:** {request.product.description}\n"
        
        report += f"\n**Transparency Score:** {base_score}/100\n\n"
        report += "---\n\n"
        
        # Group answers by category
        report += "## Questionnaire Responses\n\n"
        
        categories = {}
        for answer in request.answers:
            category = answer.category or "General"
            if category not in categories:
                categories[category] = []
            categories[category].append(answer)
        
        for category, answers in categories.items():
            report += f"### {category.title()}\n\n"
            for ans in answers:
                report += f"**{ans.question}**\n"
                report += f"{ans.answer}\n\n"
        
        # Generate mock insights
        insights = [
            f"{request.product.name} has provided transparency information across {len(categories)} categories",
            f"Company {request.company.name} demonstrates commitment to transparency by answering {answer_count} questions",
        ]
        
        strengths = [
            "Willingness to share product information",
            f"Responses provided for {answer_count} transparency questions"
        ]
        
        weaknesses = [
            "Additional third-party certifications could strengthen claims",
            "More detailed supply chain information would improve transparency"
        ]
        
        recommendations = [
            "Consider obtaining third-party certifications for key claims",
            "Provide more detailed documentation of sourcing and manufacturing processes",
            "Include independent lab test results where applicable"
        ]
        
        return GenerateReportResponse(
            report=report,
            score=float(base_score),
            insights=insights,
            strengths=strengths,
            weaknesses=weaknesses,
            recommendations=recommendations,
            is_mock=True
        )


# Global instance
ai_service = AIService()
