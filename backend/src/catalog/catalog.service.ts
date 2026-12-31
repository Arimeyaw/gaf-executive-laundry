import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

type Data = Record<string, unknown>;
const dataOf = (value: unknown): Data => value && typeof value === 'object' ? value as Data : {};
const requiredText = (data: Data, key: string, max: number) => {
  const value = data[key];
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new BadRequestException(`${key} is required and must be ${max} characters or fewer`);
  return value.trim();
};
const optionalText = (value: unknown, key: string, max: number) => {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.length > max) throw new BadRequestException(`${key} must be ${max} characters or fewer`);
  return value.trim();
};
const priceValue = (value: unknown) => {
  const normalized = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(normalized) || normalized.length > 14) throw new BadRequestException('Price must be a non-negative amount with up to two decimal places');
  return Number(normalized).toFixed(2);
};
const stockValue = (value: unknown) => {
  const count = Number(value);
  if (!Number.isSafeInteger(count) || count < 0 || count > 2_147_483_647) throw new BadRequestException('Stock must be a non-negative whole number');
  return count;
};

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async products() {
    const products = await this.prisma.product.findMany({ include: { category: true }, orderBy: { createdAt: 'desc' } });
    return products.map(product => ({ ...product, price: product.price.toString() }));
  }
  categories() { return this.prisma.category.findMany({ orderBy: { name: 'asc' } }); }
  async createCategory(raw: unknown) {
    const data = dataOf(raw); const name = requiredText(data, 'name', 80); const description = optionalText(data.description, 'description', 500);
    try { return await this.prisma.category.create({ data: { name, description } }); }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A category with this name already exists'); throw error; }
  }
  async updateCategory(id: string, raw: unknown) {
    const data = dataOf(raw); const patch: Prisma.CategoryUpdateInput = {};
    if ('name' in data) patch.name = requiredText(data, 'name', 80);
    if ('description' in data) patch.description = optionalText(data.description, 'description', 500);
    if (!Object.keys(patch).length) throw new BadRequestException('Provide category information to update');
    try { return await this.prisma.category.update({ where: { id }, data: patch }); }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Category not found'); if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A category with this name already exists'); throw error; }
  }
  async createProduct(raw: unknown) {
    const data = dataOf(raw); const categoryId = requiredText(data, 'categoryId', 100);
    const category = await this.prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) throw new NotFoundException('Product category not found');
    const product = await this.prisma.product.create({ data: { categoryId, name: requiredText(data, 'name', 120), description: optionalText(data.description, 'description', 2000), price: priceValue(data.price), stock: stockValue(data.stock), imageUrl: optionalText(data.imageUrl, 'imageUrl', 1000) }, include: { category: true } });
    return { ...product, price: product.price.toString() };
  }
  async updateProduct(id: string, raw: unknown) {
    const data = dataOf(raw); const patch: Prisma.ProductUpdateInput = {};
    if ('name' in data) patch.name = requiredText(data, 'name', 120);
    if ('description' in data) patch.description = optionalText(data.description, 'description', 2000);
    if ('price' in data) patch.price = priceValue(data.price);
    if ('stock' in data) patch.stock = stockValue(data.stock);
    if ('imageUrl' in data) patch.imageUrl = optionalText(data.imageUrl, 'imageUrl', 1000);
    if ('categoryId' in data) {
      const categoryId = requiredText(data, 'categoryId', 100);
      if (!await this.prisma.category.findUnique({ where: { id: categoryId } })) throw new NotFoundException('Product category not found');
      patch.category = { connect: { id: categoryId } };
    }
    if (!Object.keys(patch).length) throw new BadRequestException('Provide product information to update');
    try {
      const product = await this.prisma.product.update({ where: { id }, data: patch, include: { category: true } });
      return { ...product, price: product.price.toString() };
    } catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Product not found'); throw error; }
  }
  async setProductStatus(id: string, raw: unknown) {
    const isActive = dataOf(raw).isActive;
    if (typeof isActive !== 'boolean') throw new BadRequestException('isActive must be a boolean');
    try { const product = await this.prisma.product.update({ where: { id }, data: { isActive }, include: { category: true } }); return { ...product, price: product.price.toString() }; }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Product not found'); throw error; }
  }
  async cleaningServices() {
    const rows = await this.prisma.cleaningService.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map(row => ({ ...row, price: row.price.toString() }));
  }
  async createCleaningService(raw: unknown) {
    const data = dataOf(raw); const service = await this.prisma.cleaningService.create({ data: { name: requiredText(data, 'name', 120), description: optionalText(data.description, 'description', 2000), price: priceValue(data.price) } });
    return { ...service, price: service.price.toString() };
  }
  async updateCleaningService(id: string, raw: unknown) {
    const data = dataOf(raw); const patch: Prisma.CleaningServiceUpdateInput = {};
    if ('name' in data) patch.name = requiredText(data, 'name', 120);
    if ('description' in data) patch.description = optionalText(data.description, 'description', 2000);
    if ('price' in data) patch.price = priceValue(data.price);
    if (!Object.keys(patch).length) throw new BadRequestException('Provide cleaning service information to update');
    try { const service = await this.prisma.cleaningService.update({ where: { id }, data: patch }); return { ...service, price: service.price.toString() }; }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Cleaning service not found'); throw error; }
  }
  async setCleaningStatus(id: string, raw: unknown) {
    const isActive = dataOf(raw).isActive;
    if (typeof isActive !== 'boolean') throw new BadRequestException('isActive must be a boolean');
    try { const service = await this.prisma.cleaningService.update({ where: { id }, data: { isActive } }); return { ...service, price: service.price.toString() }; }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Cleaning service not found'); throw error; }
  }
}
