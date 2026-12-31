import { Module } from '@nestjs/common';

import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';

import { JwtStrategy } from './strategies/jwt.strategy.js';
import { RolesGuard } from './guards/roles.guard.js';

import { PrismaModule } from '../prisma/prisma.module.js';

import { MailerService } from './mailer.service.js';

@Module({
  imports: [
    PrismaModule,

    PassportModule.register({
      defaultStrategy: 'jwt',
    }),

    JwtModule.register({
      global: false,

      secret: process.env.JWT_SECRET,

      signOptions: {
        expiresIn: '1d',
      },
    }),
  ],

  providers: [
    AuthService,
    JwtStrategy,
    RolesGuard,
    MailerService,
  ],

  controllers: [
    AuthController,
  ],

  exports: [
    JwtModule,
    PassportModule,
  ],
})
export class AuthModule {}
