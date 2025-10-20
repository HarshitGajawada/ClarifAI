# ClarifAI AI Service

FastAPI-based AI microservice for generating intelligent follow-up questions using OpenAI GPT or rule-based fallback.

## Tech Stack

- **FastAPI** - Modern Python web framework
- **OpenAI API** - GPT-4 for question generation
- **Pydantic** - Data validation
- **Uvicorn** - ASGI server

## Features

- 🤖 AI-powered question generation using OpenAI GPT
- 🔄 Automatic fallback to rule-based mock questions
- 📝 Context-aware follow-up questions
- 🎯 Category-specific question templates
- 🔒 Input validation with Pydantic
- 📊 Confidence scoring and intent tagging
- 🚀 Fast async API with FastAPI

## Getting Started

### Prerequisites

- Python >= 3.11
- pip

### Installation

```bash
pip install -r requirements.txt
```

### Configuration

Create a `.env` file:

```env
OPENAI_API_KEY=sk-your-key-here  # Optional - uses mock mode if not provided
OPENAI_MODEL=gpt-4
ENVIRONMENT=development
ENABLE_MOCK_MODE=true
```

### Running the Service

```bash
# Development with auto-reload
uvicorn main:app --reload --port 8000

# Production
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
```

The API will be available at http://localhost:8000

### API Documentation

Interactive API docs available at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### POST /generate-questions

Generate follow-up questions based on product context.

**Request:**
```json
{
  "product_context": {
    "name": "Organic Face Cream",
    "category": "Skincare",
    "description": "Natural moisturizer"
  },
  "answers_so_far": [
    {
      "question_id": "q1",
      "question_text": "Are all ingredients organic?",
      "value": "yes"
    }
  ],
  "step_number": 2,
  "max_questions": 3
}
```

**Response:**
```json
{
  "follow_up_questions": [
    {
      "id": "q2_1",
      "text": "What percentage of ingredients are certified organic?",
      "type": "number",
      "required": true,
      "help_text": "Enter 0-100"
    }
  ],
  "intent_tags": ["sustainability", "ingredient-safety"],
  "confidence": 0.92,
  "is_mock": false
}
```

### GET /health

Health check endpoint.

### GET /api/status

API status and configuration info.

## Mock Mode

When OpenAI API key is not provided or `ENABLE_MOCK_MODE=true`, the service automatically falls back to rule-based question generation:

- **Food/Beverage:** Nutrition, preservatives, organic content
- **Skincare/Beauty:** Dermatology testing, harmful chemicals, packaging
- **Clothing/Fashion:** Materials, fair labor, certifications
- **Electronics:** Lifespan, repairability, e-waste
- **Generic:** Certifications, environmental impact, supply chain

## Testing

```bash
# Run tests
pytest

# With coverage
pytest --cov=. --cov-report=html
```

## Deployment

### Render (Recommended - Free Tier)

1. Create new Web Service on Render
2. Connect your GitHub repo
3. Configure:
   - Root Directory: `ai-service`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT --workers 2`
4. Add environment variables (see .env.example)

See [FREE_DEPLOYMENT_GUIDE.md](../FREE_DEPLOYMENT_GUIDE.md) for detailed instructions.

## Architecture

```
ai-service/
├── main.py              # FastAPI application
├── config.py            # Configuration settings
├── schemas.py           # Pydantic models
├── ai_service.py        # Core AI logic
├── llm_prompts.py       # Prompt templates
├── requirements.txt     # Dependencies
└── .env.example        # Environment template
```

## Prompt Engineering

The service uses few-shot learning with:
- System prompt defining the AI's role
- Example question patterns for different categories
- Structured output format (JSON)
- Context from previous answers
- Category-specific intent tags
