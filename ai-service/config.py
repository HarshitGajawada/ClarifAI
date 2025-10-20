from pydantic_settings import BaseSettings
from typing import Optional, List
import os


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # OpenAI Configuration
    openai_api_key: Optional[str] = None
    openai_model: str = "gpt-4o-mini"
    openai_max_tokens: int = 500
    openai_temperature: float = 0.7
    
    # Application Configuration
    environment: str = "development"
    app_name: str = "ClarifAI AI Service"
    version: str = "1.0.0"
    
    # CORS Configuration  
    allowed_origins: List[str] = [
        "http://localhost:5173",
        "http://localhost:5500",
        "http://localhost:3000"
    ]
    
    # API Configuration
    max_questions_per_request: int = 5
    enable_mock_mode: bool = False  # Disabled by default
    
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        # Add production URLs from environment
        frontend_url = os.getenv("FRONTEND_URL")
        backend_url = os.getenv("BACKEND_URL")
        
        if frontend_url and frontend_url not in self.allowed_origins:
            self.allowed_origins.append(frontend_url)
        if backend_url and backend_url not in self.allowed_origins:
            self.allowed_origins.append(backend_url)
        
        # Allow all Vercel and Render deployments
        self.allowed_origins.extend([
            "https://*.vercel.app",
            "https://*.onrender.com"
        ])
    
    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
