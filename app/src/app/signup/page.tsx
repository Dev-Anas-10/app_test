import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { Field } from '@/components/Field';
import { GoogleButton } from '@/components/account/GoogleButton';
import { Header } from '@/components/home/Header';
import { signUp } from '@/features/account/actions';
import { getUser } from '@/lib/session';

export const metadata: Metadata = { title: 'حساب جديد | لوفيرا' };

export default async function SignUpPage() {
  if (await getUser()) redirect('/');
  const googleClientId = process.env.GOOGLE_CLIENT_ID;

  return (
    <>
      <Header />
      <main className="narrowPage">
        <div>
          <h1>اعملي حساب جديد</h1>
          <p className="muted">بالحساب تقدري تستخرجي سلتك وتبعتيها للمراجعة.</p>
        </div>
        {googleClientId && <GoogleButton clientId={googleClientId} />}
        <ActionForm action={signUp} submitLabel="إنشاء الحساب">
          <Field label="الاسم">
            <input name="name" autoComplete="name" maxLength={100} required />
          </Field>
          <Field label="البريد الإلكتروني">
            <input name="email" type="email" dir="ltr" autoComplete="email" required />
          </Field>
          <Field label="كلمة المرور (8 حروف أو أكتر)">
            <input
              name="password"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </Field>
        </ActionForm>
        <p>
          عندك حساب؟ <Link href="/login">سجّلي دخول</Link>
        </p>
      </main>
    </>
  );
}
