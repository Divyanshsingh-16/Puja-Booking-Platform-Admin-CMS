import { MessageCircle } from 'lucide-react';
import { whatsappLink } from '@/config/site';

/** Rendered only when a WhatsApp number is configured - no dead buttons. */
export function WhatsAppFloatingButton({ phone, message }: { phone?: string; message?: string }) {
  const href = phone ? whatsappLink(phone, message) : '';
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp"
      className="fixed bottom-5 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#1FA855] text-white shadow-lg shadow-black/20 transition hover:scale-105 hover:bg-[#178a45] sm:bottom-6 sm:right-6 sm:h-14 sm:w-14"
    >
      <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7" />
    </a>
  );
}
