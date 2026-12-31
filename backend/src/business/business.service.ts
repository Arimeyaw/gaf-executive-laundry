import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

type SettingsInput = Record<string, unknown>;
const fallback = {
  businessName: 'GAF Executive Laundry',
  location: 'Madina Astro Turf, near Transformer, Accra, Ghana',
  motto: 'Fresh Clothes. Spotless Spaces. Everyday Style.',
  primaryPhone: '+233500220809',
  secondaryPhone: '+233542750800',
  whatsappNumber: '233500220809',
  email: '',
};

@Injectable()
export class BusinessService {
  constructor(private readonly prisma: PrismaService) {}
  async getSettings() { return await this.prisma.businessSettings.findUnique({ where: { id: 'main' } }) ?? fallback; }
  getPublicSettings() { return this.getSettings(); }
  async updateSettings(raw: unknown) {
    if (!raw || typeof raw !== 'object') throw new BadRequestException('Business settings are required');
    const body = raw as SettingsInput;
    const required = ['businessName', 'location', 'motto', 'primaryPhone', 'whatsappNumber'] as const;
    for (const key of required) if (typeof body[key] !== 'string' || !String(body[key]).trim()) throw new BadRequestException(`${key} is required`);
    const limits: Record<string, number> = { businessName: 120, location: 240, motto: 240, primaryPhone: 30, secondaryPhone: 30, whatsappNumber: 20, email: 254 };
    for (const [key, max] of Object.entries(limits)) if (body[key] !== undefined && body[key] !== null && (typeof body[key] !== 'string' || String(body[key]).length > max)) throw new BadRequestException(`${key} must be ${max} characters or fewer`);
    const data = {
      businessName: String(body.businessName).trim(), location: String(body.location).trim(), motto: String(body.motto).trim(),
      primaryPhone: String(body.primaryPhone).trim(), secondaryPhone: typeof body.secondaryPhone === 'string' ? body.secondaryPhone.trim() || null : null,
      whatsappNumber: String(body.whatsappNumber).replace(/\D/g, ''), email: typeof body.email === 'string' ? body.email.trim() || null : null,
    };
    if (!data.whatsappNumber) throw new BadRequestException('WhatsApp number must include digits');
    const settings = await this.prisma.businessSettings.upsert({ where: { id: 'main' }, create: { id: 'main', ...data }, update: data });
    return { message: 'Business settings updated', settings };
  }
}
