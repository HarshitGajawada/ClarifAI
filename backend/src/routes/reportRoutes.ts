import { Router } from 'express';
import { generateReport, getReport, publishReport } from '../controllers/reportController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/generate/:productId', authenticate, generateReport);
router.get('/:productId', getReport);
router.post('/publish/:productId', authenticate, publishReport);

export default router;
