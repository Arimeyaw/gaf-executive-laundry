import { describe, expect, it, vi } from 'vitest';
import { CustomerService } from './customer.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function serviceWithCartItemMocks() {
  const prisma = {
    cart: { upsert: vi.fn().mockResolvedValue({ id: 'cart-1', items: [] }) },
    product: { findFirst: vi.fn().mockResolvedValue({ id: 'product-1', price: { toString: () => '12.50' }, stock: 5, isActive: true }) },
    laundryPackage: { findFirst: vi.fn().mockResolvedValue({ id: 'package-1', price: { toString: () => '24.00' }, isActive: true }) },
    cartItem: {
      findUnique: vi.fn().mockResolvedValue(null),
      upsert: vi.fn().mockResolvedValue({}),
    },
  };
  return { customer: new CustomerService(prisma as unknown as PrismaService), prisma };
}

describe('CustomerService cart items', () => {
  it('adds a marketplace product to the customer cart', async () => {
    const { customer, prisma } = serviceWithCartItemMocks();
    await customer.addCartItem('customer-1', { productId: 'product-1', quantity: 2 });
    expect(prisma.cartItem.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { cartId_productId: { cartId: 'cart-1', productId: 'product-1' } },
      create: { cartId: 'cart-1', productId: 'product-1', quantity: 2 },
    }));
  });

  it('adds a laundry package to the same customer cart', async () => {
    const { customer, prisma } = serviceWithCartItemMocks();
    await customer.addCartItem('customer-1', { laundryPackageId: 'package-1', quantity: 1 });
    expect(prisma.cartItem.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { cartId_laundryPackageId: { cartId: 'cart-1', laundryPackageId: 'package-1' } },
      create: { cartId: 'cart-1', laundryPackageId: 'package-1', quantity: 1 },
    }));
  });

  it('rejects a cart row that combines a product and laundry package', async () => {
    const { customer, prisma } = serviceWithCartItemMocks();
    await expect(customer.addCartItem('customer-1', { productId: 'product-1', laundryPackageId: 'package-1' })).rejects.toThrow('Select one product or laundry package to add');
    expect(prisma.cartItem.upsert).not.toHaveBeenCalled();
  });
});
