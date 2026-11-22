import { Router } from 'express';
import {
  createCategoryHandler,
  getAllCategoriesHandler,
  updateCategoryHandler,
  changeStatusCategoryHandler,
} from './categoryController.js';
import authenticateToken from '../../middlewares/authentication.js';

const router = Router();

router.get('/', authenticateToken, getAllCategoriesHandler);
router.post('/', authenticateToken, createCategoryHandler);
router.put('/:id', authenticateToken, updateCategoryHandler);
router.patch('/:id', authenticateToken, changeStatusCategoryHandler);

export default router;
