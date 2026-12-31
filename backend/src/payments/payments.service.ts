import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import {
  PaymentStatus,
  PaymentMethod,
} from '../generated/prisma/client.js';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  private checkRole(role: string) {
    if (!['ADMIN', 'MANAGER'].includes(role)) {
      throw new ForbiddenException(
        'Only administrators and managers can manage payments',
      );
    }
  }

  // PAYMENT STATISTICS

  async getStatistics(role: string) {
    this.checkRole(role);

    const [
      totalPayments,
      pendingPayments,
      successfulPayments,
      failedPayments,
      refundedPayments,
      totals,
    ] = await Promise.all([
      this.prisma.payment.count(),

      this.prisma.payment.count({
        where: { status: PaymentStatus.PENDING },
      }),

      this.prisma.payment.count({
        where: { status: PaymentStatus.SUCCESSFUL },
      }),

      this.prisma.payment.count({
        where: { status: PaymentStatus.FAILED },
      }),

      this.prisma.payment.count({
        where: { status: PaymentStatus.REFUNDED },
      }),

      this.prisma.payment.aggregate({
        where: {
          status: PaymentStatus.SUCCESSFUL,
        },
        _sum: {
          amount: true,
        },
      }),
    ]);

    return {
      totalPayments,
      pendingPayments,
      successfulPayments,
      failedPayments,
      refundedPayments,
      successfulRevenue: totals._sum.amount?.toString() ?? '0',
      currency: 'GHS',
    };
  }

  // PAGINATED PAYMENT RECORDS

  async getPayments(
    role: string,
    query: {
      page?: string;
      limit?: string;
      search?: string;
      status?: string;
      method?: string;
    },
  ) {
    this.checkRole(role);

    const page = Math.max(1, Number(query.page) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(query.limit) || 10),
    );

    const skip = (page - 1) * limit;

    if (
      query.status &&
      !Object.values(PaymentStatus).includes(
        query.status as PaymentStatus,
      )
    ) {
      throw new BadRequestException('Invalid payment status');
    }

    if (
      query.method &&
      !Object.values(PaymentMethod).includes(
        query.method as PaymentMethod,
      )
    ) {
      throw new BadRequestException('Invalid payment method');
    }

    const where: any = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.method) {
      where.method = query.method;
    }

    if (query.search?.trim()) {
      const search = query.search.trim();

      const customers = await this.prisma.user.findMany({
        where: {
          OR: [
            {
              firstName: {
                contains: search,
                mode: 'insensitive',
              },
            },
            {
              lastName: {
                contains: search,
                mode: 'insensitive',
              },
            },
            {
              email: {
                contains: search,
                mode: 'insensitive',
              },
            },
          ],
        },
        select: {
          id: true,
        },
      });

      where.OR = [
        {
          reference: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          userId: {
            in: customers.map((customer) => customer.id),
          },
        },
      ];
    }

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          laundryOrder: true,
          productOrder: true,
        },
      }),

      this.prisma.payment.count({ where }),
    ]);

    const customerIds = [
      ...new Set(payments.map((payment) => payment.userId)),
    ];

    const customers = await this.prisma.user.findMany({
      where: {
        id: {
          in: customerIds,
        },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
      },
    });

    const customerMap = new Map(
      customers.map((customer) => [customer.id, customer]),
    );

    return {
      payments: payments.map((payment) => ({
        ...payment,
        amount: payment.amount.toString(),
        customer: customerMap.get(payment.userId) ?? null,
      })),

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // SINGLE PAYMENT DETAILS

  async getPayment(id: string, role: string) {
    this.checkRole(role);

    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        laundryOrder: true,
        productOrder: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    const customer = await this.prisma.user.findUnique({
      where: {
        id: payment.userId,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
      },
    });

    return {
      ...payment,
      amount: payment.amount.toString(),
      customer,
    };
  }

  // SECURE PAYMENT STATUS UPDATE

  async updateStatus(
    id: string,
    status: PaymentStatus,
    role: string,
  ) {
    this.checkRole(role);

    if (!Object.values(PaymentStatus).includes(status)) {
      throw new BadRequestException('Invalid payment status');
    }

    const payment = await this.prisma.payment.findUnique({
      where: { id },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.method === PaymentMethod.PAYSTACK) {
      throw new BadRequestException(
        'Paystack payment statuses can only change after provider verification.',
      );
    }

    // Prevent duplicate status changes.

    if (payment.status === status) {
      throw new BadRequestException(
        `Payment is already ${status}`,
      );
    }

    // Only pending payments can become successful or failed.
    // Successful payments can subsequently be refunded.

    const allowedTransitions: Record<string, PaymentStatus[]> = {
      PENDING: [
        PaymentStatus.SUCCESSFUL,
        PaymentStatus.FAILED,
      ],

      SUCCESSFUL: [
        PaymentStatus.REFUNDED,
      ],
    };

    const allowed = allowedTransitions[payment.status] ?? [];

    if (!allowed.includes(status)) {
      throw new BadRequestException(
        `Payment cannot transition from ${payment.status} to ${status}`,
      );
    }

    const updated = await this.prisma.payment.update({
      where: { id },

      data: {
        status,

        ...(status === PaymentStatus.SUCCESSFUL
          ? { paidAt: new Date() }
          : {}),
      },
    });

    return {
      message: 'Payment status updated successfully',

      payment: {
        ...updated,
        amount: updated.amount.toString(),
      },
    };
  }
}
