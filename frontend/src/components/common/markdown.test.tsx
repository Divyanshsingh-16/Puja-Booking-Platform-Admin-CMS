import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Markdown } from './markdown';

describe('Markdown', () => {
  it('renders headings, lists and paragraphs', () => {
    render(<Markdown content={'## Heading\n\nFirst paragraph.\n\n- one\n- two\n\n1. first\n2. second'} />);
    expect(screen.getByRole('heading', { name: 'Heading' })).toBeInTheDocument();
    expect(screen.getByText('First paragraph.')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  it('gives headings stable anchors', () => {
    render(<Markdown content={'## Puja Vidhi'} />);
    expect(screen.getByRole('heading', { name: 'Puja Vidhi' })).toHaveAttribute('id', 'puja-vidhi');
  });

  it('never renders raw HTML from content', () => {
    const { container } = render(
      <Markdown content={'<script>alert("xss")</script>\n\n<img src=x onerror=alert(1)>'} />,
    );
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<script>');
  });

  it('renders safe inline formatting and links', () => {
    render(<Markdown content={'**bold** and [site](https://example.com)'} />);
    expect(screen.getByText('bold').tagName).toBe('STRONG');
    expect(screen.getByRole('link', { name: 'site' })).toHaveAttribute('href', 'https://example.com');
  });
});
