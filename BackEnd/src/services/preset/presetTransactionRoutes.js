import { Router } from 'express';
import {
  createPresetTransactionHandler,
  getAllPresetTransactionsHandler,
  updatePresetTransactionHandler,
  deletePresetTransactionHandler,
} from './presetTransactionController.js';
import authenticateToken from '../../middlewares/authentication.js';

const router = Router();

router.get('/', authenticateToken, getAllPresetTransactionsHandler);
router.post('/', authenticateToken, createPresetTransactionHandler);
router.put('/:id', authenticateToken, updatePresetTransactionHandler);
router.delete('/:id', authenticateToken, deletePresetTransactionHandler);

export default router;
