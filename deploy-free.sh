#!/bin/bash

# ClarifAI - Free Platform Deployment Script
# Run this after setting up accounts on Vercel, Render, and Neon

echo "🚀 ClarifAI Free Deployment Setup"
echo "=================================="
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Run this script from the ClarifAI root directory"
    exit 1
fi

echo "📋 Pre-deployment Checklist:"
echo ""
echo "Have you completed these steps?"
echo "1. ✓ Created Neon database and copied connection string?"
echo "2. ✓ Created Render account and linked GitHub?"
echo "3. ✓ Created Vercel account and linked GitHub?"
echo "4. ✓ Have your OpenAI API key ready?"
echo ""
read -p "Press Enter to continue or Ctrl+C to exit..."

echo ""
echo "🔐 Let's collect your environment variables:"
echo ""

# Database URL
read -p "Enter your Neon DATABASE_URL: " DATABASE_URL
echo ""

# OpenAI Key
read -p "Enter your OPENAI_API_KEY: " OPENAI_API_KEY
echo ""

# Generate JWT Secret
echo "Generating JWT_SECRET..."
JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')
echo "✓ JWT_SECRET generated"
echo ""

# Create backend .env
echo "📝 Creating backend/.env..."
cat > backend/.env << EOF
NODE_ENV=production
PORT=5500
DATABASE_URL=$DATABASE_URL
JWT_SECRET=$JWT_SECRET
JWT_EXPIRES_IN=7d
AI_SERVICE_URL=https://clarifai-ai-service.onrender.com
FRONTEND_URL=https://clarifai-xxx.vercel.app
EOF
echo "✓ backend/.env created"
echo ""

# Create ai-service .env
echo "📝 Creating ai-service/.env..."
cat > ai-service/.env << EOF
OPENAI_API_KEY=$OPENAI_API_KEY
OPENAI_MODEL=gpt-4o-mini
OPENAI_MAX_TOKENS=500
OPENAI_TEMPERATURE=0.7
ENVIRONMENT=production
ENABLE_MOCK_MODE=false
MAX_QUESTIONS_PER_REQUEST=5
EOF
echo "✓ ai-service/.env created"
echo ""

# Git setup
echo "📦 Preparing for deployment..."
git add .
git status
echo ""

read -p "Ready to commit and push? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]
then
    git commit -m "Production deployment configuration"
    git push origin main
    echo "✓ Pushed to GitHub"
else
    echo "⚠️  Skipped git push"
fi

echo ""
echo "🎉 Configuration complete!"
echo ""
echo "📋 Next Steps:"
echo ""
echo "1. Deploy Backend (Render):"
echo "   • Go to https://render.com/dashboard"
echo "   • Click 'New +' → 'Web Service'"
echo "   • Connect your repo"
echo "   • Root directory: backend"
echo "   • Build: npm install && npx prisma generate && npm run build"
echo "   • Start: npx prisma migrate deploy && node dist/server.js"
echo "   • Copy environment variables from backend/.env"
echo ""
echo "2. Deploy AI Service (Render):"
echo "   • Click 'New +' → 'Web Service'"
echo "   • Same repo, root directory: ai-service"
echo "   • Build: pip install -r requirements.txt"
echo "   • Start: uvicorn main:app --host 0.0.0.0 --port \$PORT --workers 2"
echo "   • Copy environment variables from ai-service/.env"
echo ""
echo "3. Deploy Frontend (Vercel):"
echo "   • Go to https://vercel.com/new"
echo "   • Import your repo"
echo "   • Root directory: frontend"
echo "   • Add env var: VITE_API_BASE_URL=https://clarifai-backend.onrender.com/api"
echo ""
echo "4. Update URLs:"
echo "   • Once deployed, update FRONTEND_URL in backend settings"
echo "   • Update backend URL in frontend settings if different"
echo ""
echo "🔗 Helpful Links:"
echo "   • Render: https://render.com/dashboard"
echo "   • Vercel: https://vercel.com/dashboard"
echo "   • Neon: https://console.neon.tech"
echo ""
echo "📚 Full guide: FREE_DEPLOYMENT_GUIDE.md"
echo ""
echo "Good luck! 🚀"
