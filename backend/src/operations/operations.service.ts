import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, DeliveryStatus, OrderStatus, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

type Data = Record<string, unknown>;
const object = (value: unknown): Data => value && typeof value === 'object' ? value as Data : {};
const text = (data: Data, key: string, max = 150): string => {
  const value = data[key];
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new BadRequestException(`${key} is required and must be ${max} characters or fewer`);
  return value.trim();
};
const nullableText = (value: unknown, key: string, max = 150): string | null => {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.trim().length > max) throw new BadRequestException(`${key} must be ${max} characters or fewer`);
  return value.trim();
};
const enumValue = <T extends string>(value: unknown, values: readonly T[], field: string): T => {
  if (typeof value !== 'string' || !values.includes(value as T)) throw new BadRequestException(`${field} is invalid`);
  return value as T;
};
const priceNumber = (value: Prisma.Decimal) => value.toString();

@Injectable()
export class OperationsService {
  constructor(private readonly prisma: PrismaService) {}

  getBranches() { return this.prisma.branch.findMany({ orderBy: [{ isActive: 'desc' }, { name: 'asc' }] }); }
  async createBranch(raw: unknown) {
    const data = object(raw);
    try { return await this.prisma.branch.create({ data: { name: text(data, 'name'), code: text(data, 'code', 20).toUpperCase(), address: text(data, 'address'), city: text(data, 'city', 100), region: text(data, 'region', 100), phone: nullableText(data.phone, 'phone', 30), email: nullableText(data.email, 'email', 254) } }); }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Branch code is already in use'); throw error; }
  }
  async updateBranch(id: string, raw: unknown) {
    const data = object(raw); const patch: Prisma.BranchUpdateInput = {};
    for (const key of ['name', 'address', 'city', 'region'] as const) if (key in data) patch[key] = text(data, key, key === 'name' ? 150 : 150);
    if ('code' in data) patch.code = text(data, 'code', 20).toUpperCase();
    if ('phone' in data) patch.phone = nullableText(data.phone, 'phone', 30);
    if ('email' in data) patch.email = nullableText(data.email, 'email', 254);
    if (!Object.keys(patch).length) throw new BadRequestException('Provide branch details to update');
    try { return await this.prisma.branch.update({ where: { id }, data: patch }); }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Branch not found'); if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Branch code is already in use'); throw error; }
  }
  async setBranchStatus(id: string, raw: unknown) {
    const isActive = object(raw).isActive;
    if (typeof isActive !== 'boolean') throw new BadRequestException('isActive must be a boolean');
    try { return await this.prisma.branch.update({ where: { id }, data: { isActive } }); }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Branch not found'); throw error; }
  }

  async getCleaningBookings(status?: string) {
    const where = status ? { status: enumValue(status, Object.values(BookingStatus), 'Booking status') } : {};
    const rows = await this.prisma.cleaningBooking.findMany({ where, include: { user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } }, branch: true, items: { include: { service: true } } }, orderBy: { createdAt: 'desc' }, take: 250 });
    return rows.map(row => ({ ...row, totalAmount: priceNumber(row.totalAmount), items: row.items.map(item => ({ ...item, unitPrice: priceNumber(item.unitPrice), service: { ...item.service, price: priceNumber(item.service.price) } })) }));
  }
  async updateCleaningBookingStatus(id: string, raw: unknown) {
    const status = enumValue(object(raw).status, Object.values(BookingStatus), 'Booking status');
    const booking = await this.prisma.cleaningBooking.findUnique({ where: { id }, select: { id: true, bookingNumber: true, userId: true, status: true } });
    if (!booking) throw new NotFoundException('Cleaning booking not found');
    if (booking.status === status) return { message: 'Booking status is unchanged' };
    const updated = await this.prisma.$transaction(async tx => {
      const row = await tx.cleaningBooking.update({ where: { id }, data: { status } });
      await tx.notification.create({ data: { userId: booking.userId, title: 'Cleaning booking updated', message: `Booking ${booking.bookingNumber} is now ${status.replaceAll('_', ' ').toLowerCase()}.`, type: 'BOOKING' } });
      return row;
    });
    return { message: 'Cleaning booking status updated', booking: { ...updated, totalAmount: priceNumber(updated.totalAmount) } };
  }

  async getLaundryOrders(status?: string) {
    const where = status ? { status: enumValue(status, Object.values(OrderStatus), 'Order status') } : {};
    const rows = await this.prisma.laundryOrder.findMany({ where, include: { user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } }, branch: true, items: { include: { package: true } }, payments: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' }, take: 250 });
    return rows.map(row => ({ ...row, totalAmount: priceNumber(row.totalAmount), items: row.items.map(item => ({ ...item, unitPrice: priceNumber(item.unitPrice), package: { ...item.package, price: priceNumber(item.package.price) } })) }));
  }
  async updateLaundryOrderStatus(id: string, raw: unknown) {
    const status = enumValue(object(raw).status, Object.values(OrderStatus), 'Order status');
    const order = await this.prisma.laundryOrder.findUnique({ where: { id }, select: { id: true, orderNumber: true, userId: true, status: true } });
    if (!order) throw new NotFoundException('Laundry order not found');
    if (order.status === status) return { message: 'Order status is unchanged' };
    const updated = await this.prisma.$transaction(async tx => {
      const row = await tx.laundryOrder.update({ where: { id }, data: { status } });
      const timelineNote: Record<OrderStatus, string> = {
        PENDING: 'We received your laundry order.',
        CONFIRMED: 'Your laundry order has been confirmed.',
        PROCESSING: 'Your garments are being cared for by our team.',
        READY: 'Your laundry is ready.',
        OUT_FOR_DELIVERY: 'Your laundry is on the way.',
        DELIVERED: 'Your laundry has been delivered.',
        CANCELLED: 'Your laundry order was cancelled.',
      };
      await tx.laundryStatusHistory.create({ data: { orderId: id, status, note: timelineNote[status] } });
      await tx.notification.create({ data: { userId: order.userId, title: 'Laundry order updated', message: `Order ${order.orderNumber} is now ${status.replaceAll('_', ' ').toLowerCase()}.`, type: 'ORDER' } });
      return row;
    });
    return { message: 'Laundry order status updated', order: { ...updated, totalAmount: priceNumber(updated.totalAmount) } };
  }

  async addLaundryPassportUpdate(id: string, raw: unknown) {
    const note = text(object(raw), 'note', 500);
    if (note.length < 3) throw new BadRequestException('Passport update must be at least 3 characters');
    const order = await this.prisma.laundryOrder.findUnique({ where: { id }, select: { id: true, userId: true, orderNumber: true, status: true } });
    if (!order) throw new NotFoundException('Laundry order not found');
    const update = await this.prisma.$transaction(async tx => {
      const row = await tx.laundryStatusHistory.create({ data: { orderId: id, status: order.status, note } });
      await tx.notification.create({ data: { userId: order.userId, title: 'Garment care update', message: `A new update was added to laundry order ${order.orderNumber}.`, type: 'ORDER' } });
      return row;
    });
    return { message: 'Passport update added and customer notified', update };
  }

  async getProductOrders(status?: string) {
    const where = status ? { status: enumValue(status, Object.values(OrderStatus), 'Order status') } : {};
    const rows = await this.prisma.productOrder.findMany({ where, include: { user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } }, branch: true, items: { include: { product: true } }, delivery: true, payments: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' }, take: 250 });
    return rows.map(row => ({ ...row, totalAmount: priceNumber(row.totalAmount), items: row.items.map(item => ({ ...item, unitPrice: priceNumber(item.unitPrice), product: { ...item.product, price: priceNumber(item.product.price) } })) }));
  }
  async updateProductOrderStatus(id: string, raw: unknown) {
    const status = enumValue(object(raw).status, Object.values(OrderStatus), 'Order status');
    const order = await this.prisma.productOrder.findUnique({ where: { id }, select: { id: true, orderNumber: true, userId: true, status: true } });
    if (!order) throw new NotFoundException('Product order not found');
    if (order.status === status) return { message: 'Order status is unchanged' };
    const updated = await this.prisma.$transaction(async tx => {
      const row = await tx.productOrder.update({ where: { id }, data: { status } });
      await tx.notification.create({ data: { userId: order.userId, title: 'Shop order updated', message: `Order ${order.orderNumber} is now ${status.replaceAll('_', ' ').toLowerCase()}.`, type: 'ORDER' } });
      return row;
    });
    return { message: 'Product order status updated', order: { ...updated, totalAmount: priceNumber(updated.totalAmount) } };
  }

  async getDeliveries(status?: string) {
    const where = status ? { status: enumValue(status, Object.values(DeliveryStatus), 'Delivery status') } : {};
    return this.prisma.delivery.findMany({ where, include: {
      laundryOrder: { include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        items: { include: { package: { select: { name: true } } } },
      } },
      productOrder: { include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        items: { include: { product: { select: { name: true } } } },
      } },
    }, orderBy: { createdAt: 'desc' }, take: 250 });
  }
  async updateDeliveryStatus(id: string, raw: unknown) {
    const status = enumValue(object(raw).status, Object.values(DeliveryStatus), 'Delivery status');
    const delivery = await this.prisma.delivery.findUnique({ where: { id }, include: { laundryOrder: { select: { id: true, userId: true, orderNumber: true } }, productOrder: { select: { id: true, userId: true, orderNumber: true } } } });
    if (!delivery) throw new NotFoundException('Delivery not found');
    const orderStatus = status === 'DELIVERED' ? OrderStatus.DELIVERED : status === 'IN_TRANSIT' || status === 'PICKED_UP' ? OrderStatus.OUT_FOR_DELIVERY : undefined;
    const updated = await this.prisma.$transaction(async tx => {
      const row = await tx.delivery.update({ where: { id }, data: { status, ...(status === 'DELIVERED' ? { deliveredAt: new Date() } : {}) } });
      if (delivery.laundryOrder && orderStatus) await tx.laundryOrder.update({ where: { id: delivery.laundryOrder.id }, data: { status: orderStatus } });
      if (delivery.productOrder && orderStatus) await tx.productOrder.update({ where: { id: delivery.productOrder.id }, data: { status: orderStatus } });
      const parent = delivery.laundryOrder ?? delivery.productOrder;
      if (parent) await tx.notification.create({ data: { userId: parent.userId, title: 'Delivery updated', message: `Delivery for ${parent.orderNumber} is now ${status.replaceAll('_', ' ').toLowerCase()}.`, type: 'DELIVERY' } });
      return row;
    });
    return { message: 'Delivery status updated', delivery: updated };
  }
}
