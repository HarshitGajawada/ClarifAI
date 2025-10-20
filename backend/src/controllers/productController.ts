import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

export const createProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, category, companyId } = req.body;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
      return;
    }

    // Verify company access
    if (req.user.role !== 'ADMIN' && req.user.companyId !== companyId) {
      res.status(403).json({ error: 'Access denied to this company' });
      return;
      return;
    }

    const product = await prisma.product.create({
      data: {
        name,
        description,
        category,
        companyId,
        status: 'DRAFT',
      },
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.status(201).json({ product });
      return;
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Failed to create product' });
      return;
  }
};

export const getProducts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const { companyId, status, search } = req.query;

    const where: any = {};

    // Filter by company if not admin
    if (req.user.role !== 'ADMIN') {
      where.companyId = req.user.companyId;
    } else if (companyId) {
      where.companyId = companyId as string;
    }

    if (status) {
      where.status = status as string;
    }

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            answers: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    res.json({ products });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
      return;
  }
};

export const getProduct = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            website: true,
          },
        },
        answers: {
          include: {
            question: {
              select: {
                id: true,
                text: true,
                type: true,
                category: true,
              },
            },
          },
        },
        report: true,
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

    res.json({ product });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
      return;
  }
};

export const updateProduct = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description, category, status } = req.body;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    // Check access
    if (req.user.role !== 'ADMIN' && req.user.companyId !== existingProduct.companyId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        name,
        description,
        category,
        status,
        updatedAt: new Date(),
      },
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.json({ product });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Failed to update product' });
      return;
  }
};

export const deleteProduct = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    // Check access
    if (req.user.role !== 'ADMIN' && req.user.companyId !== existingProduct.companyId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    await prisma.product.delete({
      where: { id },
    });

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Failed to delete product' });
      return;
  }
};

export const getProductProgress = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        answers: {
          include: {
            question: {
              select: {
                required: true,
                category: true,
              },
            },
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

    // Get total questions for this product category
    const totalQuestions = await prisma.question.count({
      where: {
        isActive: true,
        OR: [
          { category: 'general' },
          { category: product.category.toLowerCase() },
        ],
      },
    });

    const answeredQuestions = product.answers.length;
    const requiredQuestions = product.answers.filter(
      (a) => a.question.required
    ).length;

    const totalRequired = await prisma.question.count({
      where: {
        isActive: true,
        required: true,
        OR: [
          { category: 'general' },
          { category: product.category.toLowerCase() },
        ],
      },
    });

    const progress = {
      totalQuestions,
      answeredQuestions,
      totalRequired,
      answeredRequired: requiredQuestions,
      percentComplete: Math.round((answeredQuestions / totalQuestions) * 100),
      isComplete: requiredQuestions >= totalRequired,
    };

    res.json({ progress });
  } catch (error) {
    console.error('Get product progress error:', error);
    res.status(500).json({ error: 'Failed to fetch progress' });
      return;
  }
};
