import { describe, expect, it } from 'vitest';
import { buildUpiPaymentUri, isValidUpiId } from '@/lib/upi';

describe('UPI direct payment helpers', () => {
  it('validates realistic Indian UPI IDs', () => {
    expect(isValidUpiId('sisyaacafe@okaxis')).toBe(true);
    expect(isValidUpiId('9448560938@ybl')).toBe(true);
    expect(isValidUpiId('invalid-upi')).toBe(false);
    expect(isValidUpiId('@okhdfc')).toBe(false);
  });

  it('builds a valid NPCI upi://pay deep-link with amount and order reference', () => {
    const uri = buildUpiPaymentUri({
      upiId: 'sisyaacafe@okaxis',
      payeeName: 'Sisyaa Cafe',
      amount: 299.5,
      orderNumber: 'ORD-4821',
    });
    expect(uri.startsWith('upi://pay?')).toBe(true);
    expect(uri).toContain('pa=sisyaacafe%40okaxis');
    expect(uri).toContain('am=299.50');
    expect(uri).toContain('cu=INR');
    expect(uri).toContain('tn=Order+ORD-4821');
  });
});
