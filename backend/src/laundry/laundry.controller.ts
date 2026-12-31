import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ForbiddenException,
  Patch,
} from '@nestjs/common';

import { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

import { LaundryService } from './laundry.service.js';

import { CreateLaundryPackageDto } from './dto/create-laundry-package.dto.js';

import { CreateLaundryOrderDto } from './dto/create-laundry-order.dto.js';
import { UpdateLaundryPackageDto } from './dto/update-laundry-package.dto.js';
import { Throttle } from '@nestjs/throttler';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    role: string;
    isActive?: boolean;
    emailVerified?: boolean;
  };
}

@Controller('laundry')
@UseGuards(JwtAuthGuard)
export class LaundryController {
  constructor(private readonly laundryService: LaundryService) {}

  private getUser(req: AuthenticatedRequest) {
    const userId = req.user?.userId;

    if (!userId) {
      throw new ForbiddenException('Invalid authentication session');
    }

    return {
      id: userId,
      role: req.user.role,
    };
  }

  // GET /laundry/packages

  @Get('packages')
  getPackages(@Query('category') category?: string) {
    return this.laundryService.getPackages(category);
  }

  @Get('admin/packages')
  getAdminPackages(@Req() req: AuthenticatedRequest) {
    return this.laundryService.getAdminPackages(req.user.role);
  }

  // GET /laundry/packages/:id

  @Get('packages/:id')
  getPackage(@Param('id') id: string) {
    return this.laundryService.getPackage(id);
  }

  // GET /laundry/branches

  @Get('branches')
  getBranches() {
    return this.laundryService.getBranches();
  }

  // POST /laundry/packages

  @Post('packages')
  createPackage(
    @Body() dto: CreateLaundryPackageDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const user = this.getUser(req);

    return this.laundryService.createPackage(dto, user.role);
  }

  @Patch('packages/:id')
  updatePackage(@Param('id') id: string, @Body() dto: UpdateLaundryPackageDto, @Req() req: AuthenticatedRequest) {
    return this.laundryService.updatePackage(id, dto, req.user.role);
  }

  @Patch('packages/:id/status')
  updatePackageStatus(@Param('id') id: string, @Body() body: { isActive?: boolean }, @Req() req: AuthenticatedRequest) {
    return this.laundryService.setPackageStatus(id, body.isActive, req.user.role);
  }

  // POST /laundry/orders

  @Post('orders')
  createOrder(
    @Body() dto: CreateLaundryOrderDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const user = this.getUser(req);

    return this.laundryService.createOrder(user.id, dto);
  }

  // GET /laundry/my-orders

  @Get('my-orders')
  getMyOrders(@Req() req: AuthenticatedRequest) {
    const user = this.getUser(req);

    return this.laundryService.getMyOrders(user.id);
  }
}

@Controller('laundry/passports')
export class LaundryPassportController {
  constructor(private readonly laundryService: LaundryService) {}

  @Get(':token')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  getPassport(@Param('token') token: string) {
    return this.laundryService.getGarmentPassport(token);
  }
}
