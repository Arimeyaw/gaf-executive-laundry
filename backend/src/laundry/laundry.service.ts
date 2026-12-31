import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';

import { CreateLaundryPackageDto } from './dto/create-laundry-package.dto.js';

import { CreateLaundryOrderDto } from './dto/create-laundry-order.dto.js';
import { UpdateLaundryPackageDto } from './dto/update-laundry-package.dto.js';

@Injectable()
export class LaundryService {
  constructor(private readonly prisma: PrismaService) {}

  // GET ALL ACTIVE PACKAGES

  async getPackages(category?: string) {
    const packages = await this.prisma.laundryPackage.findMany({
      where: {
        isActive: true,

        ...(category && category !== 'ALL' ? { category } : {}),
      },

      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });

    return packages.map((item) => ({
      ...item,
      price: item.price.toString(),
    }));
  }

  async getAdminPackages(role: string) {
    this.checkPackageManagementRole(role);
    const packages = await this.prisma.laundryPackage.findMany({ orderBy: [{ isActive: 'desc' }, { isFeatured: 'desc' }, { createdAt: 'desc' }] });
    return packages.map(item => ({ ...item, price: item.price.toString() }));
  }

  // GET SINGLE PACKAGE

  async getPackage(id: string) {
    const item = await this.prisma.laundryPackage.findFirst({
      where: {
        id,
        isActive: true,
      },
    });

    if (!item) {
      throw new NotFoundException('Laundry package not found');
    }

    return {
      ...item,
      price: item.price.toString(),
    };
  }

  async getGarmentPassport(token: string) {
    if (!token || token.length < 20 || token.length > 100) throw new NotFoundException('Garment passport not found');
    const order = await this.prisma.laundryOrder.findUnique({
      where: { passportToken: token },
      include: {
        branch: { select: { name: true, city: true } },
        items: { include: { package: { select: { name: true, category: true } } } },
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!order) throw new NotFoundException('Garment passport not found');
    return {
      orderNumber: order.orderNumber,
      status: order.status,
      createdAt: order.createdAt,
      pickupDate: order.pickupDate,
      deliveryDate: order.deliveryDate,
      branch: order.branch,
      careNotes: order.notes,
      items: order.items.map(item => ({ name: item.package.name, category: item.package.category, quantity: item.quantity })),
      updates: order.statusHistory.map(update => ({ status: update.status, note: update.note, createdAt: update.createdAt })),
    };
  }

  // GET ACTIVE BRANCHES

  async getBranches() {
    return this.prisma.branch.findMany({
      where: {
        isActive: true,
      },

      select: {
        id: true,
        name: true,
        address: true,
        city: true,
        region: true,
        phone: true,
      },

      orderBy: {
        name: 'asc',
      },
    });
  }

  // CREATE PACKAGE

  async createPackage(dto: CreateLaundryPackageDto, role: string) {
    this.checkPackageManagementRole(role);

    const allowedCategories = [
      'WASHING_DRYING',
      'WASHING_IRONING',
      'IRONING',
      'DRY_CLEANING',
      'FOLDING',
      'PREMIUM_CARE',
    ];

    if (!allowedCategories.includes(dto.category)) {
      throw new BadRequestException('Invalid laundry category');
    }

    const item = await this.prisma.laundryPackage.create({
      data: {
        name: dto.name,
        description: dto.description,
        category: dto.category,
        price: dto.price,
        includes: dto.includes ?? [],
        turnaroundHours: dto.turnaroundHours,
        imageUrl: dto.imageUrl,
        isFeatured: dto.isFeatured ?? false,
      },
    });

    return {
      message: 'Laundry package created successfully',
      package: {
        ...item,
        price: item.price.toString(),
      },
    };
  }

  private checkPackageManagementRole(role: string) {
    if (!['ADMIN', 'MANAGER'].includes(role)) throw new ForbiddenException('Only administrators and managers can manage laundry packages');
  }

  async updatePackage(id: string, dto: UpdateLaundryPackageDto, role: string) {
    this.checkPackageManagementRole(role);
    const allowedCategories = ['WASHING_DRYING', 'WASHING_IRONING', 'IRONING', 'DRY_CLEANING', 'FOLDING', 'PREMIUM_CARE'];
    if (dto.category && !allowedCategories.includes(dto.category)) throw new BadRequestException('Invalid laundry category');
    if (!Object.keys(dto).length) throw new BadRequestException('Provide package information to update');
    try {
      const item = await this.prisma.laundryPackage.update({ where: { id }, data: dto });
      return { message: 'Laundry package updated successfully', package: { ...item, price: item.price.toString() } };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Laundry package not found');
      throw error;
    }
  }

  async setPackageStatus(id: string, isActive: boolean | undefined, role: string) {
    this.checkPackageManagementRole(role);
    if (typeof isActive !== 'boolean') throw new BadRequestException('isActive must be a boolean');
    let item;
    try { item = await this.prisma.laundryPackage.update({ where: { id }, data: { isActive } }); }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Laundry package not found'); throw error; }
    return { message: `Laundry package ${isActive ? 'activated' : 'deactivated'} successfully`, package: { ...item, price: item.price.toString() } };
  }

  // CREATE CUSTOMER ORDER

  async createOrder(userId: string, dto: CreateLaundryOrderDto) {
    const packageItem = await this.prisma.laundryPackage.findFirst({
      where: {
        id: dto.packageId,
        isActive: true,
      },
    });

    if (!packageItem) {
      throw new NotFoundException('Laundry package is unavailable');
    }

    const branch = await this.prisma.branch.findFirst({
      where: {
        id: dto.branchId,
        isActive: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Selected branch is unavailable');
    }

    let pickupDate: Date | undefined;

    if (dto.pickupDate) {
      pickupDate = new Date(dto.pickupDate);

      if (Number.isNaN(pickupDate.getTime())) {
        throw new BadRequestException('Invalid pickup date');
      }

      if (pickupDate.getTime() <= Date.now()) {
        throw new BadRequestException('Pickup date must be in the future');
      }
    }

    // Calculate price on the server.
    // Never trust prices supplied by the frontend.

    const totalAmount = packageItem.price.mul(dto.quantity);

    const orderNumber = `GAF-LND-${Date.now()}-${randomUUID()
      .slice(0, 8)
      .toUpperCase()}`;

    const order = await this.prisma.$transaction(async (tx) => {
      return tx.laundryOrder.create({
        data: {
          orderNumber,
          userId,
          branchId: branch.id,
          status: 'PENDING',
          pickupDate,
          totalAmount,
          notes: dto.notes,

          items: {
            create: {
              packageId: packageItem.id,
              quantity: dto.quantity,
              unitPrice: packageItem.price,
            },
          },

          statusHistory: {
            create: {
              status: 'PENDING',
              note: 'Laundry order submitted',
            },
          },
        },

        include: {
          branch: true,

          items: {
            include: {
              package: true,
            },
          },

          statusHistory: true,
        },
      });
    });

    return {
      message: 'Laundry booking submitted successfully',

      order: {
        ...order,
        totalAmount: order.totalAmount.toString(),

        items: order.items.map((item) => ({
          ...item,
          unitPrice: item.unitPrice.toString(),
          package: {
            ...item.package,
            price: item.package.price.toString(),
          },
        })),
      },
    };
  }

  // CUSTOMER ORDER HISTORY

  async getMyOrders(userId: string) {
    const orders = await this.prisma.laundryOrder.findMany({
      where: {
        userId,
      },

      include: {
        branch: true,

        items: {
          include: {
            package: true,
          },
        },

        statusHistory: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },

      orderBy: {
        createdAt: 'desc',
      },
    });

    return orders.map((order) => ({
      ...order,
      totalAmount: order.totalAmount.toString(),

      items: order.items.map((item) => ({
        ...item,
        unitPrice: item.unitPrice.toString(),
        package: {
          ...item.package,
          price: item.package.price.toString(),
        },
      })),
    }));
  }
}
