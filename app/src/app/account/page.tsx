import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { ContactFields } from '@/components/ContactFields';
import { Header } from '@/components/home/Header';
import { updateProfile } from '@/features/account/actions';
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
          <p className="muted">البيانات دي بتتكتب لوحدها وانتي بتدفعي طلبك الجاي.</p>
        </div>
        <p>
          البريد الإلكتروني: <bdi>{user.email}</bdi>
        </p>
        <ActionForm action={updateProfile} submitLabel="حفظ البيانات">
          <ContactFields user={user} />
        </ActionForm>
      </main>
    </>
  );
}
