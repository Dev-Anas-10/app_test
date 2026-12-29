import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { Field } from '@/components/Field';
import { Header } from '@/components/home/Header';
import { updateProfile } from '@/features/account/actions';
import { GOVERNORATES } from '@/features/cart/governorates';
import { getUser } from '@/lib/session';

export const metadata: Metadata = { title: 'إعدادات الحساب | لوفيرا' };

export default async function AccountPage() {
  const user = await getUser();
  if (!user) redirect('/login');

  return (
    <>
      <Header />
      <main className="narrowPage">
        <div>
          <h1>إعدادات الحساب</h1>
          <p className="muted">البيانات دي بتتكتب لوحدها في طلبك الجاي.</p>
        </div>
        <p>
          البريد الإلكتروني: <bdi>{user.email}</bdi>
        </p>
        <ActionForm action={updateProfile} submitLabel="حفظ البيانات">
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
              defaultValue={user.phone ?? ''}
            />
          </Field>
          <Field label="المحافظة">
            <select name="governorate" defaultValue={user.governorate ?? ''}>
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
              defaultValue={user.address ?? ''}
            />
          </Field>
        </ActionForm>
      </main>
    </>
  );
}
