import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';

import { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../auth/roles.enum.js';

import { PaymentsService } from './payments.service.js';

import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    role: UserRole;
  };
}

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
  ) {}

  @Get('statistics')
  getStatistics(@Req() req: AuthenticatedRequest) {
    return this.paymentsService.getStatistics(req.user.role);
  }

  @Get()
  getPayments(
    @Req() req: AuthenticatedRequest,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('method') method?: string,
  ) {
    return this.paymentsService.getPayments(
      req.user.role,
      {
        page,
        limit,
        search,
        status,
        method,
      },
    );
  }

  @Get(':id')
  getPayment(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.paymentsService.getPayment(
      id,
      req.user.role,
    );
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentStatusDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.paymentsService.updateStatus(
      id,
      dto.status,
      req.user.role,
    );
  }
}
