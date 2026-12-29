import { GOVERNORATES } from '@/features/cart/governorates';
import { text } from '@/lib/action';
import { readPhone } from '@/lib/phone';

export interface Contact {
  name: string;
  phone: string | null;
  governorate: string | null;
  address: string | null;
}

/** Reads what ContactFields sends. With `required`, nothing may be left empty. */
export function readContact(form: FormData, required: boolean): Contact | { error: string } {
  const name = text(form, 'name', 100);
  const phoneText = text(form, 'phone', 30);
  const phone = readPhone(phoneText);
  const governorate = text(form, 'governorate', 50);
  const address = text(form, 'address', 500);

  if (!name) return { error: 'اكتبي اسمك.' };
  if (!phone && (required || phoneText)) {
    return { error: 'اكتبي رقم موبايل مصري صحيح، زي 01012345678.' };
  }
  if (!GOVERNORATES.includes(governorate) && (required || governorate)) {
    return { error: 'اختاري المحافظة.' };
  }
  if (!address && required) return { error: 'اكتبي عنوان التوصيل بالتفصيل.' };
  return { name, phone, governorate: governorate || null, address: address || null };
}
