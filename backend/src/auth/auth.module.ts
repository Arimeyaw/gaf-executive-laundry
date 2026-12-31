import { Module } from '@nestjs/common';

import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';

import { JwtStrategy } from './strategies/jwt.strategy.js';
import { RolesGuard } from './guards/roles.guard.js';

import { PrismaModule } from '../prisma/prisma.module.js';

import { MailerService } from './mailer.service.js';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32 || /replace|change.?me|example/i.test(jwtSecret)) {
  throw new Error('JWT_SECRET must be a non-placeholder secret of at least 32 characters.');
}

@Module({
  imports: [
    PrismaModule,

    PassportModule.register({
      defaultStrategy: 'jwt',
    }),

    JwtModule.register({
      global: false,

      secret: jwtSecret,

      signOptions: {
        expiresIn: '8h',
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
