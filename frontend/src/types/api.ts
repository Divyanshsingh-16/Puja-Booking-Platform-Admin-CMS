export interface Bilingual {
  en: string;
  hi: string;
}

export interface Media {
  url: string;
  publicId?: string;
  alt?: Bilingual;
  width?: number;
  height?: number;
}

export interface Seo {
  title?: string;
  description?: string;
  keywords?: string[];
  ogImage?: string;
  canonical?: string;
}

export interface PujaCategory {
  _id: string;
  name: Bilingual;
  slug: string;
  description?: Bilingual;
  image?: Media | null;
  sortOrder?: number;
  isActive?: boolean;
}

export interface Puja {
  _id: string;
  name: Bilingual;
  slug: string;
  category: PujaCategory | string;
  shortDescription: Bilingual;
  description: Bilingual;
  significance?: Bilingual;
  benefits?: Bilingual[];
  vidhi?: Bilingual[];
  samagri?: Bilingual[];
  preparation?: Bilingual;
  durationMinutes: number;
  price: number;
  advanceAmount: number;
  priceOnRequest: boolean;
  featuredImage?: Media | null;
  gallery?: Media[];
  faqs?: { question: Bilingual; answer: Bilingual }[];
  seo?: Seo;
  isFeatured?: boolean;
  isPublished?: boolean;
  sortOrder?: number;
  createdAt?: string;
}

export interface CalendarSlot {
  id: string;
  startTime: string;
  endTime: string;
  label: Bilingual;
  capacity: number;
  bookedCount: number;
  remaining: number;
}

export interface CalendarDay {
  id: string;
  date: string;
  tithi: Bilingual;
  nakshatra: Bilingual;
  festival: Bilingual;
  muhuratStart: string;
  muhuratEnd: string;
  status: 'available' | 'fully_booked' | 'unavailable' | 'special';
  displayStatus: 'available' | 'fully_booked' | 'unavailable' | 'special';
  isSpecial: boolean;
  isBlocked: boolean;
  capacity: number;
  bookedCount: number;
  remaining: number;
  instructions: Bilingual;
  supportedPujas: { id: string; slug: string; name: Bilingual }[];
  slots: CalendarSlot[];
  bookable: boolean;
}

export interface PublicSettings {
  business: {
    name: Bilingual;
    tagline: Bilingual;
    phone: string;
    whatsapp: string;
    email: string;
    address: Bilingual;
    mapsUrl: string;
    workingHours: Bilingual;
    social: { facebook?: string; instagram?: string; youtube?: string; twitter?: string };
  };
  announcement: { enabled: boolean; text: Bilingual; link: string };
  booking: {
    advancePercentage: number;
    allowGuestCheckout: boolean;
    cancellationPolicy: Bilingual;
    maxDevoteesPerBooking: number;
  };
  analytics: { googleAnalyticsId: string; searchConsoleVerification: string };
  integrations: { payments: boolean; email: boolean; whatsapp: boolean };
}

export interface BookingAmount {
  pujaPrice: number;
  couponDiscount: number;
  totalAmount: number;
  advanceAmount: number;
  paidAmount: number;
  balanceAmount: number;
  paymentMode: 'advance' | 'full';
  currency: string;
}

export interface Devotee {
  name: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  gotra: string;
  numberOfDevotees: number;
  requirements: string;
  specialInstructions: string;
  locale: 'en' | 'hi';
}

export interface PublicBooking {
  id: string;
  bookingId: string;
  status: string;
  paymentStatus: string;
  puja: Puja | { name: Bilingual; slug: string; price?: number; durationMinutes?: number } | null;
  pujaDate: string;
  slotStartTime: string;
  slotEndTime: string;
  devotee: Devotee;
  amount: BookingAmount;
  rescheduleRequest?: {
    requestedDate: string | null;
    requestedTimeSlot: string | null;
    reason: string;
    requestedAt: string | null;
    status: 'none' | 'pending' | 'approved' | 'rejected';
  };
  createdAt: string;
  payments?: {
    _id: string;
    amount: number;
    mode: string;
    status: string;
    receipt: string;
    paidAt: string | null;
    createdAt: string;
  }[];
}

export interface BlogPost {
  _id: string;
  title: Bilingual;
  slug: string;
  excerpt: Bilingual;
  content: Bilingual;
  featuredImage?: Media | null;
  category?: { name: Bilingual; slug: string } | string;
  authorName?: string;
  tags?: string[];
  isFeatured?: boolean;
  publishedAt?: string | null;
  readingMinutes?: number;
  createdAt?: string;
}

export interface FAQItem {
  _id: string;
  question: Bilingual;
  answer: Bilingual;
  category: string;
  sortOrder?: number;
}

export interface Testimonial {
  _id: string;
  name: string;
  location?: string;
  rating: number;
  message: Bilingual;
  isVerified?: boolean;
  isFeatured?: boolean;
  createdAt?: string;
}

export interface GalleryItem {
  _id: string;
  title: Bilingual;
  type: 'image' | 'video';
  category: string;
  media: Media;
  thumbnail?: Media | null;
  youtubeId?: string;
  createdAt?: string;
}

export interface ContentPage {
  _id: string;
  slug: string;
  title: Bilingual;
  content: Bilingual;
  seo?: Seo;
}

export interface MenuItem {
  _id?: string;
  label: Bilingual;
  url: string;
  isExternal?: boolean;
  sortOrder?: number;
  isActive?: boolean;
}

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  status: string;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface AdminBooking {
  _id: string;
  bookingId: string;
  status: string;
  paymentStatus: string;
  puja: { _id: string; name: Bilingual; slug: string; price?: number; advanceAmount?: number } | null;
  customer?: { _id: string; name: string; phone: string; email: string; totalBookings?: number } | null;
  muhuratDate?: { _id: string; date: string; muhuratStart?: string; muhuratEnd?: string } | null;
  timeSlot?: { _id: string; startTime: string; endTime: string } | null;
  pujaDate: string;
  slotStartTime: string;
  slotEndTime: string;
  devotee: Devotee;
  amount: BookingAmount;
  adminNotes?: string;
  rescheduleRequest?: {
    requestedDate: string | null;
    requestedTimeSlot: string | null;
    reason: string;
    requestedAt: string | null;
    status: string;
  };
  history?: {
    _id: string;
    action: string;
    fromStatus: string;
    toStatus: string;
    note: string;
    actorLabel: string;
    createdAt: string;
  }[];
  payments?: {
    _id: string;
    amount: number;
    mode: string;
    status: string;
    receipt: string;
    razorpayOrderId?: string | null;
    razorpayPaymentId?: string | null;
    createdAt: string;
  }[];
  createdAt: string;
}

export interface DashboardReport {
  summary: {
    totalBookings: number;
    todayBookings: number;
    pendingBookings: number;
    confirmedBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    totalRevenue: number;
    pendingPayments: number;
    upcomingPujaDates: number;
  };
  recentBookings: AdminBooking[];
  recentCustomers: { _id: string; name: string; phone: string; email: string; createdAt: string }[];
  recentActivities: { _id: string; action: string; resource: string; actorEmail: string; createdAt: string }[];
  charts: {
    monthly: { _id: string; bookings: number; revenue: number }[];
    pujaDistribution: { name?: Bilingual; count: number }[];
    statusDistribution: { _id: string; count: number }[];
  };
}

export interface IntegrationStatus {
  [key: string]: { configured: boolean; label: string; envKeys: string[] };
}
