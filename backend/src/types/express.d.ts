import type { AdminRole, Permission } from '@pandit/shared';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole | 'customer';
  permissions: Permission[];
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
