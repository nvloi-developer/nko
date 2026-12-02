import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';
import { ConflictError, NotFoundError } from '../../domain/domain-error';

/** Repositories inject this; `tx` joins the current @Transactional() unit of work automatically. */
export type PrismaTxHost = TransactionHost<TransactionalAdapterPrisma<PrismaService>>;

/** Maps Prisma unique/not-found errors to domain errors (409/404). */
export function mapPrismaError(error: unknown, conflictCode: string, resource: string): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') throw new ConflictError(conflictCode, `${resource} already exists`);
    if (error.code === 'P2025') throw new NotFoundError(resource);
  }
  throw error;
}
