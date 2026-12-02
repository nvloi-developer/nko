export const AUTH_ADMIN_GATEWAY = Symbol('AUTH_ADMIN_GATEWAY');

/** Supabase Auth admin operations (service role). Never called inside a DB transaction. */
export interface AuthAdminGateway {
  createUser(input: { email: string; password: string; fullName: string }): Promise<{ id: string }>;
  deleteUser(id: string): Promise<void>;
  updatePassword(id: string, password: string): Promise<void>;
  findUserIdByEmail(email: string): Promise<string | null>;
}
