import { cn } from '@/lib/utils';

/** Lotus mark drawn with simple geometry - no client imagery required. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label="Pandit Ji Puja Services"
      className={cn('h-10 w-10', className)}
    >
      <circle cx="24" cy="24" r="22.5" fill="none" stroke="hsl(var(--gold))" strokeWidth="1" />
      <circle cx="24" cy="24" r="19.5" fill="none" stroke="hsl(var(--gold))" strokeOpacity="0.35" strokeWidth="0.6" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <circle
          key={angle}
          cx={24 + 19.5 * Math.cos((angle * Math.PI) / 180)}
          cy={24 + 19.5 * Math.sin((angle * Math.PI) / 180)}
          r="0.9"
          fill="hsl(var(--gold))"
        />
      ))}
      <g fill="currentColor" className="text-primary">
        <path d="M24 12c2.8 3.6 4.2 6.6 4.2 9.3 0 2.8-1.4 5-4.2 6.9-2.8-1.9-4.2-4.1-4.2-6.9 0-2.7 1.4-5.7 4.2-9.3Z" />
        <path d="M14.4 16.6c3.9 1 6.7 2.7 8.5 5.2 1.7 2.5 2 5.2 1 8.3-3.3-.5-5.8-1.8-7.5-4-1.7-2.2-2.4-5.4-2-9.5Z" opacity="0.85" />
        <path d="M33.6 16.6c.4 4.1-.3 7.3-2 9.5-1.7 2.2-4.2 3.5-7.5 4-1-3.1-.7-5.8 1-8.3 1.8-2.5 4.6-4.2 8.5-5.2Z" opacity="0.85" />
        <path d="M12.5 26.4c4 0 7 1 9.1 2.9 2 1.9 3.1 4.4 3.3 7.5-3.6.5-6.6-.1-8.9-1.7-2.3-1.6-3.6-4.4-3.5-8.7Z" opacity="0.7" />
        <path d="M35.5 26.4c.1 4.3-1.2 7.1-3.5 8.7-2.3 1.6-5.3 2.2-8.9 1.7.2-3.1 1.3-5.6 3.3-7.5 2.1-1.9 5.1-2.9 9.1-2.9Z" opacity="0.7" />
      </g>
      <circle cx="24" cy="31.5" r="1.6" fill="hsl(var(--gold))" />
    </svg>
  );
}
