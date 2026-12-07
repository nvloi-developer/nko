import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppEnv } from './shared/infrastructure/config/env';

/** Express `trust proxy` value: only proxies on this host (Next.js rewrite, Nginx). */
const TRUSTED_PROXIES = 'loopback';

/** Shared by main.ts, e2e tests and the OpenAPI export script. */
export function configureApp(app: INestApplication, env: Pick<AppEnv, 'CORS_ORIGINS'>): void {
  // Browser calls reach us through the Next.js rewrite on this machine, so the socket address is always loopback.
  // Trusting loopback proxies makes req.ip the visitor address from X-Forwarded-For, so rate limits, audit IPs and
  // analytics count each visitor separately. Next.js passes that header on but does not add it: in production the
  // reverse proxy in front of Next (Nginx/Cloudflare) must set it (nko-deployment).
  (app.getHttpAdapter().getInstance() as { set(key: string, value: unknown): void }).set('trust proxy', TRUSTED_PROXIES);
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
    credentials: true,
  });
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
}

export function buildOpenApi(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('NKO API')
    .setDescription('Website (/api/v1/public) and CMS (/api/v1/admin) API for nko.vn')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  return SwaggerModule.createDocument(app, config);
}
