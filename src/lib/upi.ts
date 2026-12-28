/**
 * Builds standard NPCI UPI deep-link URIs (`upi://pay?...`) and app-specific schemes
 * for 0%-fee direct bank payments (PhonePe, Google Pay, Paytm, BHIM).
 */
export function isValidUpiId(upiId: string): boolean {
  const trimmed = upiId.trim();
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(trimmed);
}

export interface UpiPaymentParams {
  upiId: string;
  payeeName: string;
  amount: number;
  orderNumber: string;
  currency?: string;
}

function buildUpiQuery(params: UpiPaymentParams): string {
  const safeAmount = Math.max(0, Number(params.amount) || 0).toFixed(2);
  return new URLSearchParams({
    pa: params.upiId.trim(),
    pn: params.payeeName.trim() || 'Restaurant',
    am: safeAmount,
    cu: params.currency || 'INR',
    tn: `Order ${params.orderNumber}`,
  }).toString();
}

export function buildUpiPaymentUri(params: UpiPaymentParams): string {
  return `upi://pay?${buildUpiQuery(params)}`;
}

export interface UpiAppLinks {
  generic: string;
  phonepe: string;
  gpay: string;
  paytm: string;
  bhim: string;
}

export function buildUpiAppLinks(params: UpiPaymentParams): UpiAppLinks {
  const qs = buildUpiQuery(params);
  return {
    generic: `upi://pay?${qs}`,
    phonepe: `phonepe://pay?${qs}`,
    gpay: `tez://upi/pay?${qs}`,
    paytm: `paytmmp://pay?${qs}`,
    bhim: `bhim://upi/pay?${qs}`,
  };
}
