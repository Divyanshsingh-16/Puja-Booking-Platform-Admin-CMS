import type { Metadata } from 'next';
import { AdminLoginScreen } from '@/components/admin/admin-login-screen';

export const metadata: Metadata = { title: 'Admin Sign In' };

export default function AdminLoginPage() {
  return <AdminLoginScreen />;
}
