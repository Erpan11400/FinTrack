import { Router } from 'express';
import {
  getSummaryHandler,
  getCashflowSummaryHandler,
  getAnalyticsSummaryHandler,
} from './summaryController.js';
import authenticateToken from '../../middlewares/authentication.js';

const router = Router();

router.get('/', authenticateToken, getSummaryHandler);
router.get('/cashflow', authenticateToken, getCashflowSummaryHandler);
router.get('/analytics', authenticateToken, getAnalyticsSummaryHandler);

export default router;
