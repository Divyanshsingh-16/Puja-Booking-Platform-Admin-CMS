'use client';

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

export interface FAQEntry {
  id: string;
  question: string;
  answer: string;
}

export function FAQAccordion({ items, className }: { items: FAQEntry[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <Accordion type="single" collapsible className={className}>
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionTrigger className="font-serif text-base">{item.question}</AccordionTrigger>
          <AccordionContent className="text-sm leading-7">{item.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
