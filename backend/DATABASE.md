# Database Schema & Migration Guide

Complete guide for working with the ClarifAI database using Prisma.

## 📋 Table of Contents

1. [Schema Overview](#schema-overview)
2. [Database Models](#database-models)
3. [Running Migrations](#running-migrations)
4. [Seeding Data](#seeding-data)
5. [Common Operations](#common-operations)
6. [Best Practices](#best-practices)

---

## 📊 Schema Overview

The ClarifAI database consists of 6 main models:

```
User ──────┐
           │
Company ───┴──▶ Product ──▶ Question ──▶ Answer
                    │
                    └──────▶ Report
```

### Key Relationships

- **User** belongs to **Company** (optional)
- **Company** has many **Products** and **Users**
- **Product** belongs to **Company** (optional)
- **Product** has many **Questions** and **Answers**
- **Product** has one **Report**
- **Question** has many **Answers**
- **Answer** belongs to **Question** and **Product**

---

## 🗄️ Database Models

### 1. User Model

Manages user authentication and authorization.

```prisma
model User {
  id        String    @id @default(uuid())
  email     String    @unique
  password  String    // Hashed with bcrypt
  name      String?
  role      UserRole  @default(USER)
  company   Company?
  companyId String?
  isActive  Boolean   @default(true)
  lastLogin DateTime?
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
}

enum UserRole {
  ADMIN           // Platform administrator
  USER            // Regular user
  COMPANY_ADMIN   // Company-specific admin
}
```

**Features:**
- UUID primary key
- Unique email constraint
- Bcrypt password hashing
- Role-based access control
- Soft delete via isActive
- Activity tracking

### 2. Company Model

Represents organizations submitting products.

```prisma
model Company {
  id          String    @id @default(uuid())
  name        String
  industry    String?
  website     String?
  description String?
  logo        String?
  email       String?
  phone       String?
  users       User[]
  products    Product[]
  isVerified  Boolean   @default(false)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}
```

**Features:**
- Company profile information
- Verification status
- One-to-many with Users and Products
- Contact information

### 3. Product Model

Core model representing products being evaluated.

```prisma
model Product {
  id            String        @id @default(uuid())
  name          String
  category      String
  description   String?
  brand         String?
  sku           String?       @unique
  barcode       String?
  imageUrl      String?
  company       Company?
  companyId     String?
  questions     Question[]
  answers       Answer[]
  report        Report?
  metadata      Json?
  status        ProductStatus @default(DRAFT)
  submittedBy   String?
  currentStep   Int           @default(1)
  totalSteps    Int           @default(5)
  completedAt   DateTime?
  publishedAt   DateTime?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
}

enum ProductStatus {
  DRAFT        // Initial creation
  IN_PROGRESS  // User filling form
  COMPLETED    // All questions answered
  PUBLISHED    // Report generated & public
}
```

**Features:**
- Multi-step form tracking
- Product identifiers (SKU, barcode)
- Status workflow
- Rich metadata (JSON)
- Timestamps for lifecycle events

### 4. Question Model

Dynamic questions (base + AI-generated).

```prisma
model Question {
  id           String         @id @default(uuid())
  product      Product?
  productId    String?
  text         String
  type         QuestionType
  required     Boolean        @default(false)
  stepNumber   Int?
  category     String?
  helpText     String?
  placeholder  String?
  options      Json?
  validation   Json?
  metadata     Json?
  source       QuestionSource @default(BASE)
  intentTags   String[]
  confidence   Float?
  parentId     String?
  answers      Answer[]
  order        Int            @default(0)
  isActive     Boolean        @default(true)
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
}

enum QuestionType {
  TEXT         // Short text input
  NUMBER       // Numeric input
  BOOLEAN      // Yes/No
  SELECT       // Single choice
  MULTISELECT  // Multiple choices
  DATE         // Date picker
  TEXTAREA     // Long text input
}

enum QuestionSource {
  BASE    // Pre-defined base questions
  AI      // AI-generated follow-up
  MANUAL  // Manually added
}
```

**Features:**
- Multiple input types
- Conditional questions (parentId)
- AI metadata (confidence, intent tags)
- Rich validation rules
- Flexible options (JSON)
- Order and step tracking

### 5. Answer Model

User responses to questions.

```prisma
model Answer {
  id         String   @id @default(uuid())
  question   Question
  questionId String
  product    Product
  productId  String
  value      String
  metadata   Json?
  isSkipped  Boolean  @default(false)
  submittedBy String?
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  
  @@unique([questionId, productId])
}
```

**Features:**
- Unique constraint (one answer per question per product)
- Skip tracking
- User attribution
- Metadata for complex answers
- Version tracking via timestamps

### 6. Report Model

Generated transparency reports with analytics.

```prisma
model Report {
  id                    String   @id @default(uuid())
  product               Product
  productId             String   @unique
  pdfUrl                String?
  pdfPath               String?
  overallScore          Float?
  categoryScores        Json?
  insights              Json?
  recommendations       Json?
  summary               String?
  strengths             String[]
  weaknesses            String[]
  certifications        String[]
  complianceStatus      String?
  environmentalImpact   String?
  socialResponsibility  String?
  healthSafety          String?
  generatedBy           String?
  generatedAt           DateTime @default(now())
  viewCount             Int      @default(0)
  downloadCount         Int      @default(0)
  lastViewedAt          DateTime?
  lastDownloadedAt      DateTime?
  isPublic              Boolean  @default(false)
  updatedAt             DateTime @updatedAt
}
```

**Features:**
- Comprehensive scoring system
- AI-generated insights
- PDF storage
- Analytics tracking
- Public/private visibility
- Multi-dimensional assessment

---

## 🚀 Running Migrations

### Initial Setup

```bash
cd backend

# Generate Prisma Client
npx prisma generate

# Create initial migration
npx prisma migrate dev --name init

# Or push schema without migration (dev only)
npx prisma db push
```

### Creating New Migrations

When you modify `schema.prisma`:

```bash
# Create and apply migration
npx prisma migrate dev --name description_of_change

# Examples:
npx prisma migrate dev --name add_product_sku
npx prisma migrate dev --name add_report_analytics
```

### Production Migrations

```bash
# Deploy migrations (production)
npx prisma migrate deploy

# Check migration status
npx prisma migrate status
```

### Reset Database

⚠️ **Warning: This will delete all data!**

```bash
# Reset database and re-run migrations
npx prisma migrate reset

# Reset and seed
npm run db:reset
```

---

## 🌱 Seeding Data

### Run Seed Script

```bash
# Method 1: Using npm script
npm run db:seed

# Method 2: Direct Prisma command
npx prisma db seed

# Method 3: Using ts-node
npx ts-node prisma/seed.ts
```

### What Gets Seeded?

The seed script creates:

1. **3 Companies**
   - GreenLife Organic Foods
   - PureGlow Skincare
   - EcoWear Fashion

2. **4 Users**
   - Admin (admin@clarifai.com)
   - 2 Company Admins
   - 1 Demo User
   - Password for all: `password123`

3. **40+ Base Questions** across categories:
   - Universal questions
   - Food & Beverage
   - Skincare & Beauty
   - Clothing & Apparel
   - Electronics
   - Toys & Children's Products

4. **2 Sample Products**
   - Organic Almond Butter
   - Hydrating Face Serum

### Customizing Seed Data

Edit `prisma/seed.ts` to add more:

```typescript
// Add new company
await prisma.company.create({
  data: {
    name: 'Your Company',
    industry: 'Your Industry',
    // ...
  },
});

// Add new base questions
await prisma.question.create({
  data: {
    text: 'Your question?',
    type: QuestionType.TEXT,
    // ...
  },
});
```

---

## 🔧 Common Operations

### Prisma Studio (Database GUI)

```bash
npx prisma studio
```

Opens at http://localhost:5555

### Generate Client After Schema Changes

```bash
npx prisma generate
```

### Format Schema File

```bash
npx prisma format
```

### Validate Schema

```bash
npx prisma validate
```

### View Database

```bash
# Direct PostgreSQL connection
psql -U clarifai_user -d clarifai_db -h localhost

# Inside psql:
\dt          # List tables
\d users     # Describe users table
SELECT * FROM users;
```

---

## 📚 Using Database Helpers

The project includes helper functions in `src/lib/db-helpers.ts`:

```typescript
import {
  getBaseQuestions,
  getProductQuestions,
  saveAnswer,
  addAIQuestions,
  updateProductProgress,
  createOrUpdateReport,
  searchProducts,
} from '@/lib/db-helpers';

// Get base questions for a category
const questions = await getBaseQuestions('food');

// Save an answer
await saveAnswer({
  productId: 'product-id',
  questionId: 'question-id',
  value: 'yes',
  submittedBy: 'user@example.com',
});

// Add AI-generated questions
await addAIQuestions('product-id', [
  {
    text: 'Is your packaging biodegradable?',
    type: 'BOOLEAN',
    required: true,
    stepNumber: 3,
  },
]);

// Update product progress
await updateProductProgress('product-id', 3, 'IN_PROGRESS');

// Search products
const results = await searchProducts('organic', {
  category: 'food',
  status: 'PUBLISHED',
});
```

---

## ✅ Best Practices

### 1. Always Use Transactions for Related Operations

```typescript
await prisma.$transaction(async (tx) => {
  const product = await tx.product.create({ data: productData });
  await tx.question.createMany({ data: questions });
});
```

### 2. Use Include for Related Data

```typescript
const product = await prisma.product.findUnique({
  where: { id },
  include: {
    company: true,
    questions: true,
    answers: true,
    report: true,
  },
});
```

### 3. Use Select for Performance

```typescript
const products = await prisma.product.findMany({
  select: {
    id: true,
    name: true,
    category: true,
    status: true,
    report: {
      select: {
        overallScore: true,
      },
    },
  },
});
```

### 4. Handle Errors Properly

```typescript
try {
  const product = await prisma.product.create({ data });
} catch (error) {
  if (error.code === 'P2002') {
    // Unique constraint violation
  }
  throw error;
}
```

### 5. Use Pagination

```typescript
const page = 1;
const limit = 10;
const products = await prisma.product.findMany({
  skip: (page - 1) * limit,
  take: limit,
});
```

---

## 🐛 Troubleshooting

### Prisma Client Not Generated

```bash
npx prisma generate
```

### Migration Conflicts

```bash
# Reset and start fresh (dev only)
npx prisma migrate reset

# Or resolve conflicts manually
npx prisma migrate resolve --applied "migration_name"
```

### Connection Issues

Check your `DATABASE_URL` in `.env`:

```env
DATABASE_URL="postgresql://clarifai_user:clarifai_pass@localhost:5432/clarifai_db"
```

### Seed Errors

```bash
# Install dependencies
npm install

# Make sure Prisma client is generated
npx prisma generate

# Run seed
npm run db:seed
```

---

## 📖 Additional Resources

- [Prisma Documentation](https://www.prisma.io/docs)
- [Prisma Schema Reference](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference)
- [Prisma Client API](https://www.prisma.io/docs/reference/api-reference/prisma-client-reference)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

**Ready to build! 🚀**
