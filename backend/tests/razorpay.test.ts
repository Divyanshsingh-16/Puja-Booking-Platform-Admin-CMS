import { describe, expect, it } from 'vitest';
import { computePaymentSignature, computeWebhookSignature } from '../src/integrations/razorpay';

describe('payment signature helpers', () => {
  it('matches a known Razorpay payment signature', () => {
    expect(computePaymentSignature('order_1', 'pay_1', 'secret_key')).toBe(
      'd6965562d9ab5b7c7ff5f0c2c5a0a67f9693330fbcbd3478177490ac403be2bd',
    );
  });

  it('matches a known webhook signature', () => {
    expect(computeWebhookSignature('{"event":"payment.captured"}', 'whsec')).toBe(
      '4673dd707ef4c41b987cb7fefe1583142dc702388c93145b7814b9ad3d3c183e',
    );
  });

  it('changes with the payload', () => {
    expect(computePaymentSignature('order_1', 'pay_2', 'secret_key')).not.toBe(
      computePaymentSignature('order_1', 'pay_1', 'secret_key'),
    );
  });
});
