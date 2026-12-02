import { Module } from '@nestjs/common';
import { LEAD_REPOSITORY } from './application/lead.ports';
import { AdminLeadsUseCase, SubmitLeadUseCase } from './application/lead.use-cases';
import { PrismaLeadRepository } from './infrastructure/prisma-lead.repository';
import { AdminLeadsController, PublicLeadsController } from './presentation/leads.controllers';

@Module({
  controllers: [PublicLeadsController, AdminLeadsController],
  providers: [{ provide: LEAD_REPOSITORY, useClass: PrismaLeadRepository }, SubmitLeadUseCase, AdminLeadsUseCase],
})
export class LeadsModule {}
