import { User as UserDomain } from "../../../domain/entities/user.entity";
import { IUserRepository } from "../../../domain/interfaces/user-repository.interface";
import { UserMapper } from "../../mappers/user.mapper";
import { User } from "../models/user.model";

type CreateUserInput = {
  name: string;
  email: string;
  password: string;
  role?: 'student' | 'teacher';
};

type UpdateUserInput = Partial<Omit<CreateUserInput, 'email'>> & {
  email?: string;
};

export class UserSequelizeRepository implements IUserRepository {
  async findAll(): Promise<UserDomain[]> {
    const rows = await User.findAll();
    return rows.map(r => UserMapper.toDomain(r.get({ plain: true })));
  }

  async findById(uid: string): Promise<UserDomain | null> {
    const row = await User.findByPk(uid);
    if (!row) return null;
    return UserMapper.toDomain(row.get({ plain: true }));
  }

  async findByEmail(email: string): Promise<UserDomain | null> {
    const row = await User.findOne({ where: { email } });
    if (!row) return null;
    return UserMapper.toDomain(row.get({ plain: true }));
  }

  async create(data: CreateUserInput): Promise<UserDomain> {
    const created = await User.create({
      name: data.name,
      email: data.email,
      password: data.password,
      role: data.role ?? 'student',
    });

    return UserMapper.toDomain(created.get({ plain: true }));
  }

  async update(uid: string, data: UpdateUserInput): Promise<UserDomain | null> {
    const row = await User.findByPk(uid);
    if (!row) return null;

    await row.update({ ...data });

    return UserMapper.toDomain(row.get({ plain: true }));
  }

  async delete(uid: string): Promise<boolean> {
    const deleted = await User.destroy({ where: { id: uid } });
    return deleted > 0;
  }
}
