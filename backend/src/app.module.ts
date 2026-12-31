import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { AddressesModule } from './addresses/addresses.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { LaundryModule } from './laundry/laundry.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { CustomerModule } from './customer/customer.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { OperationsModule } from './operations/operations.module.js';
import { BusinessModule } from './business/business.module.js';
import { UploadsModule } from './uploads/uploads.module.js';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    PrismaModule,

    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),

    AuthModule,
    UsersModule,
    AddressesModule,
    DashboardModule,
    LaundryModule,
    PaymentsModule,
    CustomerModule,
    CatalogModule,
    OperationsModule,
    BusinessModule,
    UploadsModule,
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
  ],

  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
