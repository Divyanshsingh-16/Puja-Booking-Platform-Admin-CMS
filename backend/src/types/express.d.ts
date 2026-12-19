import type { AdminRole, Permission } from '@pandit/shared';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole | 'customer';
  permissions: Permission[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
