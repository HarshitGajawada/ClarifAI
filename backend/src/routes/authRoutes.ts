import { Router } from 'express';
import { login, register, getCurrentUser } from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { loginSchema, registerSchema } from '../validators/schemas';

const router = Router();

router.post('/login', validateRequest(loginSchema), login);
router.post('/register', validateRequest(registerSchema), register);
router.get('/me', authenticate, getCurrentUser);

export default router;
