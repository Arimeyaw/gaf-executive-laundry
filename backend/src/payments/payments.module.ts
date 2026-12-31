import { Module } from '@nestjs/common';

import { PaymentsController } from './payments.controller.js';
import { PaystackController } from './paystack.controller.js';

import { PaymentsService } from './payments.service.js';
import { PaystackService } from './paystack.service.js';

import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],

  controllers: [
    PaymentsController,
    PaystackController,
  ],

  providers: [
    PaymentsService,
    PaystackService,
  ],

  exports: [
    PaymentsService,
    PaystackService,
  ],
})
export class PaymentsModule {}
