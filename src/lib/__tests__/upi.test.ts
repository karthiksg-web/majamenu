import { describe, expect, it } from 'vitest';
import { buildUpiAppLinks, buildUpiPaymentUri, isValidUpiId } from '@/lib/upi';

describe('UPI direct payment helpers', () => {
  it('validates realistic Indian UPI IDs', () => {
    expect(isValidUpiId('example@okaxis')).toBe(true);
    expect(isValidUpiId('merchant@ybl')).toBe(true);
    expect(isValidUpiId('invalid-upi')).toBe(false);
    expect(isValidUpiId('@okhdfc')).toBe(false);
  });

  it('builds a valid NPCI upi://pay deep-link with amount and order reference', () => {
    const uri = buildUpiPaymentUri({
      upiId: 'example@okaxis',
      payeeName: 'Sample Cafe',
      amount: 299.5,
      orderNumber: 'ORD-4821',
    });
    expect(uri.startsWith('upi://pay?')).toBe(true);
    expect(uri).toContain('pa=example%40okaxis');
    expect(uri).toContain('am=299.50');
    expect(uri).toContain('cu=INR');
    expect(uri).toContain('tn=Order+ORD-4821');
  });

  it('builds direct schemes for PhonePe, Google Pay, Paytm, BHIM, and generic UPI', () => {
    const links = buildUpiAppLinks({
      upiId: 'example@okaxis',
      payeeName: 'Sample Cafe',
      amount: 150,
      orderNumber: 'ORD-1024',
    });
    expect(links.phonepe.startsWith('phonepe://pay?')).toBe(true);
    expect(links.gpay.startsWith('tez://upi/pay?')).toBe(true);
    expect(links.paytm.startsWith('paytmmp://pay?')).toBe(true);
    expect(links.bhim.startsWith('bhim://upi/pay?')).toBe(true);
    expect(links.generic.startsWith('upi://pay?')).toBe(true);
    expect(links.phonepe).toContain('am=150.00');
  });
});
