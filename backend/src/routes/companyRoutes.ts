import { Router } from 'express';
import {
  getCompanies,
  getCompany,
  createCompany,
  updateCompany,
} from '../controllers/companyController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getCompanies);
router.get('/:id', getCompany);
router.post('/', authorize('ADMIN'), createCompany);
router.put('/:id', updateCompany);

export default router;
