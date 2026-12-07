import { Body, Controller, Inject, Injectable, Module, Post } from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsString, Max, MaxLength, Min } from 'class-validator';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { STORAGE_BUCKET_PUBLIC_MEDIA, UPLOAD_ALLOWED_TYPES, UPLOAD_MAX_BYTES } from '../../shared/domain/constants/limits';
import { AdminAuthenticated } from '../../shared/presentation/decorators/auth.decorators';
import { ok } from '../../shared/presentation/response';
import { APP_ENV, AppEnv } from '../../shared/infrastructure/config/env';

// CMS images: school logo/cover/gallery, post covers and author avatars. The browser uploads straight to Supabase
// Storage with a signed URL so files never pass through the API. Any signed-in admin may request one, because every
// admin edits their own author profile (MASTER_PROMPT §3.1); the bucket itself limits type and size.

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
    const path = `media/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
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
  @Post('signed-url') @AdminAuthenticated()
  async signedUrl(@Body() b: SignedUploadRequest) {
    return ok(await this.storage.createSignedUpload(b.fileName));
  }
}

@Module({ controllers: [AdminUploadsController], providers: [StorageUploadService] })
export class UploadsModule {}
