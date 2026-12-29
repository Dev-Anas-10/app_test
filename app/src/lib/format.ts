const egpFormat = new Intl.NumberFormat('ar-EG-u-nu-latn', { maximumFractionDigits: 2 });

export function formatEgp(value: number): string {
  return `${egpFormat.format(value)} ج.م`;
}
