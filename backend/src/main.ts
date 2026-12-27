import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import { DomainExceptionFilter } from './shared/presentation/filters/domain-exception.filter';
import { EnvConfig } from './shared/infrastructure/config/env.config';
import { validateRequiredProductionEnv } from './shared/infrastructure/config/env-startup-validator';
import { API_ENDPOINTS } from './shared/presentation/constants/api-endpoints.constant';
import { AppModule } from './app.module';

async function bootstrap() {
  validateRequiredProductionEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Trust the Ngrok reverse proxy so secure cookies are set correctly
  app.set('trust proxy', 1);

  // Core security Headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // strick no-chache middleware for all API routes
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
    next();
  });

  // Enable cookie parsing
  app.use(cookieParser());

  // Dynamic CORS configuration
  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // Allow requests with no origin (eg: postman, server-to-server, mobile native calls)
      if (!origin) return callback(null, true);

      const isAllowed =
        origin === EnvConfig.app.frontendUrl ||
        origin.includes('localhost') ||
        origin.endsWith('.ngrok-free.app') ||
        origin.endsWith('.ngrok-free.dev') ||
        origin.endsWith('.ngrok.io');

      if (isAllowed) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },

    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Idempotency-Key',
      'X-Appeal-Token',
      'ngrok-skip-browser-warning',
      'Origin',
      'Accept',
      'X-Requested-With',
    ],
  });

  // Global validation pipe for DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Stripes out any fields not defined in the DTO
      transform: true, // Automatically transforms payloads to match DTO types
      forbidNonWhitelisted: true, // Throws and error if extra fields are sent
    }),
  );

  // Global exception filter for mapping Domain Exceptions to HTTP responses
  app.useGlobalFilters(new DomainExceptionFilter());

  // API prefix
  app.setGlobalPrefix(API_ENDPOINTS.GLOBAL_PREFIX);

  const port = EnvConfig.app.port;
  await app.listen(port, () => console.log('server running on port: ', port));
}
void bootstrap();
