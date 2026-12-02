import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../shared/presentation/decorators/auth.decorators';
import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}
  @Get() @Public()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { data: { status: 'ok', time: new Date().toISOString() } };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
