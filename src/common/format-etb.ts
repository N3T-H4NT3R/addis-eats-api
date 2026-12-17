/** Format an amount stored as whole santim into a readable ETB amount. */
export function formatEtb(amountSantim: number): string {
  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency: 'ETB',
    currencyDisplay: 'code',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(amountSantim / 100)
    .replace(/[\u00a0\u202f]/g, ' ');
}
