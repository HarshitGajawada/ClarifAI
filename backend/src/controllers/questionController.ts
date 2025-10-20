import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import axios from 'axios';

export const getBaseQuestions = async (req: AuthRequest, res: Response) => {
  try {
    const { category, stepNumber } = req.query;

    const where: any = {
      isActive: true,
      source: 'BASE',
    };

    if (category) {
      where.OR = [
        { category: category as string },
        { category: 'general' },
      ];
    }

    if (stepNumber) {
      where.stepNumber = parseInt(stepNumber as string);
    }

    const questions = await prisma.question.findMany({
      where,
      orderBy: [
        { stepNumber: 'asc' },
        { order: 'asc' },
      ],
      select: {
        id: true,
        text: true,
        type: true,
        required: true,
        category: true,
        helpText: true,
        placeholder: true,
        options: true,
        validation: true,
        stepNumber: true,
        order: true,
      },
    });

    res.json({ questions });
  } catch (error) {
    console.error('Get base questions error:', error);
    res.status(500).json({ error: 'Failed to fetch questions' });
      return;
  }
};

export const generateAIQuestions = async (req: AuthRequest, res: Response) => {
  try {
    const { productId } = req.params;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    // Get product details
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        company: true,
        answers: {
          include: {
            question: true,
          },
        },
      },
    });

    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    // Check access
    if (req.user.role !== 'ADMIN' && req.user.companyId !== product.companyId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Prepare context for AI service
    const context = {
      productName: product.name,
      productDescription: product.description,
      productCategory: product.category,
      companyName: product.company?.name || 'Unknown',
      existingAnswers: product.answers.map((a: any) => ({
        question: a.question.text,
        answer: a.value,
      })),
    };

    // Call AI service to generate follow-up questions
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    const response = await axios.post(
      `${aiServiceUrl}/api/generate-questions`,
      context
    );

    const aiQuestions = response.data.questions;

    // Save AI-generated questions to database
    const savedQuestions = await Promise.all(
      aiQuestions.map(async (q: any) => {
        return prisma.question.create({
          data: {
            text: q.text,
            type: q.type || 'TEXT',
            required: q.required || false,
            category: product.category,
            helpText: q.helpText,
            source: 'AI',
            stepNumber: q.stepNumber || 3,
            order: q.order || 0,
            intentTags: q.tags || [],
            isActive: true,
          },
        });
      })
    );

    res.json({ questions: savedQuestions });
  } catch (error) {
    console.error('Generate AI questions error:', error);
    if (axios.isAxiosError(error)) {
      res.status(503).json({ 
        error: 'AI service unavailable',
        details: error.message 
      });
    }
    res.status(500).json({ error: 'Failed to generate questions' });
      return;
  }
};

export const getQuestionsByProduct = async (req: AuthRequest, res: Response) => {
  try {
    const { productId } = req.params;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    // Get product to determine category
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    // Check access
    if (req.user.role !== 'ADMIN' && req.user.companyId !== product.companyId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Get base questions + AI questions for this product
    const questions = await prisma.question.findMany({
      where: {
        isActive: true,
        OR: [
          // Base questions for this category
          {
            source: 'BASE',
            OR: [
              { category: 'general' },
              { category: product.category.toLowerCase() },
            ],
          },
          // AI-generated questions for this product
          {
            source: 'AI',
            category: product.category,
          },
        ],
      },
      orderBy: [
        { stepNumber: 'asc' },
        { order: 'asc' },
      ],
    });

    // Get existing answers for this product
    const answers = await prisma.answer.findMany({
      where: { productId },
      select: {
        id: true,
        questionId: true,
        value: true,
      },
    });

    // Map answers to questions
    const questionsWithAnswers = questions.map((q) => {
      const answer = answers.find((a) => a.questionId === q.id);
      return {
        ...q,
        answer: answer || null,
      };
    });

    res.json({ questions: questionsWithAnswers });
  } catch (error) {
    console.error('Get questions by product error:', error);
    res.status(500).json({ error: 'Failed to fetch questions' });
      return;
  }
};
