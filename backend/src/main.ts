import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import { AppModule } from './app.module';

async function bootstrap() {
  const logger = WinstonModule.createLogger({
    transports: [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.errors({ stack: true }),
          winston.format.colorize({ all: true }),
          winston.format.printf((info) => {
            const stringify = (v: unknown): string =>
              typeof v === 'string' ? v : v == null ? '' : JSON.stringify(v);
            const ts = stringify(info.timestamp);
            const ctx = stringify(info.context) || 'App';
            const lvl = stringify(info.level);
            const msg = stringify(info.message);
            const stack =
              typeof info.stack === 'string' ? `\n${info.stack}` : '';
            return `${ts} [${ctx}] ${lvl}: ${msg}${stack}`;
          }),
        ),
      }),
    ],
  });

  const app = await NestFactory.create(AppModule, { logger });
  const config = app.get(ConfigService);

  // Behind nginx — tin x-forwarded-* để Throttler + audit log thấy IP client thật.
  const httpAdapter = app.getHttpAdapter();
  const expressApp = httpAdapter.getInstance() as {
    set?: (key: string, value: unknown) => void;
  };
  expressApp.set?.('trust proxy', 1);

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cookieParser());

  // FRONTEND_URL có thể là 1 hoặc nhiều origin cách nhau bằng dấu phẩy
  // (ví dụ dev: "http://localhost,http://localhost:3000").
  const frontendOrigins = config
    .getOrThrow<string>('FRONTEND_URL')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({
    origin: frontendOrigins.length > 1 ? frontendOrigins : frontendOrigins[0],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.setGlobalPrefix('api', { exclude: ['metrics'] });

  const port = config.get<number>('PORT_BACKEND', 3001);
  await app.listen(port, '0.0.0.0');

  Logger.log(
    `🚀 Backend listening on http://localhost:${port}/api`,
    'Bootstrap',
  );
}

void bootstrap();
