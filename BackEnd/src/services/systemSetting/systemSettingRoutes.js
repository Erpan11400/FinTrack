import { Router } from 'express';
import {
  loginHandler,
  getAuthMeHandler,
  logoutHandler,
  updatePasswordHandler,
  updateAutoLockHandler,
} from './systemSettingController.js';
import authenticateToken from '../../middlewares/authentication.js';

const router = Router();

// Public route:
router.post('/auth/login', loginHandler);

// Protected routes (memerlukan autentikasi):
router.get('/auth/me', authenticateToken, getAuthMeHandler);
router.post('/auth/logout', authenticateToken, logoutHandler);
router.put('/password', authenticateToken, updatePasswordHandler);
router.patch('/auto-lock', authenticateToken, updateAutoLockHandler);

export default router;
