import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';

type Input = Record<string, unknown>;
const input = (value: unknown): Input => value && typeof value === 'object' ? value as Input : {};
const positiveInt = (value: unknown, field: string) => {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) throw new BadRequestException(`${field} must be a positive whole number`);
  return number;
};
const money = (value: { toString(): string }) => value.toString();

@Injectable()
export class CustomerService {
  constructor(private readonly prisma: PrismaService) {}

  async getCleaningServices() {
    const rows = await this.prisma.cleaningService.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
    return rows.map(row => ({ ...row, price: money(row.price) }));
  }

  async createCleaningBooking(userId: string, raw: unknown) {
    const data = input(raw);
    const branchId = typeof data.branchId === 'string' ? data.branchId : '';
    const scheduledAt = typeof data.scheduledAt === 'string' ? new Date(data.scheduledAt) : new Date('invalid');
    const notes = typeof data.notes === 'string' ? data.notes.trim().slice(0, 1000) : undefined;
    if (!branchId || Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) throw new BadRequestException('Choose a branch and a future booking date');
    if (!Array.isArray(data.items) || data.items.length === 0) throw new BadRequestException('Choose at least one cleaning service');
    const requested = data.items.map((row) => {
      const item = input(row);
      return { serviceId: typeof item.serviceId === 'string' ? item.serviceId : '', quantity: positiveInt(item.quantity, 'Quantity') };
    });
    const ids = [...new Set(requested.map(item => item.serviceId).filter(Boolean))];
    if (ids.length !== requested.length) throw new BadRequestException('Invalid cleaning service selection');
    const [branch, services] = await Promise.all([
      this.prisma.branch.findFirst({ where: { id: branchId, isActive: true } }),
      this.prisma.cleaningService.findMany({ where: { id: { in: ids }, isActive: true } }),
    ]);
    if (!branch) throw new NotFoundException('Selected branch is unavailable');
    if (services.length !== ids.length) throw new NotFoundException('A selected cleaning service is unavailable');
    const byId = new Map(services.map(service => [service.id, service]));
    const totalAmount = requested.reduce((sum, item) => sum + Number(byId.get(item.serviceId)!.price) * item.quantity, 0).toFixed(2);
    const booking = await this.prisma.cleaningBooking.create({
      data: {
        bookingNumber: `GAF-CLN-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`,
        userId, branchId, scheduledAt, notes, totalAmount,
        items: { create: requested.map(item => ({ serviceId: item.serviceId, quantity: item.quantity, unitPrice: byId.get(item.serviceId)!.price })) },
      },
      include: { branch: true, items: { include: { service: true } } },
    });
    return { message: 'Cleaning booking submitted successfully', booking: { ...booking, totalAmount: money(booking.totalAmount), items: booking.items.map(item => ({ ...item, unitPrice: money(item.unitPrice), service: { ...item.service, price: money(item.service.price) } })) } };
  }

  async getCleaningBookings(userId: string) {
    const rows = await this.prisma.cleaningBooking.findMany({ where: { userId }, include: { branch: true, items: { include: { service: true } } }, orderBy: { createdAt: 'desc' } });
    return rows.map(row => ({ ...row, totalAmount: money(row.totalAmount), items: row.items.map(item => ({ ...item, unitPrice: money(item.unitPrice), service: { ...item.service, price: money(item.service.price) } })) }));
  }

  async getProducts() {
    const rows = await this.prisma.product.findMany({ where: { isActive: true }, include: { category: true }, orderBy: { name: 'asc' } });
    return rows.map(row => ({ ...row, price: money(row.price) }));
  }

  private async cartFor(userId: string) {
    return this.prisma.cart.upsert({ where: { userId }, create: { userId }, update: {}, include: { items: { include: { product: { include: { category: true } } }, orderBy: { product: { name: 'asc' } } } } });
  }

  async getCart(userId: string) { return this.serializeCart(await this.cartFor(userId)); }

  private serializeCart(cart: Awaited<ReturnType<CustomerService['cartFor']>>) {
    const items = cart.items.map(item => ({ ...item, product: { ...item.product, price: money(item.product.price) } }));
    return { id: cart.id, items, itemCount: items.reduce((count, item) => count + item.quantity, 0), subtotal: items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0).toFixed(2) };
  }

  async addCartItem(userId: string, raw: unknown) {
    const data = input(raw); const productId = typeof data.productId === 'string' ? data.productId : '';
    const quantity = positiveInt(data.quantity ?? 1, 'Quantity');
    const [cart, product] = await Promise.all([this.cartFor(userId), this.prisma.product.findFirst({ where: { id: productId, isActive: true } })]);
    if (!product) throw new NotFoundException('Product is unavailable');
    const existing = await this.prisma.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId } } });
    if (quantity + (existing?.quantity ?? 0) > product.stock) throw new BadRequestException('Requested quantity exceeds available stock');
    await this.prisma.cartItem.upsert({ where: { cartId_productId: { cartId: cart.id, productId } }, create: { cartId: cart.id, productId, quantity }, update: { quantity: { increment: quantity } } });
    return this.getCart(userId);
  }

  async updateCartItem(userId: string, productId: string, raw: unknown) {
    const data = input(raw); const quantity = Number(data.quantity);
    const cart = await this.cartFor(userId);
    const item = await this.prisma.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId } }, include: { product: true } });
    if (!item) throw new NotFoundException('Cart item not found');
    if (!Number.isInteger(quantity) || quantity < 0) throw new BadRequestException('Quantity must be zero or a positive whole number');
    if (quantity > item.product.stock) throw new BadRequestException('Requested quantity exceeds available stock');
    if (quantity === 0) await this.prisma.cartItem.delete({ where: { id: item.id } });
    else await this.prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
    return this.getCart(userId);
  }

  async checkout(userId: string, raw: unknown) {
    const branchId = typeof input(raw).branchId === 'string' ? input(raw).branchId as string : '';
    const addressId = typeof input(raw).addressId === 'string' ? input(raw).addressId as string : '';
    const [cart, branch, address] = await Promise.all([
      this.cartFor(userId),
      this.prisma.branch.findFirst({ where: { id: branchId, isActive: true } }),
      this.prisma.address.findFirst({ where: { id: addressId, userId } }),
    ]);
    if (!branch || !address) throw new BadRequestException('Select an available branch and one of your saved addresses');
    if (!cart.items.length) throw new BadRequestException('Your cart is empty');
    const total = cart.items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);
    const order = await this.prisma.$transaction(async tx => {
      for (const item of cart.items) {
        const changed = await tx.product.updateMany({ where: { id: item.productId, isActive: true, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
        if (changed.count !== 1) throw new BadRequestException(`${item.product.name} no longer has enough stock`);
      }
      const created = await tx.productOrder.create({ data: {
        orderNumber: `GAF-PRD-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`, userId, branchId, totalAmount: total.toFixed(2),
        items: { create: cart.items.map(item => ({ productId: item.productId, quantity: item.quantity, unitPrice: item.product.price })) },
        delivery: { create: { deliveryAddress: `${address.addressLine}, ${address.city}, ${address.region}${address.landmark ? ` (${address.landmark})` : ''}` } },
      }, include: { branch: true, items: { include: { product: true } }, delivery: true } });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    });
    return { message: 'Order placed successfully', order: { ...order, totalAmount: money(order.totalAmount), items: order.items.map(item => ({ ...item, unitPrice: money(item.unitPrice), product: { ...item.product, price: money(item.product.price) } })) } };
  }

  async getOrders(userId: string) {
    const [products, laundry] = await Promise.all([
      this.prisma.productOrder.findMany({ where: { userId }, include: { branch: true, items: { include: { product: true } }, delivery: true, payments: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' } }),
      this.prisma.laundryOrder.findMany({ where: { userId }, include: { branch: true, items: { include: { package: true } }, payments: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' } }),
    ]);
    return [...products.map(row => ({ ...row, type: 'PRODUCT', totalAmount: money(row.totalAmount), items: row.items.map(item => ({ ...item, unitPrice: money(item.unitPrice), product: { ...item.product, price: money(item.product.price) } })) })), ...laundry.map(row => ({ ...row, type: 'LAUNDRY', totalAmount: money(row.totalAmount), items: row.items.map(item => ({ ...item, unitPrice: money(item.unitPrice), package: { ...item.package, price: money(item.package.price) } })) }))].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getNotifications(userId: string) { return this.prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 }); }
  async markNotificationRead(userId: string, id: string) {
    const result = await this.prisma.notification.updateMany({ where: { id, userId }, data: { isRead: true } });
    if (!result.count) throw new NotFoundException('Notification not found');
    return { message: 'Notification marked as read' };
  }
}
