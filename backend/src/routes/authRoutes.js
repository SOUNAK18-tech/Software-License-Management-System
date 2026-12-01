import { Router } from 'express';
import {
  createUserByAdmin,
  getMe,
  getSetupStatus,
  listUsers,
  login,
  register,
} from '../controllers/authController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/setup-status', getSetupStatus);
router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.get('/users', authenticate, authorize('admin'), listUsers);
router.post('/users', authenticate, authorize('admin'), createUserByAdmin);

export default router;
