import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { Logo } from '@/components/Logo';
import { Field } from '@/components/ui';
import { login } from '@/features/auth/actions';
import { getAdmin } from '@/lib/auth';
import styles from './login.module.css';

export const metadata: Metadata = { title: 'تسجيل الدخول' };

export default async function LoginPage() {
  if (await getAdmin()) redirect('/orders');

  return (
    <main className={styles.page}>
      <Logo />
      <div className={styles.panel}>
        <h1>تسجيل دخول الإدارة</h1>
        <ActionForm action={login} className={styles.form}>
          <Field label="البريد الإلكتروني">
            <input name="email" type="email" dir="ltr" autoComplete="username" required />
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
          <button type="submit" className="button primary">
            دخول
          </button>
        </ActionForm>
      </div>
    </main>
  );
}
