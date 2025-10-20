import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    name: z.string().min(2, 'Name must be at least 2 characters'),
    companyId: z.string().optional(),
  }),
});

export const productSubmissionSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Product name is required'),
    description: z.string().optional(),
    category: z.string().min(1, 'Category is required'),
    companyId: z.string().min(1, 'Company ID is required'),
  }),
});

export const answerSchema = z.object({
  body: z.object({
    productId: z.string().min(1, 'Product ID is required'),
    questionId: z.string().min(1, 'Question ID is required'),
    value: z.string().min(1, 'Answer value is required'),
  }),
});
