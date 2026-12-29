import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Header } from '@/components/home/Header';
import { query } from '@/lib/db';
import { getUser } from '@/lib/session';

export const metadata: Metadata = { title: 'طلبك وصل | لوفيرا' };

interface OrderSentPageProps {
  searchParams: Promise<{ id?: string | string[] }>;
}

export default async function OrderSentPage({ searchParams }: OrderSentPageProps) {
  const user = await getUser();
  if (!user) redirect('/login');

  const { id } = await searchParams;
  const [order] = await query<{ order_number: string }>(
    'SELECT order_number FROM orders WHERE id::text = $1 AND user_id = $2',
    [typeof id === 'string' ? id : '', user.id],
  );
  if (!order) redirect('/');

  return (
    <>
      <Header />
      <main className="narrowPage">
        <h1>طلبك وصل للمشرف</h1>
        <p>
          رقم الطلب <strong dir="ltr">{order.order_number}</strong>. المشرف هيراجع المنتجات والأسعار
          وتقدري تتابعي حالته من «طلباتي».
        </p>
        <Link href={`/orders/${id}`} className="primaryButton">
          متابعة الطلب
        </Link>
        <Link href="/" className="pillButton">
          استخراج سلة تانية
        </Link>
      </main>
    </>
  );
}
