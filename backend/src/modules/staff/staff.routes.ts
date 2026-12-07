import express from 'express';
import { authenticate, checkActive, isAdmin } from '../../core/security/auth.middleware';
import {
  getStaffList,
  getStaffById,
  createStaff,
  updateStaff,
  deleteStaff,
  toggleStaffActive,
  getPermissionsList,
} from './staff.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);
router.use(isAdmin);

router.get('/permissions', getPermissionsList);
router.get('/', getStaffList);
router.get('/:id', getStaffById);
router.post('/', createStaff);
router.put('/:id', updateStaff);
router.delete('/:id', deleteStaff);
router.patch('/:id/toggle-active', toggleStaffActive);

export default router;
