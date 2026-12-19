import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FAQAccordion } from './faq-accordion';

describe('FAQAccordion', () => {
  it('renders nothing for an empty list', () => {
    const { container } = render(<FAQAccordion items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('expands an answer on click', async () => {
    render(<FAQAccordion items={[{ id: '1', question: 'How do I book?', answer: 'Choose a puja and a date.' }]} />);
    const trigger = screen.getByRole('button', { name: 'How do I book?' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Choose a puja and a date.')).toBeVisible();
  });
});
