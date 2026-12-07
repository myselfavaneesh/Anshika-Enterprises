import { Router } from 'express';
import { authenticate, checkActive } from '../../core/security/auth.middleware';
import {
  getBusinessProfile,
  updateBusinessProfile,
  uploadProfileAsset,
} from './businessProfile.controller';

const router = Router();

router.use(authenticate);
router.use(checkActive);

router.get('/business-profile', getBusinessProfile);
router.put('/business-profile', updateBusinessProfile);
router.post('/business-profile/upload', uploadProfileAsset);

export default router;
