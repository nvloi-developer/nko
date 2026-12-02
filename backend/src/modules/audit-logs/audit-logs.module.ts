import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import { ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { Prisma } from '@prisma/client';
import { AuditAction, enumValues } from '../../shared/domain/constants/enums';
import { PERMISSIONS } from '../../shared/domain/constants/permissions';
import { RequirePermission } from '../../shared/presentation/decorators/auth.decorators';
import { PaginationRequest } from '../../shared/presentation/dto/pagination.request';
import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service';

// Read-only screen over an append-only table: a thin query service is enough (KISS, nko-clean-architecture §4).

class AuditLogListRequest extends PaginationRequest {
  @ApiPropertyOptional() @IsOptional() @IsUUID() actorId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) resource?: string;
  @ApiPropertyOptional({ enum: AuditAction }) @IsOptional() @IsIn(enumValues(AuditAction)) action?: AuditAction;
  @ApiPropertyOptional() @IsOptional() @Type(() => Date) @IsDate() from?: Date;
  @ApiPropertyOptional() @IsOptional() @Type(() => Date) @IsDate() to?: Date;
}

@Injectable()
export class AuditLogQueryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: AuditLogListRequest) {
    const where: Prisma.AuditLogWhereInput = {};
    if (q.actorId) where.actorId = q.actorId;
    if (q.resource) where.resource = q.resource;
    if (q.action) where.action = q.action;
    if (q.from || q.to) where.createdAt = { ...(q.from ? { gte: q.from } : {}), ...(q.to ? { lt: q.to } : {}) };
    const [total, rows, actors] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
      this.prisma.profile.findMany({ where: { role: { in: ['admin', 'super_admin'] } }, select: { id: true, email: true, fullName: true } }),
    ]);
    return {
      data: rows.map((r) => ({ ...r, id: r.id.toString() })),
      meta: { page: q.page, pageSize: q.pageSize, total, actors },
    };
  }
}

@ApiTags('admin/audit-logs')
@Controller('admin/audit-logs')
export class AdminAuditLogsController {
  constructor(private readonly service: AuditLogQueryService) {}
  @Get() @RequirePermission(PERMISSIONS.AUDIT_LOG_READ)
  list(@Query() q: AuditLogListRequest) {
    return this.service.list(q);
  }
}

@Module({ controllers: [AdminAuditLogsController], providers: [AuditLogQueryService] })
export class AuditLogsModule {}
