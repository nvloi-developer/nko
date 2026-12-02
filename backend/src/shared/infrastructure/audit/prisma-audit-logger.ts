import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Prisma } from '@prisma/client';
import { AuditEntry, AuditLogger } from '../../application/ports/audit-logger.port';
import { PrismaTxHost } from '../prisma/transaction';
import { auditDiff } from './audit-diff';

@Injectable()
export class PrismaAuditLogger implements AuditLogger {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  async record(entry: AuditEntry): Promise<void> {
    const changes = auditDiff(entry.before ?? null, entry.after ?? null);
    await this.txHost.tx.auditLog.create({
      data: {
        actorId: entry.actor?.id ?? null,
        actorEmail: entry.actor?.email ?? null,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId ?? null,
        summary: entry.summary,
        changes: changes ? (changes as Prisma.InputJsonValue) : Prisma.DbNull,
        ipAddress: entry.actor?.ipAddress ?? null,
        userAgent: entry.actor?.userAgent?.slice(0, 300) ?? null,
      },
    });
  }
}
