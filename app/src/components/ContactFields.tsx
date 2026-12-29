import { GOVERNORATES } from '@/features/cart/governorates';
import type { User } from '@/lib/session';
import { Field } from './Field';

interface ContactFieldsProps {
  user: User;
  /** Paying needs every field. The account page only needs the name. */
  required?: boolean;
}

export function ContactFields({ user, required = false }: ContactFieldsProps) {
  return (
    <>
      <Field label="الاسم">
        <input
          name="name"
          autoComplete="name"
          maxLength={100}
          required
          defaultValue={user.full_name}
        />
      </Field>
      <Field label="رقم الموبايل">
        <input
          name="phone"
          type="tel"
          dir="ltr"
          autoComplete="tel"
          placeholder="01012345678"
          required={required}
          defaultValue={user.phone ?? ''}
        />
      </Field>
      <Field label="المحافظة">
        <select name="governorate" required={required} defaultValue={user.governorate ?? ''}>
          <option value="">اختاري المحافظة</option>
          {GOVERNORATES.map((governorate) => (
            <option key={governorate}>{governorate}</option>
          ))}
        </select>
      </Field>
      <Field label="العنوان بالتفصيل">
        <textarea
          name="address"
          autoComplete="street-address"
          maxLength={500}
          required={required}
          defaultValue={user.address ?? ''}
        />
      </Field>
    </>
  );
}
