import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { loadEnv } from '../config/env';
import { redactText } from '../logging/redact';

/** Writes to the two log tables (CMS audit trail, website analytics) are noise in the console. */
const QUIET_SQL = /^\s*INSERT INTO "public"\."(audit_logs|analytics_events)"/i;

@Injectable()
export class PrismaService extends PrismaClient<Prisma.PrismaClientOptions, 'query'> implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('SQL');

  constructor() {
    const logSql = loadEnv().LOG_SQL;
    super(logSql ? { log: [{ emit: 'event', level: 'query' }] } : {});
    if (logSql) {
      // Raw SQL + bound params (emails/phones/tokens masked) + duration.
      this.$on('query', (e: Prisma.QueryEvent) => {
        if (QUIET_SQL.test(e.query)) return;
        const params = e.params && e.params !== '[]' ? `\n  params: ${redactText(e.params)}` : '';
        this.logger.log(`(${e.duration}ms) ${e.query}${params}`);
      });
    }
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
