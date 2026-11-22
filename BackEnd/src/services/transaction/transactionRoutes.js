import { Router } from 'express';
import {
  createTransactionHandler,
  getAllTransactionHandler,
  createTransactionFromPresetHandler,
  updateTransactionHandler,
  deleteTransactionHandler,
  getTransactionByAccountIdHandler,
} from './transactionController.js';
import authenticateToken from '../../middlewares/authentication.js';

const router = Router();

router.get('/', authenticateToken, getAllTransactionHandler);
router.get('/account/:id', authenticateToken, getTransactionByAccountIdHandler);
router.post('/', authenticateToken, createTransactionHandler);
router.post('/preset/:id', authenticateToken, createTransactionFromPresetHandler);
router.put('/:id', authenticateToken, updateTransactionHandler);
router.delete('/:id', authenticateToken, deleteTransactionHandler);

export default router;
