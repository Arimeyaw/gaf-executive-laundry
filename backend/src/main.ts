import 'dotenv/config';

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';
import express from 'express';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { uploadsDirectory } from './uploads/uploads.service.js';

import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  const allowedOrigins = new Set(
    (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  );
  const isProduction = process.env.NODE_ENV === 'production';

  app.enableCors({
    origin: (origin: string | undefined, callback: (error: Error | null, allowed?: boolean) => void) => {
      const localPhoneOrigin = !isProduction && /^http:\/\/(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}):5173$/.test(origin || '');
      callback(null, !origin || allowedOrigins.has(origin) || localPhoneOrigin);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.use(
    helmet({
      contentSecurityPolicy: isProduction ? undefined : false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      strictTransportSecurity: isProduction
        ? { maxAge: 15_552_000, includeSubDomains: false }
        : false,
    }),
  );
  const imageDirectory = uploadsDirectory();
  mkdirSync(imageDirectory, { recursive: true });
  app.use('/uploads', express.static(imageDirectory, {
    dotfiles: 'deny',
    index: false,
    immutable: true,
    maxAge: '1y',
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  }));
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32 || /replace|change.?me|example/i.test(jwtSecret)) {
    throw new Error('JWT_SECRET must be a non-placeholder secret of at least 32 characters.');
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.init();

  // When the frontend build is deployed beside the API, serve it from the same
  // origin and let Vue Router handle direct links such as /customer/dashboard.
  // API controllers are registered first, so this fallback only handles URLs
  // that were not matched by the backend.
  const frontendDistCandidates = [
    resolve(process.cwd(), '../frontend/dist'),
    resolve(process.cwd(), 'frontend/dist'),
  ];
  const frontendDist = frontendDistCandidates.find((directory) =>
    existsSync(resolve(directory, 'index.html')),
  );

  if (frontendDist) {
    app.use(express.static(frontendDist, {
      index: false,
      immutable: true,
      maxAge: '1y',
    }));

    app.use((request: Request, response: Response, next: NextFunction) => {
      if (request.method !== 'GET' || !request.accepts('html')) return next();

      response.setHeader('Cache-Control', 'no-cache');
      response.sendFile(resolve(frontendDist, 'index.html'));
    });
  }

  await app.listen(port, process.env.HOST ?? '0.0.0.0');
}

await bootstrap();
