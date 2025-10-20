# ClarifAI - Free Deployment Guide

## 🎯 Overview

Deploy your entire ClarifAI stack for **FREE** using these platforms:

| Service | Platform | Cost | Limits |
|---------|----------|------|--------|
| Frontend | **Vercel** | Free | Unlimited bandwidth |
| Backend | **Render** | Free | 750 hrs/month |
| AI Service | **Render** | Free | 750 hrs/month |
| Database | **Neon** | Free | 0.5GB storage |
| Alternative DB | **Supabase** | Free | 500MB + 2GB bandwidth |

**Total Cost: $0/month** 🎉

---

## 🚀 Quick Deployment (30 minutes)

### Step 1: Database Setup (5 min)

#### Option A: Neon (Recommended)

1. Go to https://neon.tech
2. Sign up with GitHub
3. Create new project: "clarifai-db"
4. Copy the connection string:
   ```
   postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/clarifai?sslmode=require
   ```
5. Save this as `DATABASE_URL`

#### Option B: Supabase

1. Go to https://supabase.com
2. Create new project: "clarifai"
3. Go to Settings → Database
4. Copy "Connection string" (URI)
5. Save this as `DATABASE_URL`

---

### Step 2: Backend Deployment - Render (10 min)

1. **Push to GitHub**:
   ```bash
   cd /Users/harshitgajawada/Downloads/React/ClarifAI
   git add .
   git commit -m "Backend ready for deployment"
   git push origin main
   ```

2. **Create Render Account**:
   - Go to https://render.com
   - Sign up with GitHub

3. **Deploy Backend**:
   - Click "New +" → "Web Service"
   - Connect your GitHub repo
   - Configure:
     ```
     Name: clarifai-backend
     Root Directory: backend
     Environment: Node
     Build Command: npm install && npx prisma generate && npm run build
     Start Command: npx prisma migrate deploy && node dist/server.js
     ```

4. **Environment Variables** (Add in Render dashboard):
   ```bash
   NODE_ENV=production
   PORT=5500
   DATABASE_URL=<your-neon-connection-string>
   JWT_SECRET=<generate-with: openssl rand -base64 64>
   AI_SERVICE_URL=https://clarifai-ai-service.onrender.com
   ```

5. **Wait for deployment** (~5 minutes)
6. **Copy the URL**: `https://clarifai-backend.onrender.com`

---

### Step 3: AI Service Deployment - Render (10 min)

1. **Deploy AI Service**:
   - Click "New +" → "Web Service"
   - Same GitHub repo
   - Configure:
     ```
     Name: clarifai-ai-service
     Root Directory: ai-service
     Environment: Python 3
     Build Command: pip install -r requirements.txt
     Start Command: uvicorn main:app --host 0.0.0.0 --port $PORT --workers 2
     ```

2. **Environment Variables**:
   ```bash
   OPENAI_API_KEY=<your-openai-key>
   OPENAI_MODEL=gpt-4o-mini
   ENVIRONMENT=production
   ENABLE_MOCK_MODE=false
   ```

3. **Wait for deployment** (~3 minutes)
4. **Copy the URL**: `https://clarifai-ai-service.onrender.com`
5. **Update Backend**: Go back to backend settings, update `AI_SERVICE_URL`

---

### Step 4: Frontend Deployment - Vercel (5 min)

1. **Update Frontend Environment**:
   
   Create `frontend/.env.production`:
   ```bash
   VITE_API_BASE_URL=https://clarifai-backend.onrender.com/api
   ```

2. **Deploy to Vercel**:
   - Go to https://vercel.com
   - Sign up with GitHub
   - Click "Add New" → "Project"
   - Import your GitHub repo
   - Configure:
     ```
     Framework Preset: Vite
     Root Directory: frontend
     Build Command: npm run build
     Output Directory: dist
     Install Command: npm install
     ```

3. **Environment Variables** (Add in Vercel):
   ```bash
   VITE_API_BASE_URL=https://clarifai-backend.onrender.com/api
   VITE_APP_NAME=ClarifAI
   VITE_APP_TAGLINE=Product Transparency Platform
   ```

4. **Deploy** (takes ~2 minutes)
5. **Get your URL**: `https://clarifai-xxx.vercel.app`

---

## 🔧 Required Configuration Changes

### 1. Update Backend for Render

Create `backend/package.json` script:

```json
{
  "scripts": {
    "start": "node dist/server.js",
    "build": "tsc",
    "deploy": "npx prisma migrate deploy && npm start"
  }
}
```

### 2. Update AI Service for Render

**File: `ai-service/main.py`** (end of file):

```python
if __name__ == "__main__":
    import uvicorn
    import os
    
    port = int(os.getenv("PORT", 8001))
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        workers=2
    )
```

### 3. Update CORS for Production

**Backend:** `backend/src/server.ts`:

```typescript
const corsOptions = {
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    process.env.FRONTEND_URL || 'https://clarifai-xxx.vercel.app',
    /\.vercel\.app$/  // Allow all Vercel preview deployments
  ],
  credentials: true
};
```

**AI Service:** `ai-service/config.py`:

```python
allowed_origins: List[str] = [
    "http://localhost:5173",
    "http://localhost:5500",
    os.getenv("FRONTEND_URL", "https://clarifai-xxx.vercel.app"),
    os.getenv("BACKEND_URL", "https://clarifai-backend.onrender.com")
]
```

---

## 📝 Complete Environment Variables Reference

### Backend (Render)
```bash
NODE_ENV=production
PORT=5500
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require
JWT_SECRET=your-64-char-secret
JWT_EXPIRES_IN=7d
AI_SERVICE_URL=https://clarifai-ai-service.onrender.com
FRONTEND_URL=https://clarifai-xxx.vercel.app
```

### AI Service (Render)
```bash
OPENAI_API_KEY=sk-your-key
OPENAI_MODEL=gpt-4o-mini
OPENAI_MAX_TOKENS=500
OPENAI_TEMPERATURE=0.7
ENVIRONMENT=production
ENABLE_MOCK_MODE=false
MAX_QUESTIONS_PER_REQUEST=5
BACKEND_URL=https://clarifai-backend.onrender.com
FRONTEND_URL=https://clarifai-xxx.vercel.app
```

### Frontend (Vercel)
```bash
VITE_API_BASE_URL=https://clarifai-backend.onrender.com/api
VITE_APP_NAME=ClarifAI
VITE_APP_TAGLINE=Product Transparency Platform
```

---

## ⚠️ Free Tier Limitations & Solutions

### Render Free Tier
**Limitation:** Services spin down after 15 min of inactivity  
**Impact:** First request after idle takes 30-60 seconds  
**Solution:** 
- Use a free uptime monitor (UptimeRobot) to ping every 14 minutes
- Or accept the cold start delay (fine for demos)

**Setup UptimeRobot:**
1. Go to https://uptimerobot.com
2. Add monitors for:
   - Backend: `https://clarifai-backend.onrender.com/health`
   - AI Service: `https://clarifai-ai-service.onrender.com/health`
3. Set interval: 14 minutes

### Database (Neon/Supabase)
**Limitation:** 
- Neon: 0.5GB storage
- Supabase: 500MB storage
**Solution:** Plenty for MVP (can handle ~50,000 products)

### Vercel
**Limitation:** 100GB bandwidth/month  
**Solution:** More than enough for thousands of users

---

## 🚨 Important: Production-Ready Changes

### 1. Add Health Endpoint to Backend

**File: `backend/src/server.ts`**:

```typescript
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: prisma ? 'connected' : 'disconnected'
  });
});
```

### 2. Update AI Service Port Handling

**File: `ai-service/config.py`**:

```python
import os

class Settings(BaseSettings):
    # ... existing settings ...
    
    @property
    def port(self) -> int:
        return int(os.getenv("PORT", 8001))
```

### 3. Handle Render's $PORT Variable

Render automatically sets `PORT` environment variable. Make sure your services use it:

**Backend:** Already uses `process.env.PORT`  
**AI Service:** Use `os.getenv("PORT", 8001)`

---

## 🎯 Deployment Workflow

### Initial Deployment
```bash
# 1. Commit all changes
git add .
git commit -m "Ready for production"
git push origin main

# 2. Deploy on Render (backend + AI service)
# - They auto-deploy from GitHub

# 3. Deploy on Vercel (frontend)
# - Auto-deploys from GitHub

# 4. Test
curl https://clarifai-backend.onrender.com/health
curl https://clarifai-ai-service.onrender.com/health
open https://clarifai-xxx.vercel.app
```

### Updates
```bash
# Just push to GitHub - auto-deploys!
git add .
git commit -m "Update feature"
git push origin main
```

---

## 🔍 Testing Your Deployment

### 1. Health Checks
```bash
# Backend
curl https://clarifai-backend.onrender.com/health

# AI Service
curl https://clarifai-ai-service.onrender.com/health
```

### 2. Authentication Test
```bash
# Register
curl -X POST https://clarifai-backend.onrender.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }'

# Login
curl -X POST https://clarifai-backend.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 3. AI Service Test
```bash
curl -X POST https://clarifai-ai-service.onrender.com/generate-questions \
  -H "Content-Type: application/json" \
  -d '{
    "product_context": {
      "name": "Test Product",
      "category": "Electronics",
      "description": "A test",
      "company": "TestCo"
    },
    "answers_so_far": [],
    "step_number": 1,
    "max_questions": 3
  }'
```

---

## 💰 Cost Breakdown

| Service | Free Tier | Paid Tier | When to Upgrade |
|---------|-----------|-----------|-----------------|
| **Vercel** | Unlimited | $20/mo | Need team features |
| **Render** | 750 hrs/mo | $7/mo | Need 24/7 uptime |
| **Neon** | 0.5GB | $19/mo | >50k records |
| **Supabase** | 500MB | $25/mo | >100k records |

**You can run FREE until you have paying customers!** 🎉

---

## 🚀 Alternative Free Platforms

### Frontend
- ✅ **Vercel** (Recommended) - Best DX, auto-scaling
- ✅ **Netlify** - Similar to Vercel
- ✅ **Cloudflare Pages** - Fast CDN
- ✅ **GitHub Pages** - Simple static hosting

### Backend + AI Service
- ✅ **Render** (Recommended) - Best free tier
- ✅ **Railway** - $5 free credit/month
- ✅ **Fly.io** - 3 shared VMs free
- ✅ **Cyclic** - Serverless, unlimited requests

### Database
- ✅ **Neon** (Recommended) - PostgreSQL, best free tier
- ✅ **Supabase** - PostgreSQL + extras
- ✅ **PlanetScale** - MySQL, good free tier
- ✅ **MongoDB Atlas** - NoSQL, 512MB free

---

## 📊 Expected Performance

On free tiers:
- **Cold start:** 30-60 seconds (first request after idle)
- **Warm requests:** 200-500ms response time
- **Concurrent users:** 50-100 easily handled
- **Database:** Sub-100ms query times
- **AI generation:** 2-5 seconds (OpenAI latency)

**Good enough for MVP and early users!** ✨

---

## 🎓 Pro Tips

1. **Use UptimeRobot** to prevent cold starts (ping every 14 min)
2. **Enable caching** in backend for frequently accessed data
3. **Optimize images** before uploading to reduce bandwidth
4. **Use Vercel Analytics** (free) to track usage
5. **Set up Sentry** (free tier) for error tracking
6. **Monitor OpenAI costs** - can add up quickly

---

## 🆙 Upgrade Path (When You Grow)

### Stage 1: Free Tier (0-100 users)
- Current setup works perfectly
- $0/month

### Stage 2: Paid Render (100-1000 users)
- Upgrade Render to $7/mo per service
- No cold starts, better performance
- $14/month total

### Stage 3: Managed Services (1000+ users)
- Vercel Pro: $20/mo
- Render Standard: $14/mo (2 services)
- Neon Scale: $19/mo
- **Total: ~$53/month**

### Stage 4: Dedicated Infrastructure (10k+ users)
- AWS/GCP with auto-scaling
- Dedicated database
- CDN for assets
- **Total: $200-500/month**

---

## ✅ Deployment Checklist

- [ ] Database created (Neon/Supabase)
- [ ] Backend deployed to Render
- [ ] AI Service deployed to Render
- [ ] Frontend deployed to Vercel
- [ ] Environment variables set
- [ ] CORS configured for production URLs
- [ ] Health checks working
- [ ] Authentication tested
- [ ] AI generation tested
- [ ] (Optional) UptimeRobot configured
- [ ] Custom domain configured (if needed)

---

## 🎉 You're Done!

Your app is now live at:
- **Frontend:** https://clarifai-xxx.vercel.app
- **Backend:** https://clarifai-backend.onrender.com
- **AI Service:** https://clarifai-ai-service.onrender.com

**Total time:** ~30 minutes  
**Total cost:** $0/month  
**Capacity:** Perfect for MVP and early users

---

## 📞 Support

If you hit issues:
1. Check service logs in Render dashboard
2. Check build logs in Vercel dashboard
3. Test health endpoints
4. Verify environment variables
5. Check CORS configuration

**Need help?** All platforms have excellent documentation and community support!

---

**Happy deploying! 🚀**
