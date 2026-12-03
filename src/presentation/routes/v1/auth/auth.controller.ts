import { Request, Response } from 'express';
import * as authService from '../../../../application/services/auth.service';
import { CustomError } from '../../../../application/errors/CustomError';

export const register = async (req: Request, res: Response) => {
  const result = await authService.register(req.body ?? {});
  res.status(201).json(result);
};

export const login = async (req: Request, res: Response) => {
  const result = await authService.login(req.body?.email, req.body?.password);
  res.json(result);
};

export const me = async (req: Request, res: Response) => {
  if (!req.user) throw CustomError.unauthorized('Token requerido');
  res.json({ user: await authService.getProfile(req.user.id) });
};
