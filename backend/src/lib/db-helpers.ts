import { Prisma, QuestionType, QuestionSource } from '@prisma/client';
import prisma from './prisma';

/**
 * Get base questions for a specific product category
 */
export async function getBaseQuestions(category: string) {
  const categoryLower = category.toLowerCase();
  
  // Get universal questions
  const universalQuestions = await prisma.question.findMany({
    where: {
      source: QuestionSource.BASE,
      productId: null,
      isActive: true,
      intentTags: {
        has: 'universal',
      },
    },
    orderBy: [{ stepNumber: 'asc' }, { order: 'asc' }],
  });

  // Get category-specific questions
  const categoryQuestions = await prisma.question.findMany({
    where: {
      source: QuestionSource.BASE,
      productId: null,
      isActive: true,
      intentTags: {
        has: categoryLower,
      },
    },
    orderBy: [{ stepNumber: 'asc' }, { order: 'asc' }],
  });

  // Combine and deduplicate
  const allQuestions = [...universalQuestions, ...categoryQuestions];
  const uniqueQuestions = Array.from(
    new Map(allQuestions.map((q) => [q.id, q])).values()
  );

  return uniqueQuestions;
}

/**
 * Get questions for a specific product (base + AI-generated)
 */
export async function getProductQuestions(productId: string) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      questions: {
        orderBy: [{ stepNumber: 'asc' }, { order: 'asc' }],
      },
    },
  });

  if (!product) {
    throw new Error('Product not found');
  }

  // If product has no questions yet, get base questions for its category
  if (product.questions.length === 0) {
    const baseQuestions = await getBaseQuestions(product.category);
    
    // Create questions for this product
    const createdQuestions = await Promise.all(
      baseQuestions.map((q) =>
        prisma.question.create({
          data: {
            productId: product.id,
            text: q.text,
            type: q.type,
            required: q.required,
            category: q.category,
            helpText: q.helpText,
            placeholder: q.placeholder,
            options: q.options as Prisma.InputJsonValue,
            validation: q.validation as Prisma.InputJsonValue,
            source: QuestionSource.BASE,
            stepNumber: q.stepNumber,
            order: q.order,
            intentTags: q.intentTags,
            isActive: true,
          },
        })
      )
    );

    return createdQuestions;
  }

  return product.questions;
}

/**
 * Get answers for a product
 */
export async function getProductAnswers(productId: string) {
  return prisma.answer.findMany({
    where: { productId },
    include: {
      question: true,
    },
    orderBy: { createdAt: 'asc' },
  });
}

/**
 * Save or update an answer
 */
export async function saveAnswer(data: {
  productId: string;
  questionId: string;
  value: string;
  submittedBy?: string;
  metadata?: Prisma.JsonValue;
}) {
  return prisma.answer.upsert({
    where: {
      questionId_productId: {
        questionId: data.questionId,
        productId: data.productId,
      },
    },
    create: {
      productId: data.productId,
      questionId: data.questionId,
      value: data.value,
      submittedBy: data.submittedBy,
      metadata: data.metadata as Prisma.InputJsonValue,
    },
    update: {
      value: data.value,
      submittedBy: data.submittedBy,
      metadata: data.metadata as Prisma.InputJsonValue,
      updatedAt: new Date(),
    },
  });
}

/**
 * Add AI-generated questions to a product
 */
export async function addAIQuestions(
  productId: string,
  questions: Array<{
    text: string;
    type: QuestionType;
    required: boolean;
    category?: string;
    helpText?: string;
    placeholder?: string;
    options?: string[];
    stepNumber: number;
    intentTags?: string[];
    confidence?: number;
  }>
) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!product) {
    throw new Error('Product not found');
  }

  // Get the current max order for the step
  const maxOrderQuestion = await prisma.question.findFirst({
    where: {
      productId,
      stepNumber: questions[0]?.stepNumber || product.currentStep,
    },
    orderBy: { order: 'desc' },
  });

  const startOrder = (maxOrderQuestion?.order || 0) + 1;

  return Promise.all(
    questions.map((q, index) =>
      prisma.question.create({
        data: {
          productId,
          text: q.text,
          type: q.type,
          required: q.required,
          category: q.category || 'ai-generated',
          helpText: q.helpText,
          placeholder: q.placeholder,
          options: q.options ? JSON.stringify(q.options) : undefined,
          source: QuestionSource.AI,
          stepNumber: q.stepNumber,
          order: startOrder + index,
          intentTags: q.intentTags || [],
          confidence: q.confidence,
          isActive: true,
        },
      })
    )
  );
}

/**
 * Update product progress
 */
export async function updateProductProgress(
  productId: string,
  currentStep: number,
  status?: 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED' | 'PUBLISHED'
) {
  const updateData: Prisma.ProductUpdateInput = {
    currentStep,
    updatedAt: new Date(),
  };

  if (status) {
    updateData.status = status;
  }

  if (status === 'COMPLETED') {
    updateData.completedAt = new Date();
  }

  return prisma.product.update({
    where: { id: productId },
    data: updateData,
  });
}

/**
 * Get product with all related data
 */
export async function getProductWithDetails(productId: string) {
  return prisma.product.findUnique({
    where: { id: productId },
    include: {
      company: true,
      questions: {
        orderBy: [{ stepNumber: 'asc' }, { order: 'asc' }],
      },
      answers: {
        include: {
          question: true,
        },
      },
      report: true,
    },
  });
}

/**
 * Create or update a report
 */
export async function createOrUpdateReport(
  productId: string,
  data: {
    overallScore?: number;
    categoryScores?: Prisma.JsonValue;
    insights?: Prisma.JsonValue;
    recommendations?: Prisma.JsonValue;
    summary?: string;
    strengths?: string[];
    weaknesses?: string[];
    certifications?: string[];
    complianceStatus?: string;
    environmentalImpact?: string;
    socialResponsibility?: string;
    healthSafety?: string;
    generatedBy?: string;
    pdfUrl?: string;
    pdfPath?: string;
    isPublic?: boolean;
  }
) {
  const existingReport = await prisma.report.findUnique({
    where: { productId },
  });

  if (existingReport) {
    return prisma.report.update({
      where: { productId },
      data: {
        ...data,
        categoryScores: data.categoryScores as Prisma.InputJsonValue,
        insights: data.insights as Prisma.InputJsonValue,
        recommendations: data.recommendations as Prisma.InputJsonValue,
        updatedAt: new Date(),
      },
    });
  }

  return prisma.report.create({
    data: {
      productId,
      ...data,
      categoryScores: data.categoryScores as Prisma.InputJsonValue,
      insights: data.insights as Prisma.InputJsonValue,
      recommendations: data.recommendations as Prisma.InputJsonValue,
    },
  });
}

/**
 * Increment report view or download count
 */
export async function incrementReportStats(
  productId: string,
  type: 'view' | 'download'
) {
  const field = type === 'view' ? 'viewCount' : 'downloadCount';
  const timestampField = type === 'view' ? 'lastViewedAt' : 'lastDownloadedAt';

  return prisma.report.update({
    where: { productId },
    data: {
      [field]: { increment: 1 },
      [timestampField]: new Date(),
    },
  });
}

/**
 * Get products by category with pagination
 */
export async function getProductsByCategory(
  category: string,
  page: number = 1,
  limit: number = 10
) {
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where: { category },
      include: {
        company: true,
        report: {
          select: {
            overallScore: true,
            generatedAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.product.count({ where: { category } }),
  ]);

  return {
    products,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Search products
 */
export async function searchProducts(
  query: string,
  filters?: {
    category?: string;
    status?: string;
    companyId?: string;
  },
  page: number = 1,
  limit: number = 10
) {
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = {
    OR: [
      { name: { contains: query, mode: 'insensitive' } },
      { description: { contains: query, mode: 'insensitive' } },
      { brand: { contains: query, mode: 'insensitive' } },
    ],
    ...(filters?.category && { category: filters.category }),
    ...(filters?.status && { status: filters.status as any }),
    ...(filters?.companyId && { companyId: filters.companyId }),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        company: true,
        report: {
          select: {
            overallScore: true,
            generatedAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}
