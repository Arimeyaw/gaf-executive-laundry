import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

import { CreateAddressDto } from './dto/create-address.dto.js';
import { UpdateAddressDto } from './dto/update-address.dto.js';

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  // CREATE ADDRESS
  async createAddress(userId: string, dto: CreateAddressDto) {
    const address = await this.prisma.$transaction(async (tx) => {
      const count = await tx.address.count({
        where: { userId },
      });

      const makeDefault = dto.isDefault === true || count === 0;

      if (makeDefault) {
        await tx.address.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId,
          label: dto.label,
          addressLine: dto.addressLine,
          city: dto.city,
          region: dto.region,
          landmark: dto.landmark,
          isDefault: makeDefault,
        },
      });
    });

    return {
      message: 'Address created successfully',
      address,
    };
  }

  // GET ALL USER ADDRESSES
  async getMyAddresses(userId: string) {
    const addresses = await this.prisma.address.findMany({
      where: { userId },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    return {
      message: 'Addresses retrieved successfully',
      data: addresses,
      total: addresses.length,
    };
  }

  // GET SINGLE ADDRESS
  async getAddressById(userId: string, id: string) {
    const address = await this.prisma.address.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    return {
      message: 'Address retrieved successfully',
      address,
    };
  }

  // UPDATE ADDRESS
  async updateAddress(
    userId: string,
    id: string,
    dto: UpdateAddressDto,
  ) {
    const existingAddress = await this.prisma.address.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!existingAddress) {
      throw new NotFoundException('Address not found');
    }

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException(
        'Provide at least one field to update',
      );
    }

    const address = await this.prisma.$transaction(async (tx) => {
      if (dto.isDefault === true) {
        await tx.address.updateMany({
          where: {
            userId,
            id: { not: id },
          },
          data: { isDefault: false },
        });
      }

      return tx.address.update({
        where: { id },
        data: {
          ...(dto.label !== undefined && { label: dto.label }),
          ...(dto.addressLine !== undefined && {
            addressLine: dto.addressLine,
          }),
          ...(dto.city !== undefined && { city: dto.city }),
          ...(dto.region !== undefined && { region: dto.region }),
          ...(dto.landmark !== undefined && {
            landmark: dto.landmark,
          }),
          ...(dto.isDefault !== undefined && {
            isDefault: dto.isDefault,
          }),
        },
      });
    });

    return {
      message: 'Address updated successfully',
      address,
    };
  }

  // DELETE ADDRESS
  async deleteAddress(userId: string, id: string) {
    const address = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.address.findFirst({
        where: {
          id,
          userId,
        },
      });

      if (!existing) {
        throw new NotFoundException('Address not found');
      }

      const deleted = await tx.address.delete({
        where: { id },
      });

      let newDefault = null;

      if (existing.isDefault) {
        newDefault = await tx.address.findFirst({
          where: { userId },
          orderBy: { createdAt: 'asc' },
        });

        if (newDefault) {
          newDefault = await tx.address.update({
            where: { id: newDefault.id },
            data: { isDefault: true },
          });
        }
      }

      return {
        deleted,
        newDefault,
      };
    });

    return {
      message: 'Address deleted successfully',
      address: address.deleted,
      newDefaultAddress: address.newDefault,
    };
  }

  // SET DEFAULT ADDRESS
  async setDefaultAddress(userId: string, id: string) {
    const address = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.address.findFirst({
        where: {
          id,
          userId,
        },
      });

      if (!existing) {
        throw new NotFoundException('Address not found');
      }

      await tx.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });

      return tx.address.update({
        where: { id },
        data: { isDefault: true },
      });
    });

    return {
      message: 'Default address updated successfully',
      address,
    };
  }
}
