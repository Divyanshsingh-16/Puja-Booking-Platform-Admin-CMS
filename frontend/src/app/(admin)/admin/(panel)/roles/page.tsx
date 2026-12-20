'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { useAdminI18n } from '@/lib/admin-i18n';

interface RoleEntry {
  name: string;
  label?: { en?: string };
  description?: { en?: string };
  permissions: string[];
}

export default function AdminRolesPage() {
  const { tr } = useAdminI18n();
  const [roles, setRoles] = useState<RoleEntry[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<RoleEntry[]>('/roles')
      .then(({ data }) => setRoles(data))
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Could not load roles');
        setRoles([]);
      });
  }, []);

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{tr('Roles & Permissions')}</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Permissions are enforced by the backend API on every protected request. Hiding a menu item is never the only
        protection.
      </p>

      {error ? <p className="mt-5 text-sm text-destructive">{error}</p> : null}

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles === null
          ? Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-56" />)
          : roles.map((role) => (
              <div key={role.name} className="rounded-lg border bg-card p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-lg font-semibold capitalize">{role.label?.en ?? role.name.replace(/_/g, ' ')}</h2>
                  <Badge variant="gold">{role.permissions.length}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{role.description?.en ?? role.name}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {role.permissions.map((permission) => (
                    <span key={permission} className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {permission}
                    </span>
                  ))}
                </div>
              </div>
            ))}
      </div>
      <p className="mt-6 rounded-md border border-gold/30 bg-gold/5 p-3 text-xs text-muted-foreground">
        Role definitions are seeded from the shared permission matrix. Changing role permissions requires a code or
        database change by a developer and is audited.
      </p>
    </div>
  );
}
