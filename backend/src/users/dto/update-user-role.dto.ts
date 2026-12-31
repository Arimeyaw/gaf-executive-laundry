import { IsEnum } from 'class-validator';
import { UserRole } from '../../auth/roles.enum.js';

export class UpdateUserRoleDto {
  @IsEnum(UserRole)
  role: UserRole;
}
