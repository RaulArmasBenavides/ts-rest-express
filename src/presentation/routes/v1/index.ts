import { Router } from 'express';
import admin from './admin';
import producto from './producto';
import auth from './auth';
import tests from './tests/tests.router';

export class AppRoutes {
  static get routes(): Router {
    const router = Router();

    router.use('/api/v1/auth', auth);
    router.use('/api/v1/tests', tests);
    router.use('/api/v1', admin);
    router.use('/api/v1', producto);

    return router;
  }
}
