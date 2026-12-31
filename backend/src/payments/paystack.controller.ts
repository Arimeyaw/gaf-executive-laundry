import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';

import { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

import { PaystackService } from './paystack.service.js';

import { InitializePaymentDto } from './dto/initialize-payment.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
  };
}

@Controller('payments')
@UseGuards(JwtAuthGuard)
export class PaystackController {
  constructor(
    private readonly paystackService: PaystackService,
  ) {}

  @Post('initialize')
  initializePayment(
    @Req() req: AuthenticatedRequest,
    @Body() dto: InitializePaymentDto,
  ) {
    return this.paystackService.initializePayment(
      req.user.userId,
      dto,
    );
  }

  @Get('verify/:reference')
  verifyPayment(
    @Req() req: AuthenticatedRequest,
    @Param('reference') reference: string,
  ) {
    return this.paystackService.verifyPayment(
      req.user.userId,
      reference,
    );
  }
}
