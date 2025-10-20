# ClarifAI Database Schema Diagram

## Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         ClarifAI Database Schema                             │
└─────────────────────────────────────────────────────────────────────────────┘

┌──────────────────┐         ┌──────────────────┐
│      User        │         │     Company      │
├──────────────────┤         ├──────────────────┤
│ id (PK)          │────┐    │ id (PK)          │
│ email (UNIQUE)   │    │    │ name             │
│ password         │    │    │ industry         │
│ name             │    │    │ website          │
│ role             │    └───▶│ users[]          │
│ companyId (FK)   │         │ products[]       │
│ isActive         │         │ isVerified       │
│ lastLogin        │         │ logo             │
│ createdAt        │         │ email            │
│ updatedAt        │         │ phone            │
└──────────────────┘         └──────────────────┘
                                      │
                                      │ 1:N
                                      ▼
┌───────────────────────────────────────────────────────────────┐
│                          Product                               │
├───────────────────────────────────────────────────────────────┤
│ id (PK)                                                        │
│ name                                                           │
│ category                                                       │
│ description                                                    │
│ brand                                                          │
│ sku (UNIQUE)                                                   │
│ barcode                                                        │
│ imageUrl                                                       │
│ companyId (FK) ───────────────────────────────┐               │
│ questions[]                                   │               │
│ answers[]                                     │               │
│ report                                        │               │
│ status (DRAFT|IN_PROGRESS|COMPLETED|PUBLISHED)│               │
│ currentStep                                   │               │
│ totalSteps                                    │               │
│ completedAt                                   │               │
│ publishedAt                                   │               │
│ metadata (JSON)                               │               │
└───────────────────────────────────────────────┴───────────────┘
       │                                         │
       │ 1:N                                     │ 1:1
       ▼                                         ▼
┌──────────────────────────────┐     ┌─────────────────────────┐
│        Question              │     │        Report           │
├──────────────────────────────┤     ├─────────────────────────┤
│ id (PK)                      │     │ id (PK)                 │
│ productId (FK)               │     │ productId (FK, UNIQUE)  │
│ text                         │     │ pdfUrl                  │
│ type (QuestionType)          │     │ pdfPath                 │
│ required                     │     │ overallScore            │
│ stepNumber                   │     │ categoryScores (JSON)   │
│ category                     │     │ insights (JSON)         │
│ helpText                     │     │ recommendations (JSON)  │
│ placeholder                  │     │ summary                 │
│ options (JSON)               │     │ strengths[]             │
│ validation (JSON)            │     │ weaknesses[]            │
│ source (BASE|AI|MANUAL)      │     │ certifications[]        │
│ intentTags[]                 │     │ complianceStatus        │
│ confidence                   │     │ environmentalImpact     │
│ parentId                     │     │ socialResponsibility    │
│ order                        │     │ healthSafety            │
│ isActive                     │     │ generatedBy             │
│ answers[]                    │     │ viewCount               │
│ metadata (JSON)              │     │ downloadCount           │
└──────────────────────────────┘     │ lastViewedAt            │
       │                             │ lastDownloadedAt        │
       │ 1:N                         │ isPublic                │
       ▼                             │ generatedAt             │
┌──────────────────────────────┐     └─────────────────────────┘
│         Answer               │
├──────────────────────────────┤
│ id (PK)                      │
│ questionId (FK)              │
│ productId (FK)               │
│ value                        │
│ metadata (JSON)              │
│ isSkipped                    │
│ submittedBy                  │
│ createdAt                    │
│ updatedAt                    │
│                              │
│ UNIQUE(questionId, productId)│
└──────────────────────────────┘

```

## Enums

```
┌─────────────────────┐
│    UserRole         │
├─────────────────────┤
│ ADMIN               │
│ USER                │
│ COMPANY_ADMIN       │
└─────────────────────┘

┌─────────────────────┐
│  ProductStatus      │
├─────────────────────┤
│ DRAFT               │
│ IN_PROGRESS         │
│ COMPLETED           │
│ PUBLISHED           │
└─────────────────────┘

┌─────────────────────┐
│  QuestionType       │
├─────────────────────┤
│ TEXT                │
│ NUMBER              │
│ BOOLEAN             │
│ SELECT              │
│ MULTISELECT         │
│ DATE                │
│ TEXTAREA            │
└─────────────────────┘

┌─────────────────────┐
│ QuestionSource      │
├─────────────────────┤
│ BASE                │
│ AI                  │
│ MANUAL              │
└─────────────────────┘
```

## Indexes

```
users:
  - email (unique)
  - companyId

companies:
  - name

products:
  - name
  - category
  - companyId
  - status
  - sku (unique)

questions:
  - productId
  - source
  - category
  - stepNumber

answers:
  - productId
  - questionId
  - (questionId, productId) unique

reports:
  - productId (unique)
  - overallScore
  - generatedAt
```

## Relationships Summary

| Parent     | Relation | Child     | Type | Cascade |
|------------|----------|-----------|------|---------|
| Company    | has many | User      | 1:N  | SetNull |
| Company    | has many | Product   | 1:N  | SetNull |
| Product    | has many | Question  | 1:N  | Cascade |
| Product    | has many | Answer    | 1:N  | Cascade |
| Product    | has one  | Report    | 1:1  | Cascade |
| Question   | has many | Answer    | 1:N  | Cascade |

## Data Flow

```
1. Product Submission Flow
   ═════════════════════════

   User creates Product (DRAFT)
           ↓
   System fetches Base Questions
           ↓
   Questions linked to Product
           ↓
   User answers questions → Answers created
           ↓
   AI generates follow-up Questions (source: AI)
           ↓
   More Answers created
           ↓
   Product status: COMPLETED
           ↓
   Report generated with scoring
           ↓
   PDF created and stored
           ↓
   Product status: PUBLISHED


2. Question Generation Flow
   ════════════════════════

   Product Context + Previous Answers
           ↓
   Sent to AI Service
           ↓
   AI generates Questions with metadata
           ↓
   Questions saved (source: AI, confidence, intentTags)
           ↓
   Displayed to user
           ↓
   User provides Answers
           ↓
   Repeat if more follow-ups needed


3. Report Generation Flow
   ═══════════════════════

   Fetch Product with Answers
           ↓
   Calculate scores by category
           ↓
   Generate AI insights
           ↓
   Create Report record
           ↓
   Generate PDF with Puppeteer
           ↓
   Store PDF path/URL
           ↓
   Update Report with analytics
```

## JSON Field Structures

### Question.options (SELECT/MULTISELECT)
```json
["Option 1", "Option 2", "Option 3"]
```

### Question.validation
```json
{
  "min": 0,
  "max": 100,
  "pattern": "^[A-Za-z]+$",
  "minLength": 5,
  "maxLength": 500
}
```

### Question.metadata
```json
{
  "aiModel": "gpt-4",
  "generatedAt": "2024-01-15T10:30:00Z",
  "context": "Previous answer indicated organic ingredients",
  "reasoning": "Follow-up to verify certification"
}
```

### Product.metadata
```json
{
  "manufacturer": "ABC Corp",
  "origin": "USA",
  "certifications": ["USDA Organic", "Fair Trade"],
  "customFields": {
    "flavor": "Vanilla",
    "size": "500ml"
  }
}
```

### Report.categoryScores
```json
{
  "ingredients": 85.5,
  "sustainability": 72.0,
  "ethics": 90.0,
  "health": 88.5,
  "compliance": 95.0
}
```

### Report.insights
```json
{
  "positive": [
    "Strong organic certification",
    "Transparent supply chain",
    "Eco-friendly packaging"
  ],
  "concerns": [
    "Limited third-party testing documentation",
    "High carbon footprint in shipping"
  ],
  "recommendations": [
    "Consider carbon-neutral shipping options",
    "Obtain additional safety certifications"
  ]
}
```

## Query Examples

### Get Product with All Relations
```typescript
const product = await prisma.product.findUnique({
  where: { id: productId },
  include: {
    company: true,
    questions: {
      orderBy: [{ stepNumber: 'asc' }, { order: 'asc' }],
    },
    answers: {
      include: { question: true },
    },
    report: true,
  },
});
```

### Get Questions by Step
```typescript
const questions = await prisma.question.findMany({
  where: {
    productId,
    stepNumber: currentStep,
    isActive: true,
  },
  orderBy: { order: 'asc' },
});
```

### Search Products with Filters
```typescript
const products = await prisma.product.findMany({
  where: {
    category: 'food',
    status: 'PUBLISHED',
    report: {
      overallScore: { gte: 80 },
    },
  },
  include: {
    company: { select: { name: true } },
    report: { select: { overallScore: true } },
  },
  orderBy: { createdAt: 'desc' },
  take: 10,
});
```

### Get Base Questions for Category
```typescript
const baseQuestions = await prisma.question.findMany({
  where: {
    source: 'BASE',
    productId: null,
    intentTags: { has: 'food' },
    isActive: true,
  },
  orderBy: [{ stepNumber: 'asc' }, { order: 'asc' }],
});
```
