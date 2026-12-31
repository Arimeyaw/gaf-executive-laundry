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
} from '@nestjs/common';

import { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

import { LaundryService } from './laundry.service.js';

import { CreateLaundryPackageDto } from './dto/create-laundry-package.dto.js';

import { CreateLaundryOrderDto } from './dto/create-laundry-order.dto.js';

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
