import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getCustomerDashboard(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user || user.role !== 'CUSTOMER') {
      throw new NotFoundException('Customer account not found');
    }

    const activeLaundryStatuses = [
      'PENDING',
      'CONFIRMED',
      'PROCESSING',
      'READY',
      'OUT_FOR_DELIVERY',
    ] as const;

    const activeCleaningStatuses = [
      'PENDING',
      'CONFIRMED',
      'IN_PROGRESS',
    ] as const;

    const [
      activeLaundryOrders,
      completedLaundryOrders,
      pendingLaundryOrders,
      activeCleaningBookings,
      completedCleaningBookings,
      pendingCleaningBookings,
      productOrders,
      pendingProductOrders,
      completedProductOrders,
      cart,
      unreadNotifications,
      recentNotifications,
      recentLaundryOrders,
      recentCleaningBookings,
      recentProductOrders,
      addressCount,
    ] = await Promise.all([
      this.prisma.laundryOrder.count({
        where: {
          userId,
          status: { in: [...activeLaundryStatuses] },
        },
      }),

      this.prisma.laundryOrder.count({
        where: {
          userId,
          status: 'DELIVERED',
        },
      }),

      this.prisma.laundryOrder.count({
        where: {
          userId,
          status: 'PENDING',
        },
      }),

      this.prisma.cleaningBooking.count({
        where: {
          userId,
          status: { in: [...activeCleaningStatuses] },
        },
      }),

      this.prisma.cleaningBooking.count({
        where: {
          userId,
          status: 'COMPLETED',
        },
      }),

      this.prisma.cleaningBooking.count({
        where: {
          userId,
          status: 'PENDING',
        },
      }),

      this.prisma.productOrder.count({
        where: { userId },
      }),

      this.prisma.productOrder.count({
        where: {
          userId,
          status: 'PENDING',
        },
      }),

      this.prisma.productOrder.count({
        where: {
          userId,
          status: 'DELIVERED',
        },
      }),

      this.prisma.cart.findUnique({
        where: { userId },
        include: {
          items: {
            select: {
              quantity: true,
            },
          },
        },
      }),

      this.prisma.notification.count({
        where: {
          userId,
          isRead: false,
        },
      }),

      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          message: true,
          type: true,
          isRead: true,
          createdAt: true,
        },
      }),

      this.prisma.laundryOrder.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          totalAmount: true,
          createdAt: true,
        },
      }),

      this.prisma.cleaningBooking.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          bookingNumber: true,
          status: true,
          totalAmount: true,
          scheduledAt: true,
          createdAt: true,
        },
      }),

      this.prisma.productOrder.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          totalAmount: true,
          createdAt: true,
        },
      }),

      this.prisma.address.count({
        where: { userId },
      }),
    ]);

    const cartItemCount =
      cart?.items.reduce(
        (total, item) => total + item.quantity,
        0,
      ) ?? 0;

    const recentActivities = [
      ...recentLaundryOrders.map((order) => ({
        id: order.id,
        reference: order.orderNumber,
        type: 'LAUNDRY',
        status: order.status,
        amount: order.totalAmount.toString(),
        createdAt: order.createdAt,
        description: 'Laundry order',
      })),

      ...recentCleaningBookings.map((booking) => ({
        id: booking.id,
        reference: booking.bookingNumber,
        type: 'CLEANING',
        status: booking.status,
        amount: booking.totalAmount.toString(),
        createdAt: booking.createdAt,
        description: 'Cleaning booking',
      })),

      ...recentProductOrders.map((order) => ({
        id: order.id,
        reference: order.orderNumber,
        type: 'MARKETPLACE',
        status: order.status,
        amount: order.totalAmount.toString(),
        createdAt: order.createdAt,
        description: 'Marketplace order',
      })),
    ]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime(),
      )
      .slice(0, 8);

    return {
      message: 'Customer dashboard retrieved successfully',

      customer: user,

      statistics: {
        activeLaundryOrders,
        completedLaundryOrders,
        pendingLaundryOrders,

        activeCleaningBookings,
        completedCleaningBookings,
        pendingCleaningBookings,

        totalProductOrders: productOrders,
        pendingProductOrders,
        completedProductOrders,

        totalActiveActivities:
          activeLaundryOrders + activeCleaningBookings,

        totalPendingOrders:
          pendingLaundryOrders +
          pendingCleaningBookings +
          pendingProductOrders,
      },

      cart: {
        itemCount: cartItemCount,
      },

      addresses: {
        total: addressCount,
      },

      notifications: {
        unreadCount: unreadNotifications,
        recent: recentNotifications,
      },

      recentActivities,
    };
  }


  async getAdminDashboard() {
    // Low-stock threshold: five units or fewer.
    const lowStockThreshold = 5;

    const activeLaundryStatuses = [
      'PENDING',
      'CONFIRMED',
      'PROCESSING',
      'READY',
      'OUT_FOR_DELIVERY',
    ] as const;

    const activeCleaningStatuses = [
      'PENDING',
      'CONFIRMED',
      'IN_PROGRESS',
    ] as const;

    const activeDeliveryStatuses = [
      'PENDING',
      'ASSIGNED',
      'PICKED_UP',
      'IN_TRANSIT',
    ] as const;

    const [
      totalUsers,
      totalCustomers,
      totalStaff,
      activeBranches,
      totalCleaningBookings,
      activeCleaningBookings,
      completedCleaningBookings,
      totalLaundryOrders,
      activeLaundryOrders,
      completedLaundryOrders,
      totalProducts,
      lowStockProducts,
      totalProductOrders,
      activeProductOrders,
      completedProductOrders,
      pendingPayments,
      successfulPayments,
      pendingDeliveries,
      recentLaundryOrders,
      recentCleaningBookings,
      recentProductOrders,
    ] = await Promise.all([
      this.prisma.user.count(),

      this.prisma.user.count({
        where: { role: 'CUSTOMER' },
      }),

      this.prisma.user.count({
        where: {
          role: { in: ['STAFF', 'DELIVERY_AGENT'] },
        },
      }),

      this.prisma.branch.count({
        where: { isActive: true },
      }),

      this.prisma.cleaningBooking.count(),

      this.prisma.cleaningBooking.count({
        where: {
          status: { in: [...activeCleaningStatuses] },
        },
      }),

      this.prisma.cleaningBooking.count({
        where: { status: 'COMPLETED' },
      }),

      this.prisma.laundryOrder.count(),

      this.prisma.laundryOrder.count({
        where: {
          status: { in: [...activeLaundryStatuses] },
        },
      }),

      this.prisma.laundryOrder.count({
        where: { status: 'DELIVERED' },
      }),

      this.prisma.product.count(),

      this.prisma.product.count({
        where: {
          isActive: true,
          stock: { lte: lowStockThreshold },
        },
      }),

      this.prisma.productOrder.count(),

      this.prisma.productOrder.count({
        where: {
          status: { in: [...activeLaundryStatuses] },
        },
      }),

      this.prisma.productOrder.count({
        where: { status: 'DELIVERED' },
      }),

      this.prisma.payment.count({
        where: { status: 'PENDING' },
      }),

      this.prisma.payment.count({
        where: { status: 'SUCCESSFUL' },
      }),

      this.prisma.delivery.count({
        where: {
          status: { in: [...activeDeliveryStatuses] },
        },
      }),

      this.prisma.laundryOrder.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          totalAmount: true,
          createdAt: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      }),

      this.prisma.cleaningBooking.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          bookingNumber: true,
          status: true,
          totalAmount: true,
          createdAt: true,
          scheduledAt: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      }),

      this.prisma.productOrder.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          totalAmount: true,
          createdAt: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      }),
    ]);

    const recentActivities = [
      ...recentLaundryOrders.map((order) => ({
        id: order.id,
        reference: order.orderNumber,
        type: 'LAUNDRY',
        status: order.status,
        amount: order.totalAmount.toString(),
        customerName:
          `${order.user.firstName} ${order.user.lastName}`,
        createdAt: order.createdAt,
      })),

      ...recentCleaningBookings.map((booking) => ({
        id: booking.id,
        reference: booking.bookingNumber,
        type: 'CLEANING',
        status: booking.status,
        amount: booking.totalAmount.toString(),
        customerName:
          `${booking.user.firstName} ${booking.user.lastName}`,
        scheduledAt: booking.scheduledAt,
        createdAt: booking.createdAt,
      })),

      ...recentProductOrders.map((order) => ({
        id: order.id,
        reference: order.orderNumber,
        type: 'PRODUCT',
        status: order.status,
        amount: order.totalAmount.toString(),
        customerName:
          `${order.user.firstName} ${order.user.lastName}`,
        createdAt: order.createdAt,
      })),
    ]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime(),
      )
      .slice(0, 10);

    return {
      message: 'Admin dashboard retrieved successfully',

      statistics: {
        totalUsers,
        totalCustomers,
        totalStaff,
        activeBranches,

        totalCleaningBookings,
        activeCleaningBookings,
        completedCleaningBookings,

        totalLaundryOrders,
        activeLaundryOrders,
        completedLaundryOrders,

        totalProducts,
        lowStockProducts,

        totalProductOrders,
        activeProductOrders,
        completedProductOrders,

        pendingPayments,
        successfulPayments,
        pendingDeliveries,
      },

      inventory: {
        lowStockThreshold,
      },

      recentActivities,
    };
  }

}
