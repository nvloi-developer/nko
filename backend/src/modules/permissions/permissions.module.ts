import { Global, Module } from '@nestjs/common';
import { ACTOR_RESOLVER } from '../../shared/application/ports/identity.port';
import { PrismaActorResolver } from './infrastructure/prisma-actor-resolver';

@Global()
@Module({
  providers: [{ provide: ACTOR_RESOLVER, useClass: PrismaActorResolver }],
  exports: [ACTOR_RESOLVER],
})
export class PermissionsModule {}
