const egpFormat = new Intl.NumberFormat('ar-EG-u-nu-latn', { maximumFractionDigits: 2 });

export function formatEgp(value: number): string {
  return `${egpFormat.format(value)} ج.م`;
}

const dateFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  timeZone: 'Africa/Cairo',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function formatDate(value: Date): string {
  return dateFormat.format(value);
}
