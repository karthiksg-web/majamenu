/**
 * Builds standard NPCI UPI deep-link URIs (`upi://pay?...`) for 0%-fee direct bank payments.
 * Works with GPay, PhonePe, Paytm, BHIM, Amazon Pay, and any UPI QR scanner app.
 */
export function isValidUpiId(upiId: string): boolean {
  const trimmed = upiId.trim();
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(trimmed);
}

export function buildUpiPaymentUri(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  orderNumber: string;
  currency?: string;
}): string {
  const safeAmount = Math.max(0, Number(params.amount) || 0).toFixed(2);
  const query = new URLSearchParams({
    pa: params.upiId.trim(),
    pn: params.payeeName.trim() || 'Restaurant',
    am: safeAmount,
    cu: params.currency || 'INR',
    tn: `Order ${params.orderNumber}`,
  });
  return `upi://pay?${query.toString()}`;
}
