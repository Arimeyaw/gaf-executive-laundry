import { BadRequestException, Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../auth/roles.enum.js';
import { BusinessService } from './business.service.js';

@Controller('business')
export class PublicBusinessController {
  constructor(private readonly business: BusinessService) {}
  @Get('settings') getPublicSettings() { return this.business.getPublicSettings(); }
}

@Controller('admin/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class BusinessController {
  constructor(private readonly business: BusinessService) {}
  @Get() getSettings() { return this.business.getSettings(); }
  @Patch() updateSettings(@Body() body: unknown) { return this.business.updateSettings(body); }
}
