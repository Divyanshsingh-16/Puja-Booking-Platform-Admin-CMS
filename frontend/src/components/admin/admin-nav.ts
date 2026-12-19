import type { LucideIcon } from 'lucide-react';
import {
  Banknote,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Clock,
  CreditCard,
  FileText,
  GalleryHorizontalEnd,
  Gauge,
  HandCoins,
  HelpCircle,
  Image,
  LayoutDashboard,
  Megaphone,
  MessageSquareQuote,
  Navigation,
  Receipt,
  RotateCcw,
  ScrollText,
  Settings,
  ShieldCheck,
  Tags,
  TicketPercent,
  UserCog,
  Users,
} from 'lucide-react';

export interface AdminNavItem {
  href: string;
  label: string;
  Icon: LucideIcon;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const adminNav: AdminNavGroup[] = [
  {
    label: 'Overview',
    items: [{ href: '/admin', label: 'Dashboard', Icon: LayoutDashboard }],
  },
  {
    label: 'Bookings',
    items: [
      { href: '/admin/bookings', label: 'Bookings', Icon: ClipboardList },
      { href: '/admin/customers', label: 'Customers', Icon: Users },
      { href: '/admin/payments', label: 'Payments', Icon: CreditCard },
      { href: '/admin/refunds', label: 'Refunds', Icon: RotateCcw },
      { href: '/admin/coupons', label: 'Coupons', Icon: TicketPercent },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/admin/pujas', label: 'Puja Services', Icon: Gauge },
      { href: '/admin/puja-categories', label: 'Puja Categories', Icon: Tags },
      { href: '/admin/blogs', label: 'Blog', Icon: BookOpen },
      { href: '/admin/blog-categories', label: 'Blog Categories', Icon: FileText },
      { href: '/admin/gallery', label: 'Gallery', Icon: GalleryHorizontalEnd },
      { href: '/admin/testimonials', label: 'Testimonials', Icon: MessageSquareQuote },
      { href: '/admin/faqs', label: 'FAQs', Icon: HelpCircle },
      { href: '/admin/pages', label: 'Page CMS', Icon: ScrollText },
      { href: '/admin/menus', label: 'Navigation', Icon: Navigation },
      { href: '/admin/media', label: 'Media Library', Icon: Image },
    ],
  },
  {
    label: 'Calendar',
    items: [
      { href: '/admin/muhurat', label: 'Muhurat Calendar', Icon: CalendarDays },
      { href: '/admin/time-slots', label: 'Time Slots', Icon: Clock },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/admin/enquiries', label: 'Enquiries', Icon: MessageSquareQuote },
      { href: '/admin/notifications', label: 'Notifications', Icon: Megaphone },
      { href: '/admin/reports', label: 'Reports', Icon: Receipt },
      { href: '/admin/audit-logs', label: 'Audit Logs', Icon: ShieldCheck },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/admin/admin-users', label: 'Admin Users', Icon: UserCog },
      { href: '/admin/roles', label: 'Roles & Permissions', Icon: HandCoins },
      { href: '/admin/settings', label: 'Settings', Icon: Settings },
    ],
  },
];

export const adminNavExtras = {
  tickets: TicketPercent,
  banknote: Banknote,
};
