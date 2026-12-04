import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { buildOpenApi, configureApp } from './bootstrap';
import { loadEnv } from './shared/infrastructure/config/env';
import { httpLogger } from './shared/infrastructure/logging/http-logger';

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  if (env.LOG_HTTP) app.use(httpLogger()); // first, so it also times guards/pipes
  configureApp(app, env);
  if (env.NODE_ENV !== 'production') {
    SwaggerModule.setup('api/docs', app, buildOpenApi(app)); // dev only
  }
  app.enableShutdownHooks();
  await app.listen(env.PORT);
  Logger.log(`NKO API on http://localhost:${env.PORT}/api/v1 (docs: /api/docs)`, 'Bootstrap');
}

void bootstrap();
