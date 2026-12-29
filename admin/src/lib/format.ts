const numberFormat = new Intl.NumberFormat('ar-EG-u-nu-latn', { maximumFractionDigits: 2 });

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function formatEgp(value: number): string {
  return `${numberFormat.format(value)} ج.م`;
}
