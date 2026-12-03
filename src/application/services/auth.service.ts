import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { CustomError } from '../errors/CustomError';
import { User, UserRole } from '../../infrastructure/data/models/user.model';

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

const TOKEN_TTL = '8h';
const ROLES: UserRole[] = ['student', 'teacher'];

const getSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw CustomError.internalServer('JWT_SECRET no configurado');
  return secret;
};

const toPublic = (user: User): PublicUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const signToken = (user: User): string =>
  jwt.sign({ id: user.id, role: user.role }, getSecret(), { expiresIn: TOKEN_TTL });

export const register = async (input: {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
}): Promise<AuthResult> => {
  const name = input.name?.trim();
  const email = input.email?.trim().toLowerCase();
  const password = input.password ?? '';
  const role = (input.role ?? 'student') as UserRole;

  if (!name || !email || password.length < 6) {
    throw CustomError.badRequest('Nombre, email y contraseña (mín. 6 caracteres) son obligatorios');
  }
  if (!ROLES.includes(role)) throw CustomError.badRequest('Rol inválido');

  const exists = await User.findOne({ where: { email } });
  if (exists) throw CustomError.badRequest('El email ya está registrado');

  const user = await User.create({
    name,
    email,
    role,
    password: await bcrypt.hash(password, 10),
  });

  return { token: signToken(user), user: toPublic(user) };
};

export const login = async (email?: string, password?: string): Promise<AuthResult> => {
  const user = email ? await User.findOne({ where: { email: email.trim().toLowerCase() } }) : null;
  const valid = user && password ? await bcrypt.compare(password, user.password) : false;

  if (!user || !valid) throw CustomError.unauthorized('Credenciales inválidas');

  return { token: signToken(user), user: toPublic(user) };
};

export const getProfile = async (userId: number): Promise<PublicUser> => {
  const user = await User.findByPk(userId);
  if (!user) throw CustomError.notFound('Usuario no encontrado');
  return toPublic(user);
};

export const verifyToken = (token: string): { id: number; role: UserRole } =>
  jwt.verify(token, getSecret()) as { id: number; role: UserRole };
