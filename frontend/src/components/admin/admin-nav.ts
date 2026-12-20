import type { LucideIcon } from 'lucide-react';
import {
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
  /** Key inside the `admin.nav` translation namespace. */
  labelKey: string;
  Icon: LucideIcon;
}

export interface AdminNavGroup {
  /** Key inside the `admin.groups` translation namespace. */
  key: string;
  items: AdminNavItem[];
}

export const adminNav: AdminNavGroup[] = [
  {
    key: 'overview',
    items: [{ href: '/admin', labelKey: 'nav.dashboard', Icon: LayoutDashboard }],
  },
  {
    key: 'bookings',
    items: [
      { href: '/admin/bookings', labelKey: 'nav.bookings', Icon: ClipboardList },
      { href: '/admin/customers', labelKey: 'nav.customers', Icon: Users },
      { href: '/admin/payments', labelKey: 'nav.payments', Icon: CreditCard },
      { href: '/admin/refunds', labelKey: 'nav.refunds', Icon: RotateCcw },
      { href: '/admin/coupons', labelKey: 'nav.coupons', Icon: TicketPercent },
    ],
  },
  {
    key: 'content',
    items: [
      { href: '/admin/pujas', labelKey: 'nav.pujas', Icon: Gauge },
      { href: '/admin/puja-categories', labelKey: 'nav.pujaCategories', Icon: Tags },
      { href: '/admin/blogs', labelKey: 'nav.blogs', Icon: BookOpen },
      { href: '/admin/blog-categories', labelKey: 'nav.blogCategories', Icon: FileText },
      { href: '/admin/gallery', labelKey: 'nav.gallery', Icon: GalleryHorizontalEnd },
      { href: '/admin/testimonials', labelKey: 'nav.testimonials', Icon: MessageSquareQuote },
      { href: '/admin/faqs', labelKey: 'nav.faqs', Icon: HelpCircle },
      { href: '/admin/pages', labelKey: 'nav.pages', Icon: ScrollText },
      { href: '/admin/menus', labelKey: 'nav.menus', Icon: Navigation },
      { href: '/admin/media', labelKey: 'nav.media', Icon: Image },
    ],
  },
  {
    key: 'calendar',
    items: [
      { href: '/admin/muhurat', labelKey: 'nav.muhurat', Icon: CalendarDays },
      { href: '/admin/time-slots', labelKey: 'nav.timeSlots', Icon: Clock },
    ],
  },
  {
    key: 'operations',
    items: [
      { href: '/admin/enquiries', labelKey: 'nav.enquiries', Icon: MessageSquareQuote },
      { href: '/admin/notifications', labelKey: 'nav.notifications', Icon: Megaphone },
      { href: '/admin/reports', labelKey: 'nav.reports', Icon: Receipt },
      { href: '/admin/audit-logs', labelKey: 'nav.auditLogs', Icon: ShieldCheck },
    ],
  },
  {
    key: 'system',
    items: [
      { href: '/admin/admin-users', labelKey: 'nav.adminUsers', Icon: UserCog },
      { href: '/admin/roles', labelKey: 'nav.roles', Icon: HandCoins },
      { href: '/admin/settings', labelKey: 'nav.settings', Icon: Settings },
    ],
  },
];
