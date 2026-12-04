import { Inject, Injectable } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { STORAGE_BUCKET_DOSSIER_FILES } from '../../domain/constants/limits';
import { PrivateFileStorage, SignedUpload } from '../../application/ports/private-file-storage.port';
import { APP_ENV, AppEnv } from '../config/env';

@Injectable()
export class SupabasePrivateFileStorage implements PrivateFileStorage {
  private readonly client: SupabaseClient;

  constructor(@Inject(APP_ENV) env: AppEnv) {
    this.client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  }

  private get bucket() {
    return this.client.storage.from(STORAGE_BUCKET_DOSSIER_FILES);
  }

  async createUpload(path: string): Promise<SignedUpload> {
    const { data, error } = await this.bucket.createSignedUploadUrl(path);
    if (error || !data) throw new Error(`Storage signed upload failed: ${error?.message}`);
    return { path, token: data.token, signedUrl: data.signedUrl };
  }

  async createViewUrl(path: string, ttlSeconds: number, downloadName?: string): Promise<string> {
    const { data, error } = await this.bucket.createSignedUrl(path, ttlSeconds, downloadName ? { download: downloadName } : undefined);
    if (error || !data) throw new Error(`Storage signed URL failed: ${error?.message}`);
    return data.signedUrl;
  }

  async exists(path: string): Promise<boolean> {
    const slash = path.lastIndexOf('/');
    const { data, error } = await this.bucket.list(path.slice(0, slash), { search: path.slice(slash + 1), limit: 1 });
    if (error) throw new Error(`Storage list failed: ${error.message}`);
    return (data ?? []).some((f) => f.name === path.slice(slash + 1));
  }
}
