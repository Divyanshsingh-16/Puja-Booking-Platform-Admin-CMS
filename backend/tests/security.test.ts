import { describe, expect, it } from 'vitest';
import { assertSecureProductionEnv, DEV_ACCESS_SECRET, DEV_REFRESH_SECRET } from '../src/config/env';

const strongAccess = 'a'.repeat(32) + 'access';
const strongRefresh = 'b'.repeat(32) + 'refresh';

describe('production environment guard', () => {
  it('allows non-production environments with development defaults', () => {
    expect(() =>
      assertSecureProductionEnv({
        NODE_ENV: 'development',
        JWT_ACCESS_SECRET: DEV_ACCESS_SECRET,
        JWT_REFRESH_SECRET: DEV_REFRESH_SECRET,
      }),
    ).not.toThrow();
  });

  it('refuses production with development default secrets', () => {
    expect(() =>
      assertSecureProductionEnv({
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: DEV_ACCESS_SECRET,
        JWT_REFRESH_SECRET: DEV_REFRESH_SECRET,
      }),
    ).toThrow(/Insecure production configuration/);
  });

  it('refuses short secrets in production', () => {
    expect(() =>
      assertSecureProductionEnv({ NODE_ENV: 'production', JWT_ACCESS_SECRET: 'short', JWT_REFRESH_SECRET: strongRefresh }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('refuses identical access and refresh secrets', () => {
    expect(() =>
      assertSecureProductionEnv({ NODE_ENV: 'production', JWT_ACCESS_SECRET: strongAccess, JWT_REFRESH_SECRET: strongAccess }),
    ).toThrow(/must differ/);
  });

  it('accepts strong unique secrets', () => {
    expect(() =>
      assertSecureProductionEnv({ NODE_ENV: 'production', JWT_ACCESS_SECRET: strongAccess, JWT_REFRESH_SECRET: strongRefresh }),
    ).not.toThrow();
  });
});
