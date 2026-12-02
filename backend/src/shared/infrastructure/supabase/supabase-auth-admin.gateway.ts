import { Inject, Injectable } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AuthAdminGateway } from '../../application/ports/auth-admin.port';
import { ConflictError } from '../../domain/domain-error';
import { APP_ENV, AppEnv } from '../config/env';

@Injectable()
export class SupabaseAuthAdminGateway implements AuthAdminGateway {
  private readonly client: SupabaseClient;

  constructor(@Inject(APP_ENV) env: AppEnv) {
    this.client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  async createUser(input: { email: string; password: string; fullName: string }): Promise<{ id: string }> {
    const { data, error } = await this.client.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName },
    });
    if (error || !data.user) {
      if (error?.message.toLowerCase().includes('already')) throw new ConflictError('EMAIL_ALREADY_EXISTS', 'Email already registered');
      throw new Error(`Supabase createUser failed: ${error?.message}`);
    }
    return { id: data.user.id };
  }

  async deleteUser(id: string): Promise<void> {
    await this.client.auth.admin.deleteUser(id);
  }

  async updatePassword(id: string, password: string): Promise<void> {
    const { error } = await this.client.auth.admin.updateUserById(id, { password });
    if (error) throw new Error(`Supabase updateUser failed: ${error.message}`);
  }

  async findUserIdByEmail(email: string): Promise<string | null> {
    // v1 data is small: paginate through users (admin API has no direct email lookup).
    for (let page = 1; page < 50; page++) {
      const { data, error } = await this.client.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw new Error(`Supabase listUsers failed: ${error.message}`);
      const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
      if (found) return found.id;
      if (data.users.length < 200) return null;
    }
    return null;
  }
}
