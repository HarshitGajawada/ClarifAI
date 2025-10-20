# ClarifAI Backend API

Express + TypeScript + Prisma backend for the ClarifAI Product Transparency Platform.

## Tech Stack

- **Express** - Web framework
- **TypeScript** - Type safety
- **Prisma ORM** - Database toolkit
- **PostgreSQL** - Database
- **JWT** - Authentication
- **Puppeteer** - PDF generation
- **Zod** - Runtime validation
- **Winston** - Logging

## Getting Started

### Prerequisites

- Node.js >= 18.0.0
- PostgreSQL database
- npm >= 9.0.0

### Installation

```bash
npm install
npx prisma generate
```

### Database Setup

```bash
# Run migrations
npx prisma migrate dev

# Seed database (optional)
npm run prisma:seed

# Open Prisma Studio
npm run prisma:studio
```

### Development

```bash
npm run dev
```

The API will be available at http://localhost:5000

### Build

```bash
npm run build
npm start
```

### Environment Variables

Create a `.env` file in the backend directory:

```env
DATABASE_URL=postgresql://clarifai_user:clarifai_pass@localhost:5432/clarifai_db
JWT_SECRET=your-super-secret-jwt-key
NODE_ENV=development
PORT=5000
AI_SERVICE_URL=http://localhost:8000
```

## Project Structure

```
backend/
├── src/
│   ├── controllers/     # Route controllers
│   ├── services/        # Business logic
│   ├── routes/          # API routes
│   ├── middleware/      # Express middleware
│   ├── utils/           # Utility functions
│   ├── types/           # TypeScript types
│   ├── config/          # Configuration
│   └── server.ts        # Entry point
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── seed.ts          # Database seeding
└── uploads/             # File uploads (PDFs)
```

## API Endpoints

### Products
- `POST /api/products` - Create product
- `GET /api/products/:id` - Get product by ID
- `GET /api/products` - List all products
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Questions
- `GET /api/questions/base` - Get base questions
- `POST /api/questions` - Create custom question

### AI
- `POST /api/ai/generate-questions` - Generate follow-up questions

### Reports
- `GET /api/reports/:id` - Get report
- `POST /api/reports/:id/pdf` - Generate PDF report
- `GET /api/reports/:id/download` - Download PDF

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

## Database Models

- **User** - User accounts with JWT authentication
- **Company** - Company information
- **Product** - Product submissions
- **Question** - Dynamic questions (base + AI-generated)
- **Answer** - User responses to questions
- **Report** - Generated transparency reports with PDF
