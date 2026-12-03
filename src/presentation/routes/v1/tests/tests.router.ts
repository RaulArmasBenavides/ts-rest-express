import { Router } from 'express';
import {
  createTest,
  deleteTest,
  getTest,
  listMyAttempts,
  listTests,
  submitAttempt,
} from './tests.controller';
import { requireAuth, requireRole } from '../../../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', listTests);
router.post('/', requireRole('teacher'), createTest);
router.get('/attempts/mine', listMyAttempts);
router.get('/:id', getTest);
router.delete('/:id', requireRole('teacher'), deleteTest);
router.post('/:id/attempts', submitAttempt);

export default router;
