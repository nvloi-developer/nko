// Writes backend/openapi.json (contract for the frontend: `npm run api:types` there).
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AppModule } from '../src/app.module';
import { buildOpenApi, configureApp } from '../src/bootstrap';

process.env.SUPABASE_URL ??= 'https://example.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'export';
process.env.REVALIDATE_SECRET ??= 'export-only';
process.env.DATABASE_URL ??= 'postgresql://localhost:5432/unused';

async function run(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false, preview: true });
  configureApp(app, { CORS_ORIGINS: 'http://localhost:3000' });
  await app.init();
  const doc = buildOpenApi(app);
  writeFileSync(join(__dirname, '..', 'openapi.json'), JSON.stringify(doc, null, 2));
  await app.close();
  console.log('openapi.json written');
}
void run();
