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
    return this.prisma.cart.upsert({ where: { userId }, create: { userId }, update: {}, include: { items: { include: { product: { include: { category: true } }, laundryPackage: true } } } });
  }

  async getCart(userId: string) { return this.serializeCart(await this.cartFor(userId)); }

  private serializeCart(cart: Awaited<ReturnType<CustomerService['cartFor']>>) {
    const items = cart.items.map(item => {
      const itemType = item.product ? 'PRODUCT' : 'LAUNDRY';
      const itemPrice = item.product?.price ?? item.laundryPackage?.price;
      return {
        ...item,
        itemType,
        product: item.product ? { ...item.product, price: money(item.product.price) } : null,
        laundryPackage: item.laundryPackage ? { ...item.laundryPackage, price: money(item.laundryPackage.price) } : null,
        unitPrice: itemPrice ? money(itemPrice) : '0.00',
        lineTotal: itemPrice ? (Number(itemPrice) * item.quantity).toFixed(2) : '0.00',
      };
    });
    return { id: cart.id, items, itemCount: items.reduce((count, item) => count + item.quantity, 0), subtotal: items.reduce((sum, item) => sum + Number(item.lineTotal), 0).toFixed(2) };
  }

  async addCartItem(userId: string, raw: unknown) {
    const data = input(raw);
    const productId = typeof data.productId === 'string' ? data.productId : '';
    const laundryPackageId = typeof data.laundryPackageId === 'string' ? data.laundryPackageId : '';
    if (Boolean(productId) === Boolean(laundryPackageId)) throw new BadRequestException('Select one product or laundry package to add');
    const quantity = positiveInt(data.quantity ?? 1, 'Quantity');
    const cart = await this.cartFor(userId);
    if (productId) {
      const product = await this.prisma.product.findFirst({ where: { id: productId, isActive: true } });
      if (!product) throw new NotFoundException('Product is unavailable');
      const existing = await this.prisma.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId } } });
      if (quantity + (existing?.quantity ?? 0) > product.stock) throw new BadRequestException('Requested quantity exceeds available stock');
      await this.prisma.cartItem.upsert({ where: { cartId_productId: { cartId: cart.id, productId } }, create: { cartId: cart.id, productId, quantity }, update: { quantity: { increment: quantity } } });
    } else {
      const packageItem = await this.prisma.laundryPackage.findFirst({ where: { id: laundryPackageId, isActive: true } });
      if (!packageItem) throw new NotFoundException('Laundry package is unavailable');
      await this.prisma.cartItem.upsert({ where: { cartId_laundryPackageId: { cartId: cart.id, laundryPackageId } }, create: { cartId: cart.id, laundryPackageId, quantity }, update: { quantity: { increment: quantity } } });
    }
    return this.getCart(userId);
  }

  async updateCartItem(userId: string, itemType: 'PRODUCT' | 'LAUNDRY', itemId: string, raw: unknown) {
    const data = input(raw); const quantity = Number(data.quantity);
    const cart = await this.cartFor(userId);
    const item = await this.prisma.cartItem.findFirst({ where: { cartId: cart.id, ...(itemType === 'PRODUCT' ? { productId: itemId } : { laundryPackageId: itemId }) }, include: { product: true, laundryPackage: true } });
    if (!item) throw new NotFoundException('Cart item not found');
    if (!Number.isInteger(quantity) || quantity < 0) throw new BadRequestException('Quantity must be zero or a positive whole number');
    if (itemType === 'PRODUCT' && quantity > (item.product?.stock ?? 0)) throw new BadRequestException('Requested quantity exceeds available stock');
    if (quantity === 0) await this.prisma.cartItem.delete({ where: { id: item.id } });
    else await this.prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
    return this.getCart(userId);
  }

  async checkout(userId: string, raw: unknown) {
    const data = input(raw);
    const branchId = typeof data.branchId === 'string' ? data.branchId : '';
    const addressId = typeof data.addressId === 'string' ? data.addressId : '';
    const notes = typeof data.notes === 'string' ? data.notes.trim().slice(0, 1000) : undefined;
    const pickupDate = typeof data.pickupDate === 'string' ? new Date(data.pickupDate) : undefined;
    if (pickupDate && (Number.isNaN(pickupDate.getTime()) || pickupDate <= new Date())) throw new BadRequestException('Pickup date must be in the future');
    const [cart, branch, address] = await Promise.all([
      this.cartFor(userId),
      branchId ? this.prisma.branch.findFirst({ where: { id: branchId, isActive: true } }) : null,
      addressId ? this.prisma.address.findFirst({ where: { id: addressId, userId } }) : null,
    ]);
    if (!branch) throw new BadRequestException('Select an available branch');

    const orders = await this.prisma.$transaction(async tx => {
      // Lock the cart so repeated or concurrent checkout requests cannot create duplicate orders.
      await tx.$queryRaw`SELECT "id" FROM "Cart" WHERE "id" = ${cart.id} FOR UPDATE`;
      const lockedCart = await tx.cart.findUnique({
        where: { id: cart.id },
        include: { items: { include: { product: true, laundryPackage: true } } },
      });
      if (!lockedCart?.items.length) throw new BadRequestException('Your cart is empty');
      const productItems = lockedCart.items.filter(item => item.productId);
      const laundryItems = lockedCart.items.filter(item => item.laundryPackageId);
      if (productItems.length && !address) throw new BadRequestException('Select one of your saved delivery addresses for shop products');
      if (productItems.some(item => !item.product?.isActive)) throw new BadRequestException('A product in your cart is no longer available');
      if (laundryItems.some(item => !item.laundryPackage?.isActive)) throw new BadRequestException('A laundry package in your cart is no longer available');
      const createdOrders: Array<Record<string, unknown>> = [];
      for (const item of productItems) {
        const changed = await tx.product.updateMany({ where: { id: item.productId!, isActive: true, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
        if (changed.count !== 1) throw new BadRequestException(`${item.product?.name || 'A product'} no longer has enough stock`);
      }
      if (productItems.length && address) {
        const productTotal = productItems.reduce((sum, item) => sum + Number(item.product!.price) * item.quantity, 0);
        const productOrder = await tx.productOrder.create({ data: {
          orderNumber: `GAF-PRD-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`, userId, branchId, totalAmount: productTotal.toFixed(2),
          items: { create: productItems.map(item => ({ productId: item.productId!, quantity: item.quantity, unitPrice: item.product!.price })) },
          delivery: { create: { deliveryAddress: `${address.addressLine}, ${address.city}, ${address.region}${address.landmark ? ` (${address.landmark})` : ''}` } },
        }, include: { branch: true, items: { include: { product: true } }, delivery: true } });
        createdOrders.push({ ...productOrder, type: 'PRODUCT', totalAmount: money(productOrder.totalAmount), items: productOrder.items.map(item => ({ ...item, unitPrice: money(item.unitPrice), product: { ...item.product, price: money(item.product.price) } })) });
      }
      if (laundryItems.length) {
        const laundryTotal = laundryItems.reduce((sum, item) => sum + Number(item.laundryPackage!.price) * item.quantity, 0);
        const laundryOrder = await tx.laundryOrder.create({ data: {
          orderNumber: `GAF-LND-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`, userId, branchId,
          pickupDate, notes, totalAmount: laundryTotal.toFixed(2),
          items: { create: laundryItems.map(item => ({ packageId: item.laundryPackageId!, quantity: item.quantity, unitPrice: item.laundryPackage!.price })) },
          statusHistory: { create: { status: 'PENDING', note: 'Laundry package ordered from customer cart' } },
        }, include: { branch: true, items: { include: { package: true } }, statusHistory: true } });
        createdOrders.push({ ...laundryOrder, type: 'LAUNDRY', totalAmount: money(laundryOrder.totalAmount), items: laundryOrder.items.map(item => ({ ...item, unitPrice: money(item.unitPrice), package: { ...item.package, price: money(item.package.price) } })) });
      }
      await tx.cartItem.deleteMany({ where: { cartId: lockedCart.id } });
      return createdOrders;
    });
    return { message: 'Cart checkout completed successfully', orders };
  }

  async getOrders(userId: string) {
    const [products, laundry] = await Promise.all([
      this.prisma.productOrder.findMany({ where: { userId }, include: { branch: true, items: { include: { product: true } }, delivery: true, payments: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' } }),
      this.prisma.laundryOrder.findMany({ where: { userId }, include: { branch: true, items: { include: { package: true } }, statusHistory: { orderBy: { createdAt: 'asc' } }, payments: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' } }),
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
