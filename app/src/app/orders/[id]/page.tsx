import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AutoRefresh } from '@/components/AutoRefresh';
import { Header } from '@/components/home/Header';
import { OrderItems } from '@/features/orders/OrderItems';
import { OrderTracking } from '@/features/orders/OrderTracking';
import { type OrderDetail, type OrderPayment, getOrder } from '@/features/orders/queries';
import { ORDER_STATUS } from '@/features/orders/status';
import { formatDate, formatEgp } from '@/lib/format';
import { getUser } from '@/lib/session';
import styles from '../orders.module.css';

export const metadata: Metadata = { title: 'متابعة الطلب | لوفيرا' };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) redirect('/login');

  const result = await getOrder((await params).id, user.id);
  if (!result) redirect('/orders');
  const { order, items, payments, tracking } = result;

  const isFinished = ORDER_STATUS[order.status].group === 'closed' || order.status === 'delivered';

  return (
    <>
      <Header />
      {!isFinished && <AutoRefresh seconds={15} />}
      <main className={styles.page}>
        <Link href="/orders">كل طلباتي</Link>
        <div>
          <h1>
            طلب <bdi>{order.order_number}</bdi>
          </h1>
          <p className="muted">{formatDate(order.created_at)}</p>
        </div>

        <OrderTracking order={order} updates={tracking} />
        {payments.length > 0 && <PaymentCard order={order} payments={payments} />}
        <OrderItems title="المنتجات" order={order} items={items} />
      </main>
    </>
  );
}

const PAYMENT_METHOD = {
  instapay: 'إنستاباي',
  vodafone_cash: 'فودافون كاش',
  other_wallet: 'محفظة',
  cash_on_delivery: 'كاش عند الاستلام',
};

const PAYMENT_STATUS = {
  submitted: 'بنراجعها',
  verified: 'اتأكدت',
  rejected: 'مرفوضة',
};

function PaymentCard({ order, payments }: { order: OrderDetail; payments: OrderPayment[] }) {
  const paid = payments
    .filter((payment) => payment.status === 'verified')
    .reduce((sum, payment) => sum + payment.amount_egp, 0);
  const left = Math.max(0, order.total_egp - paid);
  const latest = payments.at(-1);

  return (
    <section className={styles.card}>
      <h2>الدفع</h2>
      {order.payment_plan && (
        <p>
          {order.payment_plan === 'full' ? 'المبلغ كامل' : 'دفع 50% والباقي عند الاستلام'}
        </p>
      )}
      <dl className={styles.totals}>
        {payments.map((payment) => (
          <div key={payment.id}>
            <dt>
              {PAYMENT_METHOD[payment.method]} ({PAYMENT_STATUS[payment.status]})
              {payment.transaction_reference && (
                <span className="muted">
                  {' '}
                  رقم <bdi>{payment.transaction_reference}</bdi>
                </span>
              )}
            </dt>
            <dd>{formatEgp(payment.amount_egp)}</dd>
          </div>
        ))}
        <div className={styles.total}>
          <dt>
            {left === 0
              ? 'مدفوع بالكامل'
              : order.payment_plan === 'deposit' && paid > 0
                ? 'الباقي عند الاستلام'
                : 'لسه ما اتأكدش'}
          </dt>
          <dd>{formatEgp(left > 0 ? left : paid)}</dd>
        </div>
      </dl>
      {latest?.status === 'rejected' && (
        <p className={styles.note}>
          آخر دفعة ما اتأكدتش. {latest.admin_note}
          {order.status === 'awaiting_payment' &&
            ' فاضل لك محاولة واحدة، فراجعي رقم العملية كويس قبل ما تبعتيه.'}
        </p>
      )}
    </section>
  );
}
