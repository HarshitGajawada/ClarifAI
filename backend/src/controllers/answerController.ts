import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

export const saveAnswer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      productId,
      questionId,
      value,
    } = req.body;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    // Verify product access
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    if (req.user.role !== 'ADMIN' && req.user.companyId !== product.companyId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Verify question exists
    const question = await prisma.question.findUnique({
      where: { id: questionId },
    });

    if (!question) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }

    // Check if answer already exists
    const existingAnswer = await prisma.answer.findFirst({
      where: {
        AND: [
          { productId },
          { questionId },
        ],
      },
    });

    let answer;

    if (existingAnswer) {
      // Update existing answer
      answer = await prisma.answer.update({
        where: { id: existingAnswer.id },
        data: {
          value,
          updatedAt: new Date(),
        },
        include: {
          question: {
            select: {
              id: true,
              text: true,
              type: true,
            },
          },
        },
      });
    } else {
      // Create new answer
      answer = await prisma.answer.create({
        data: {
          productId,
          questionId,
          value,
        },
        include: {
          question: {
            select: {
              id: true,
              text: true,
              type: true,
            },
          },
        },
      });
    }

    // Update product status to IN_PROGRESS if it's still DRAFT
    if (product.status === 'DRAFT') {
      await prisma.product.update({
        where: { id: productId },
        data: { status: 'IN_PROGRESS' },
      });
    }

    res.json({ answer });
  } catch (error) {
    console.error('Save answer error:', error);
    res.status(500).json({ error: 'Failed to save answer' });
      return;
  }
};

export const getAnswers = async (req: AuthRequest, res: Response) => {
  try {
    const { productId } = req.params;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    // Verify product access
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    if (req.user.role !== 'ADMIN' && req.user.companyId !== product.companyId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const answers = await prisma.answer.findMany({
      where: { productId },
      include: {
        question: {
          select: {
            id: true,
            text: true,
            type: true,
            category: true,
            required: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json({ answers });
  } catch (error) {
    console.error('Get answers error:', error);
    res.status(500).json({ error: 'Failed to fetch answers' });
      return;
  }
};

export const deleteAnswer = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const answer = await prisma.answer.findUnique({
      where: { id },
      include: {
        product: true,
      },
    });

    if (!answer) {
      res.status(404).json({ error: 'Answer not found' });
      return;
    }

    // Check access
    if (req.user.role !== 'ADMIN' && req.user.companyId !== answer.product.companyId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    await prisma.answer.delete({
      where: { id },
    });

    res.json({ message: 'Answer deleted successfully' });
  } catch (error) {
    console.error('Delete answer error:', error);
    res.status(500).json({ error: 'Failed to delete answer' });
      return;
  }
};
