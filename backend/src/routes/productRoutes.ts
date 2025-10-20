import { Router } from 'express';
import {
  createProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  getProductProgress,
} from '../controllers/productController';
import { authenticate } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { productSubmissionSchema } from '../validators/schemas';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.post('/', validateRequest(productSubmissionSchema), createProduct);
router.get('/', getProducts);
router.get('/:id', getProduct);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);
router.get('/:id/progress', getProductProgress);

export default router;
