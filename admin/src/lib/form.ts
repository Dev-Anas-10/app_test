import { UserError } from './action';
import { isDate } from './dates';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

/** Links come from customers and SHEIN, so only web addresses are trusted. */
export function safeUrl(value: string | null): string | undefined {
  return value && /^https?:\/\//i.test(value) ? value : undefined;
}

export function optionalText(form: FormData, name: string): string | null {
  const value = form.get(name);
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function requiredText(form: FormData, name: string, label: string): string {
  const value = optionalText(form, name);
  if (!value) throw new UserError(`اكتب ${label}.`);
  return value;
}

export function optionalUrl(form: FormData, name: string, label: string): string | null {
  const value = optionalText(form, name);
  if (value && !safeUrl(value)) throw new UserError(`${label} لازم يبدأ بـ https://`);
  return value;
}

export function optionalDate(form: FormData, name: string, label: string): string | null {
  const value = optionalText(form, name);
  if (value && !isDate(value)) throw new UserError(`${label} غير صحيح.`);
  return value;
}

interface NumberRules {
  min: number;
  max: number;
  integer?: boolean;
}

export function optionalNumber(
  form: FormData,
  name: string,
  label: string,
  { min, max, integer = false }: NumberRules,
): number | null {
  const text = optionalText(form, name);
  if (text === null) return null;

  const value = Number(text);
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new UserError(`${label}: اكتب ${integer ? 'رقم صحيح' : 'رقم'} من ${min} إلى ${max}.`);
  }
  return value;
}

export function requiredNumber(
  form: FormData,
  name: string,
  label: string,
  rules: NumberRules,
): number {
  const value = optionalNumber(form, name, label, rules);
  if (value === null) throw new UserError(`اكتب ${label}.`);
  return value;
}

export function uuidList(form: FormData, name: string): string[] {
  const values = form.getAll(name).filter((value): value is string => typeof value === 'string');
  return [...new Set(values.filter(isUuid))];
}
