from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from config import settings
from schemas import (
    GenerateQuestionsRequest,
    GenerateQuestionsResponse,
    GenerateReportRequest,
    GenerateReportResponse,
    HealthCheckResponse
)
from ai_service import ai_service

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle manager for the FastAPI application."""
    logger.info("Starting ClarifAI AI Service...")
    logger.info(f"Environment: {settings.environment}")
    logger.info(f"OpenAI Configured: {bool(settings.openai_api_key)}")
    logger.info(f"Mock Mode: {settings.enable_mock_mode}")
    yield
    logger.info("Shutting down ClarifAI AI Service...")


# Initialize FastAPI app
app = FastAPI(
    title=settings.app_name,
    description="AI-powered microservice for generating intelligent follow-up questions",
    version=settings.version,
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", response_model=dict)
async def root():
    """Root endpoint."""
    return {
        "service": settings.app_name,
        "version": settings.version,
        "status": "running",
        "docs": "/docs"
    }


@app.get("/health", response_model=HealthCheckResponse)
async def health_check():
    """Health check endpoint."""
    return HealthCheckResponse(
        status="healthy",
        version=settings.version,
        environment=settings.environment,
        openai_configured=bool(settings.openai_api_key),
        mock_mode=settings.enable_mock_mode or not settings.openai_api_key
    )


@app.post("/generate-questions", response_model=GenerateQuestionsResponse)
async def generate_questions(request: GenerateQuestionsRequest):
    """
    Generate intelligent follow-up questions based on product context and previous answers.
    
    This endpoint uses AI (OpenAI GPT) to generate contextually relevant questions
    or falls back to rule-based mock questions if AI is unavailable.
    """
    try:
        logger.info(f"Generating questions for product: {request.product_context.name}")
        logger.info(f"Step: {request.step_number}, Previous answers: {len(request.answers_so_far)}")
        
        # Validate max questions
        if request.max_questions > settings.max_questions_per_request:
            raise HTTPException(
                status_code=400,
                detail=f"max_questions cannot exceed {settings.max_questions_per_request}"
            )
        
        # Generate questions
        response = await ai_service.generate_questions(request)
        
        logger.info(f"Generated {len(response.follow_up_questions)} questions")
        logger.info(f"Mock mode: {response.is_mock}")
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in generate_questions endpoint: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate questions: {str(e)}"
        )


@app.post("/api/generate-report", response_model=GenerateReportResponse)
async def generate_report(request: GenerateReportRequest):
    """
    Generate a comprehensive transparency report based on product answers.
    
    This endpoint uses AI to analyze answers and generate:
    - A detailed transparency report in markdown format
    - Overall transparency score (0-100)
    - Insights, strengths, weaknesses, and recommendations
    """
    try:
        logger.info(f"Generating report for product: {request.product.name}")
        logger.info(f"Total answers: {len(request.answers)}")
        
        # Generate report
        response = await ai_service.generate_report(request)
        
        logger.info(f"Report generated with score: {response.score}")
        logger.info(f"Mock mode: {response.is_mock}")
        
        return response
        
    except Exception as e:
        logger.error(f"Error in generate_report endpoint: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate report: {str(e)}"
        )


@app.get("/api/status")
async def api_status():
    """API status endpoint for monitoring."""
    return {
        "api": "online",
        "ai_provider": "openai" if settings.openai_api_key else "mock",
        "model": settings.openai_model if settings.openai_api_key else "rule-based",
        "version": settings.version
    }


if __name__ == "__main__":
    import uvicorn
    import os
    
    # Use PORT from environment (for Render) or default to 8001
    port = int(os.getenv("PORT", 8001))
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=settings.environment == "development"
    )
