import { Router } from 'express';
import authenticateToken from '../../middlewares/authentication.js';
import uploadCsv from './importConfig.js';
import {
  exportTransactionsHandler,
  importTransactionsHandler,
} from './exportImportController.js';

const router = Router();

router.get('/export', authenticateToken, exportTransactionsHandler);
router.post(
  '/import',
  authenticateToken,
  uploadCsv.single('file'),
  importTransactionsHandler
);

export default router;
