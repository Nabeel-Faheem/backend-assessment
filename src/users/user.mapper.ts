import { parseUserRole } from '../common/enums/user-role.enum';
import { User } from './entities/user.entity';

export type UserModelSource = {
  id: string;
  email: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
};

export function convertToUserModel(user: UserModelSource): User {
  return {
    id: user.id,
    email: user.email,
    role: parseUserRole(user.role),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
