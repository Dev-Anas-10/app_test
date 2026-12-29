/** What a form shows after it was submitted. Null means nothing to show. */
export type ActionState = { error?: string; success?: string } | null;

export const UNEXPECTED_ERROR = 'حصلت مشكلة عندنا. جرّبي تاني بعد شوية.';

export function text(form: FormData, name: string, maxLength = 300): string {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}
