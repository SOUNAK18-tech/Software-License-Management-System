import { Router } from 'express';
import {
  createLicense,
  deleteLicense,
  getLicenseById,
  getLicenses,
  updateLicense,
} from '../controllers/licenseController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/', getLicenses);
router.get('/:id', getLicenseById);
router.post('/', authorize('admin'), createLicense);
router.put('/:id', authorize('admin'), updateLicense);
router.patch('/:id', authorize('admin'), updateLicense);
router.delete('/:id', authorize('admin'), deleteLicense);

export default router;
