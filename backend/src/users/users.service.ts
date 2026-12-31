import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { QueryUsersDto } from './dto/query-users.dto.js';
import { Prisma } from '../generated/prisma/client.js';
import { UserRole as PrismaUserRole } from '../generated/prisma/enums.js';

import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly safeUserSelect = {
    id: true,
    firstName: true,
    lastName: true,
    email: true,
    phone: true,
    role: true,
    isActive: true,
    emailVerified: true,
    createdAt: true,
    updatedAt: true,
  } satisfies Prisma.UserSelect;

  // GET CURRENT USER PROFILE
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: this.safeUserSelect,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      message: 'Profile retrieved successfully',
      user,
    };
  }

  // UPDATE CURRENT USER PROFILE
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const data: Prisma.UserUpdateInput = {};

    if (dto.firstName !== undefined) {
      data.firstName = dto.firstName;
    }

    if (dto.lastName !== undefined) {
      data.lastName = dto.lastName;
    }

    if (dto.email !== undefined) {
      data.email = dto.email.toLowerCase();
    }

    if (dto.phone !== undefined) {
      data.phone = dto.phone;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('No profile information provided');
    }

    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data,
        select: this.safeUserSelect,
      });

      return {
        message: 'Profile updated successfully',
        user,
      };
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email or phone number is already in use');
      }

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('User not found');
      }

      throw error;
    }
  }

  // CHANGE PASSWORD
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const passwordMatches = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from current password',
      );
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);

    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, authVersion: { increment: 1 } },
    });

    return {
      message: 'Password changed successfully',
    };
  }

  // ADMIN: GET ALL USERS
  async getAllUsers(query: QueryUsersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      ...(query.role && { role: query.role as PrismaUserRole }),
      ...(query.isActive !== undefined && {
        isActive: query.isActive,
      }),
      ...(query.search && {
        OR: [
          {
            firstName: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
          {
            lastName: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
          {
            email: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
          {
            phone: {
              contains: query.search,
            },
          },
        ],
      }),
    };

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: this.safeUserSelect,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),

      this.prisma.user.count({ where }),
    ]);

    return {
      message: 'Users retrieved successfully',

      data: users,

      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  // ADMIN: GET SINGLE USER
  async getUserById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: this.safeUserSelect,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      message: 'User retrieved successfully',
      user,
    };
  }

  // PREVENT REMOVING THE LAST ACTIVE ADMIN
  private async lockAdminChanges(tx: Prisma.TransactionClient) {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(7345202101)`;
  }

  private async protectLastAdmin(tx: Prisma.TransactionClient, userId: string) {
    const adminCount = await tx.user.count({
      where: {
        role: PrismaUserRole.ADMIN,
        isActive: true,
      },
    });

    if (adminCount <= 1) {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: {
          role: true,
          isActive: true,
        },
      });

      if (user && user.role === PrismaUserRole.ADMIN && user.isActive) {
        throw new ForbiddenException(
          'You cannot remove the last active administrator',
        );
      }
    }
  }

  // ADMIN: ACTIVATE OR DEACTIVATE USER
  async updateUserStatus(
    id: string,
    adminId: string,
    dto: UpdateUserStatusDto,
  ) {
    const updatedUser = await this.prisma.$transaction(async (tx) => {
      if (!dto.isActive) await this.lockAdminChanges(tx);
      const user = await tx.user.findUnique({ where: { id } });
      if (!user) throw new NotFoundException('User not found');
      if (id === adminId && !dto.isActive) {
        throw new ForbiddenException('You cannot deactivate your own account');
      }
      if (!dto.isActive) await this.protectLastAdmin(tx, id);
      return tx.user.update({
        where: { id },
        data: { isActive: dto.isActive },
        select: this.safeUserSelect,
      });
    });

    return {
      message: `User ${
        dto.isActive ? 'activated' : 'deactivated'
      } successfully`,
      user: updatedUser,
    };
  }

  // ADMIN: CHANGE USER ROLE
  async updateUserRole(id: string, adminId: string, dto: UpdateUserRoleDto) {
    const updatedUser = await this.prisma.$transaction(async (tx) => {
      if (dto.role !== PrismaUserRole.ADMIN) await this.lockAdminChanges(tx);
      const user = await tx.user.findUnique({ where: { id } });
      if (!user) throw new NotFoundException('User not found');
      if (id === adminId) {
        throw new ForbiddenException('You cannot change your own role');
      }
      if (user.role === PrismaUserRole.ADMIN && dto.role !== PrismaUserRole.ADMIN) {
        await this.protectLastAdmin(tx, id);
      }
      return tx.user.update({
        where: { id },
        data: { role: dto.role as PrismaUserRole },
        select: this.safeUserSelect,
      });
    });

    return {
      message: 'User role updated successfully',
      user: updatedUser,
    };
  }
}
