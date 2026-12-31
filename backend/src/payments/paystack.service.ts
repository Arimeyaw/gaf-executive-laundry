import {
  Injectable,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import {
  PaymentMethod,
  PaymentStatus,
} from '../generated/prisma/client.js';

import { PrismaService } from '../prisma/prisma.service.js';

import {
  InitializePaymentDto,
  PaymentOrderType,
} from './dto/initialize-payment.dto.js';

interface PaystackResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

interface PaystackVerificationResponse {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
    amount: number;
    currency: string;
    paid_at: string | null;
    channel: string;
  };
}

@Injectable()
export class PaystackService {
  constructor(private readonly prisma: PrismaService) {}

  private getSecretKey(): string {
    const key = process.env.PAYSTACK_SECRET_KEY;

    if (!key) {
      throw new InternalServerErrorException(
        'Paystack configuration is missing',
      );
    }

    return key;
  }

  private async paystackRequest<T>(
    endpoint: string,
    method: string = 'GET',
    body?: unknown,
  ): Promise<T> {
    try {
      const response = await fetch(
        `https://api.paystack.co${endpoint}`,
        {
          method,
          headers: {
            Authorization: `Bearer ${this.getSecretKey()}`,
            'Content-Type': 'application/json',
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
          signal: AbortSignal.timeout(20000),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.status) {
        throw new BadRequestException(
          result.message ?? 'Paystack request failed',
        );
      }

      return result as T;
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new ServiceUnavailableException(
        'Unable to communicate with Paystack. Please try again.',
      );
    }
  }

  // INITIALIZE PAYMENT

  async initializePayment(
    userId: string,
    dto: InitializePaymentDto,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.isActive) {
      throw new NotFoundException('Customer account not found');
    }

    let order: {
      id: string;
      totalAmount: any;
      status: string;
    } | null = null;

    if (dto.orderType === PaymentOrderType.LAUNDRY) {
      order = await this.prisma.laundryOrder.findFirst({
        where: {
          id: dto.orderId,
          userId,
        },
        select: {
          id: true,
          totalAmount: true,
          status: true,
        },
      });
    }

    if (dto.orderType === PaymentOrderType.PRODUCT) {
      order = await this.prisma.productOrder.findFirst({
        where: {
          id: dto.orderId,
          userId,
        },
        select: {
          id: true,
          totalAmount: true,
          status: true,
        },
      });
    }

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === 'CANCELLED') {
      throw new BadRequestException(
        'Cancelled orders cannot be paid for',
      );
    }

    const amount = Number(order.totalAmount.toString());

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Invalid order amount');
    }

    const amountInPesewas = Math.round(amount * 100);

    if (
      Math.abs(amountInPesewas / 100 - amount) > 0.000001
    ) {
      throw new BadRequestException('Invalid payment amount');
    }

    // Prevent duplicate successful payments.

    const existingSuccessfulPayment =
      await this.prisma.payment.findFirst({
        where: {
          userId,
          status: PaymentStatus.SUCCESSFUL,
          ...(dto.orderType === PaymentOrderType.LAUNDRY
            ? { laundryOrderId: order.id }
            : { productOrderId: order.id }),
        },
      });

    if (existingSuccessfulPayment) {
      throw new BadRequestException(
        'This order has already been paid for',
      );
    }

    // Prevent concurrent pending transactions.

    const existingPendingPayment =
      await this.prisma.payment.findFirst({
        where: {
          userId,
          status: PaymentStatus.PENDING,
          ...(dto.orderType === PaymentOrderType.LAUNDRY
            ? { laundryOrderId: order.id }
            : { productOrderId: order.id }),
        },
      });

    if (existingPendingPayment) {
      throw new BadRequestException(
        'A payment attempt already exists for this order. Verify its reference before starting another transaction.',
      );
    }

    const reference = `GAF-${randomUUID()}`;

    // Create pending payment before contacting Paystack.

    const payment = await this.prisma.payment.create({
      data: {
        reference,
        userId,
        amount: order.totalAmount,
        currency: 'GHS',
        method: PaymentMethod.PAYSTACK,
        status: PaymentStatus.PENDING,

        ...(dto.orderType === PaymentOrderType.LAUNDRY
          ? { laundryOrderId: order.id }
          : { productOrderId: order.id }),
      },
    });

    try {
      const frontendUrl =
        process.env.FRONTEND_URL ?? 'http://localhost:5173';

      const result =
        await this.paystackRequest<PaystackResponse>(
          '/transaction/initialize',
          'POST',
          {
            email: user.email,
            amount: amountInPesewas,
            currency: 'GHS',
            reference,
            callback_url: `${frontendUrl}/payment/callback`,
            channels: ['card', 'mobile_money'],
            metadata: {
              paymentId: payment.id,
              orderId: order.id,
              orderType: dto.orderType,
              userId,
            },
          },
        );

      return {
        message: 'Payment initialized successfully',

        payment: {
          id: payment.id,
          reference,
          amount: amount.toFixed(2),
          currency: 'GHS',
          status: PaymentStatus.PENDING,
        },

        checkoutUrl: result.data.authorization_url,
        accessCode: result.data.access_code,
      };
    } catch (error) {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
        },
      });

      throw error;
    }
  }

  // VERIFY PAYMENT

  async verifyPayment(userId: string, reference: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { reference },
    });

    if (!payment || payment.userId !== userId) {
      throw new NotFoundException('Payment not found');
    }

    // Idempotency: successful payments remain successful.

    if (payment.status === PaymentStatus.SUCCESSFUL) {
      return {
        message: 'Payment already verified',
        status: PaymentStatus.SUCCESSFUL,
        reference,
        amount: payment.amount.toString(),
        currency: payment.currency,
      };
    }

    if (payment.status !== PaymentStatus.PENDING) {
      throw new BadRequestException(
        'This payment cannot be verified in its current state',
      );
    }

    const result =
      await this.paystackRequest<PaystackVerificationResponse>(
        `/transaction/verify/${encodeURIComponent(reference)}`,
      );

    const transaction = result.data;

    // Validate the transaction against our database.

    const expectedAmount = Math.round(
      Number(payment.amount.toString()) * 100,
    );

    if (
      transaction.reference !== payment.reference ||
      transaction.amount !== expectedAmount ||
      transaction.currency !== payment.currency
    ) {
      await this.prisma.payment.updateMany({
        where: {
          id: payment.id,
          status: PaymentStatus.PENDING,
        },
        data: {
          status: PaymentStatus.FAILED,
        },
      });

      throw new BadRequestException(
        'Transaction details do not match the original payment',
      );
    }

    if (transaction.status !== 'success') {
      if (
        ['failed', 'abandoned'].includes(transaction.status)
      ) {
        await this.prisma.payment.updateMany({
          where: {
            id: payment.id,
            status: PaymentStatus.PENDING,
          },
          data: {
            status: PaymentStatus.FAILED,
          },
        });
      }

      return {
        message: 'Payment has not been completed',
        status: transaction.status,
        reference,
      };
    }

    // Only a verified Paystack success can update the payment.

    const updated = await this.prisma.payment.updateMany({
      where: {
        id: payment.id,
        status: PaymentStatus.PENDING,
      },
      data: {
        status: PaymentStatus.SUCCESSFUL,
        paidAt: transaction.paid_at
          ? new Date(transaction.paid_at)
          : new Date(),
      },
    });

    const finalPayment = await this.prisma.payment.findUnique({
      where: { id: payment.id },
    });

    if (!finalPayment) {
      throw new NotFoundException('Payment record not found');
    }

    if (
      updated.count === 0 &&
      finalPayment.status !== PaymentStatus.SUCCESSFUL
    ) {
      throw new BadRequestException(
        'Payment status changed during verification',
      );
    }

    return {
      message: 'Payment verified successfully',

      payment: {
        id: finalPayment.id,
        reference: finalPayment.reference,
        amount: finalPayment.amount.toString(),
        currency: finalPayment.currency,
        status: finalPayment.status,
        paidAt: finalPayment.paidAt,
      },
    };
  }
}
