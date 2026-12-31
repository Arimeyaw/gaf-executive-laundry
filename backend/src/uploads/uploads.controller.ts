import { Controller, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../auth/roles.enum.js';
import { UploadsService, type UploadedImage } from './uploads.service.js';

@Controller('admin/uploads')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Post('images')
  @Throttle({ default: { limit: 20, ttl: 60 * 60 * 1000 } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  uploadImage(@UploadedFile() file: UploadedImage | undefined, @Req() request: Request) {
    const forwardedProtocol = request.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const protocol = forwardedProtocol === 'https' ? 'https' : request.protocol;
    const host = process.env.NODE_ENV === 'production'
      ? request.get('host')
      : request.get('x-forwarded-host') || request.get('host');
    const requestOrigin = host ? `${protocol}://${host}` : undefined;
    return this.uploads.saveImage(file, requestOrigin);
  }
}
