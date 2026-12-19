import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { MonthCalendar } from '@/components/public/month-calendar';
import { renderWithIntl } from '@/test/render';
import type { CalendarDay } from '@/types/api';

function makeDay(overrides: Partial<CalendarDay> = {}): CalendarDay {
  return {
    id: 'day-1',
    date: '2026-12-25',
    tithi: { en: 'Panchami', hi: 'पंचमी' },
    nakshatra: { en: 'Rohini', hi: 'रोहिणी' },
    festival: { en: '', hi: '' },
    muhuratStart: '08:00',
    muhuratEnd: '12:00',
    status: 'available',
    displayStatus: 'available',
    isSpecial: false,
    isBlocked: false,
    capacity: 5,
    bookedCount: 1,
    remaining: 4,
    instructions: { en: '', hi: '' },
    supportedPujas: [],
    slots: [{ id: 'slot-1', startTime: '08:00', endTime: '10:00', label: { en: '', hi: '' }, capacity: 2, bookedCount: 0, remaining: 2 }],
    bookable: true,
    ...overrides,
  };
}

describe('MonthCalendar', () => {
  it('renders the month and weekday headers', () => {
    renderWithIntl(
      <MonthCalendar year={2026} month={12} days={[]} onSelect={vi.fn()} onMonthChange={vi.fn()} locale="en" />,
    );
    expect(screen.getByText('December 2026')).toBeInTheDocument();
    expect(screen.getByText('Sun')).toBeInTheDocument();
    expect(screen.getByText('Sat')).toBeInTheDocument();
  });

  it('selects a published Muhurat day', () => {
    const onSelect = vi.fn();
    const day = makeDay();
    renderWithIntl(
      <MonthCalendar year={2026} month={12} days={[day]} onSelect={onSelect} onMonthChange={vi.fn()} locale="en" />,
    );
    fireEvent.click(screen.getByRole('button', { name: /25 - Available/ }));
    expect(onSelect).toHaveBeenCalledWith(day);
  });

  it('marks a fully booked day in its accessible label', () => {
    const day = makeDay({ displayStatus: 'fully_booked', bookable: false, remaining: 0 });
    renderWithIntl(
      <MonthCalendar year={2026} month={12} days={[day]} onSelect={vi.fn()} onMonthChange={vi.fn()} locale="en" />,
    );
    expect(screen.getByRole('button', { name: /25 - Fully booked/ })).toBeInTheDocument();
  });

  it('navigates months', () => {
    const onMonthChange = vi.fn();
    renderWithIntl(
      <MonthCalendar year={2026} month={1} days={[]} onSelect={vi.fn()} onMonthChange={onMonthChange} locale="en" />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(onMonthChange).toHaveBeenCalledWith(2025, 12);
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(onMonthChange).toHaveBeenCalledWith(2026, 2);
  });
});
