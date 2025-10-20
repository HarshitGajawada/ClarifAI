import { Router } from 'express';
import { saveAnswer, getAnswers, deleteAnswer } from '../controllers/answerController';
import { authenticate } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { answerSchema } from '../validators/schemas';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.post('/', validateRequest(answerSchema), saveAnswer);
router.get('/product/:productId', getAnswers);
router.delete('/:id', deleteAnswer);

export default router;
