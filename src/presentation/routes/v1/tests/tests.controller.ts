import { Request, Response } from 'express';
import * as testService from '../../../../application/services/test.service';
import { CustomError } from '../../../../application/errors/CustomError';

const idParam = (req: Request): number => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw CustomError.badRequest('Id inválido');
  return id;
};

const currentUserId = (req: Request): number => {
  if (!req.user) throw CustomError.unauthorized('Token requerido');
  return req.user.id;
};

export const listTests = async (_req: Request, res: Response) => {
  res.json({ tests: await testService.listTests() });
};

export const getTest = async (req: Request, res: Response) => {
  const test = await testService.getTest(idParam(req), currentUserId(req));
  res.json({ test });
};

export const createTest = async (req: Request, res: Response) => {
  const test = await testService.createTest(currentUserId(req), req.body ?? {});
  res.status(201).json({ test: { id: test.id, title: test.title } });
};

export const deleteTest = async (req: Request, res: Response) => {
  await testService.deleteTest(idParam(req), currentUserId(req));
  res.status(204).send();
};

export const submitAttempt = async (req: Request, res: Response) => {
  const result = await testService.submitAttempt(currentUserId(req), idParam(req), req.body ?? {});
  res.status(201).json(result);
};

export const listMyAttempts = async (req: Request, res: Response) => {
  res.json({ attempts: await testService.listMyAttempts(currentUserId(req)) });
};
