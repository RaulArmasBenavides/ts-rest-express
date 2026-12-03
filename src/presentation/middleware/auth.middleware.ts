import { NextFunction, Request, Response } from 'express';
import { CustomError } from '../../application/errors/CustomError';
import { verifyToken } from '../../application/services/auth.service';
import { UserRole } from '../../infrastructure/data/models/user.model';

export interface AuthUser {
  id: number;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const requireAuth = (req: Request, _res: Response, next: NextFunction): void => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return next(CustomError.unauthorized('Token requerido'));

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    next(CustomError.unauthorized('Token inválido o expirado'));
  }
};

export const requireRole =
  (role: UserRole) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (req.user?.role !== role) return next(CustomError.forbidden('Permisos insuficientes'));
    next();
  };
