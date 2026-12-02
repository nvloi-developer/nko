import { Body, Controller, Inject, Injectable, Module, Post } from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsString, Max, MaxLength, Min } from 'class-validator';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { STORAGE_BUCKET_PUBLIC_MEDIA, UPLOAD_ALLOWED_TYPES, UPLOAD_MAX_BYTES } from '../../shared/domain/constants/limits';
import { PERMISSIONS } from '../../shared/domain/constants/permissions';
import { RequirePermission } from '../../shared/presentation/decorators/auth.decorators';
import { ok } from '../../shared/presentation/response';
import { APP_ENV, AppEnv } from '../../shared/infrastructure/config/env';

// Images for schools (logo, cover, gallery). The browser uploads straight to Supabase Storage with a signed URL
// so files never pass through the API. Only users who can write schools may request one.

class SignedUploadRequest {
  @ApiProperty() @IsString() @MaxLength(200) fileName: string;
  @ApiProperty({ enum: UPLOAD_ALLOWED_TYPES }) @IsIn([...UPLOAD_ALLOWED_TYPES]) contentType: string;
  @ApiProperty() @IsInt() @Min(1) @Max(UPLOAD_MAX_BYTES) size: number;
}

@Injectable()
export class StorageUploadService {
  private readonly client: SupabaseClient;
  constructor(@Inject(APP_ENV) env: AppEnv) {
    this.client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  }

  async createSignedUpload(fileName: string) {
    const ext = (fileName.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5);
    const path = `schools/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
    const { data, error } = await this.client.storage.from(STORAGE_BUCKET_PUBLIC_MEDIA).createSignedUploadUrl(path);
    if (error || !data) throw new Error(`Storage signed URL failed: ${error?.message}`);
    const { data: pub } = this.client.storage.from(STORAGE_BUCKET_PUBLIC_MEDIA).getPublicUrl(path);
    return { path, token: data.token, signedUrl: data.signedUrl, publicUrl: pub.publicUrl };
  }
}

@ApiTags('admin/uploads')
@Controller('admin/uploads')
export class AdminUploadsController {
  constructor(private readonly storage: StorageUploadService) {}
  @Post('signed-url') @RequirePermission(PERMISSIONS.SCHOOL_UPDATE)
  async signedUrl(@Body() b: SignedUploadRequest) {
    return ok(await this.storage.createSignedUpload(b.fileName));
  }
}

@Module({ controllers: [AdminUploadsController], providers: [StorageUploadService] })
export class UploadsModule {}
