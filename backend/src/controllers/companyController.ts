import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

export const getCompanies = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const companies = await prisma.company.findMany({
      select: {
        id: true,
        name: true,
        website: true,
        description: true,
        createdAt: true,
        _count: {
          select: {
            products: true,
            users: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    res.json({ companies });
  } catch (error) {
    console.error('Get companies error:', error);
    res.status(500).json({ error: 'Failed to fetch companies' });
      return;
  }
};

export const getCompany = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const company = await prisma.company.findUnique({
      where: { id },
      include: {
        products: {
          select: {
            id: true,
            name: true,
            category: true,
            status: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        users: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!company) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }

    res.json({ company });
  } catch (error) {
    console.error('Get company error:', error);
    res.status(500).json({ error: 'Failed to fetch company' });
      return;
  }
};

export const createCompany = async (req: AuthRequest, res: Response) => {
  try {
    const { name, website, description } = req.body;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    // Only admins can create companies
    if (req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Only admins can create companies' });
      return;
    }

    const company = await prisma.company.create({
      data: {
        name,
        website,
        description,
      },
    });

    res.status(201).json({ company });
      return;
  } catch (error) {
    console.error('Create company error:', error);
    res.status(500).json({ error: 'Failed to create company' });
      return;
  }
};

export const updateCompany = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, website, description } = req.body;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    // Check if user has access
    if (req.user.role !== 'ADMIN' && req.user.companyId !== id) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const company = await prisma.company.update({
      where: { id },
      data: {
        name,
        website,
        description,
        updatedAt: new Date(),
      },
    });

    res.json({ company });
  } catch (error) {
    console.error('Update company error:', error);
    res.status(500).json({ error: 'Failed to update company' });
      return;
  }
};
