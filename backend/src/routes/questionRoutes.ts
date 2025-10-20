import { Router } from 'express';
import {
  getBaseQuestions,
  generateAIQuestions,
  getQuestionsByProduct,
} from '../controllers/questionController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/base', getBaseQuestions);
router.post('/generate/:productId', authenticate, generateAIQuestions);
router.get('/product/:productId', authenticate, getQuestionsByProduct);

export default router;
