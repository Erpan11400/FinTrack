import { Router } from 'express';
import {
  createAccountHandler,
  getAllAccountHandler,
  updateAccountByIdHandler,
  changeStatusAccountHandler,
} from './accountController.js';
import authenticateToken from '../../middlewares/authentication.js';

const router = Router();

router.get('/', authenticateToken, getAllAccountHandler);
router.post('/', authenticateToken, createAccountHandler);
router.put('/:id', authenticateToken, updateAccountByIdHandler);
router.patch('/:id', authenticateToken, changeStatusAccountHandler);

export default router;
