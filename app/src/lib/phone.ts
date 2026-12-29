/** Accepts Arabic digits, spaces and the +20 prefix. Returns 01xxxxxxxxx or null. */
export function readPhone(value: string): string | null {
  const phone = value
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/\D/g, '')
    .replace(/^(?:00)?20(?=1)/, '0');
  return /^01[0125]\d{8}$/.test(phone) ? phone : null;
}
