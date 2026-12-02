import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Actor } from '../../../shared/domain/actor';
import { UserRole } from '../../../shared/domain/constants/enums';
import { PERMISSION_MATRIX } from '../../../shared/domain/constants/permissions';
import { AdminAuthenticated, CurrentActor, SuperAdminOnly } from '../../../shared/presentation/decorators/auth.decorators';
import { Trim } from '../../../shared/presentation/dto/transforms';
import { ok } from '../../../shared/presentation/response';
import { GetAdminSessionUseCase, ManageAdminsUseCase } from '../application/admin.use-cases';

const ADMIN_ROLE_VALUES = ['admin', 'super_admin'] as const;

class CreateAdminRequest {
  @ApiProperty() @Trim() @IsEmail() email: string;
  @ApiProperty() @Trim() @IsString() @MinLength(2) @MaxLength(120) fullName: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(30) phone?: string | null;
  @ApiProperty({ description: 'Temporary password' }) @IsString() @MinLength(8) @MaxLength(72) password: string;
  @ApiProperty({ enum: ADMIN_ROLE_VALUES }) @IsIn(ADMIN_ROLE_VALUES) role: UserRole;
  @ApiProperty({ type: [String] }) @IsArray() @IsString({ each: true }) permissions: string[];
}
class UpdateAdminRequest {
  @ApiProperty() @Trim() @IsString() @MinLength(2) @MaxLength(120) fullName: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(30) phone?: string | null;
  @ApiProperty({ enum: ADMIN_ROLE_VALUES }) @IsIn(ADMIN_ROLE_VALUES) role: UserRole;
  @ApiProperty() @IsBoolean() isLocked: boolean;
}
class LockAdminRequest { @ApiProperty() @IsBoolean() isLocked: boolean; }
class ResetPasswordRequest { @ApiProperty() @IsString() @MinLength(8) @MaxLength(72) password: string; }
class SetPermissionsRequest { @ApiProperty({ type: [String] }) @IsArray() @IsString({ each: true }) permissions: string[]; }

@ApiTags('admin/auth')
@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly session: GetAdminSessionUseCase) {}

  /** `?event=login` right after sign-in → writes the LOGIN audit row once per session. */
  @Get('me') @AdminAuthenticated()
  async me(@CurrentActor() actor: Actor, @Query('event') event?: string) {
    return ok(await this.session.execute(actor, event === 'login'));
  }
}

@ApiTags('admin/admins')
@Controller('admin')
@SuperAdminOnly()
export class AdminAdminsController {
  constructor(private readonly uc: ManageAdminsUseCase) {}

  @Get('permissions')
  catalog() {
    return ok(Object.entries(PERMISSION_MATRIX).map(([resource, actions]) => ({ resource, actions })));
  }

  @Get('admins') async list() { return ok(await this.uc.list()); }
  @Get('admins/:id') async get(@Param('id', ParseUUIDPipe) id: string) { return ok(await this.uc.get(id)); }
  @Post('admins') async create(@Body() b: CreateAdminRequest, @CurrentActor() a: Actor) { return ok({ id: await this.uc.create(b, a) }); }
  @Patch('admins/:id') async update(@Param('id', ParseUUIDPipe) id: string, @Body() b: UpdateAdminRequest, @CurrentActor() a: Actor) {
    await this.uc.update(id, b, a);
    return ok({ id });
  }
  @Patch('admins/:id/lock') async lock(@Param('id', ParseUUIDPipe) id: string, @Body() b: LockAdminRequest, @CurrentActor() a: Actor) {
    await this.uc.setLocked(id, b.isLocked, a);
    return ok({ id });
  }
  @Post('admins/:id/reset-password') async reset(@Param('id', ParseUUIDPipe) id: string, @Body() b: ResetPasswordRequest, @CurrentActor() a: Actor) {
    await this.uc.resetPassword(id, b.password, a);
    return ok({ id });
  }
  @Get('admins/:id/permissions') async getPermissions(@Param('id', ParseUUIDPipe) id: string) {
    return ok((await this.uc.get(id)).permissions);
  }
  @Put('admins/:id/permissions') async setPermissions(@Param('id', ParseUUIDPipe) id: string, @Body() b: SetPermissionsRequest, @CurrentActor() a: Actor) {
    return ok(await this.uc.setPermissions(id, b.permissions, a));
  }
}
