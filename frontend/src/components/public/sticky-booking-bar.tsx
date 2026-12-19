import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';

interface StickyBookingBarProps {
  price: number;
  priceOnRequest: boolean;
  priceOnRequestLabel: string;
  bookLabel: string;
  bookHref: string;
  pujaName: string;
}

/** Mobile-only sticky CTA for detail pages. */
export function StickyBookingBar({
  price,
  priceOnRequest,
  priceOnRequestLabel,
  bookLabel,
  bookHref,
  pujaName,
}: StickyBookingBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gold/30 bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">{pujaName}</p>
          <p className="font-serif text-lg font-semibold text-primary">
            {priceOnRequest || price === 0 ? priceOnRequestLabel : formatCurrency(price)}
          </p>
        </div>
        <Button asChild className="shrink-0">
          <Link href={bookHref}>{bookLabel}</Link>
        </Button>
      </div>
    </div>
  );
}
