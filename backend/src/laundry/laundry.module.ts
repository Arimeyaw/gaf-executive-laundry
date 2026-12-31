import { Module } from '@nestjs/common';

import { LaundryController } from './laundry.controller.js';

import { LaundryService } from './laundry.service.js';

import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],

  controllers: [LaundryController],

  providers: [LaundryService],

  exports: [LaundryService],
})
export class LaundryModule {}
