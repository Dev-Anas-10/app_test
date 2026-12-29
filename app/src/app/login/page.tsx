import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { Field } from '@/components/Field';
import { GoogleButton } from '@/components/account/GoogleButton';
import { Header } from '@/components/home/Header';
import { logIn } from '@/features/account/actions';
import { getUser } from '@/lib/session';

export const metadata: Metadata = { title: 'تسجيل الدخول | لوفيرا' };

export default async function LoginPage() {
  if (await getUser()) redirect('/');
  const googleClientId = process.env.GOOGLE_CLIENT_ID;

  return (
    <>
      <Header />
      <main className="narrowPage">
        <h1>تسجيل الدخول</h1>
        {googleClientId && <GoogleButton clientId={googleClientId} />}
        <ActionForm action={logIn} submitLabel="دخول">
          <Field label="البريد الإلكتروني">
            <input name="email" type="email" dir="ltr" autoComplete="email" required />
          </Field>
          <Field label="كلمة المرور">
            <input
              name="password"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              required
            />
          </Field>
        </ActionForm>
        <p>
          معندكيش حساب؟ <Link href="/signup">اعملي حساب جديد</Link>
        </p>
      </main>
    </>
  );
}
