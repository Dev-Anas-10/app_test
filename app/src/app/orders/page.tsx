import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PaymentCountdown } from '@/components/PaymentCountdown';
import { Header } from '@/components/home/Header';
import { StatusBadge } from '@/features/orders/StatusBadge';
import { type OrderRow, listOrders } from '@/features/orders/queries';
import { ORDER_GROUPS, ORDER_STATUS } from '@/features/orders/status';
import { formatDate, formatEgp } from '@/lib/format';
import { getUser } from '@/lib/session';
import styles from './orders.module.css';

export const metadata: Metadata = { title: 'طلباتي | لوفيرا' };

export default async function OrdersPage() {
  const user = await getUser();
  if (!user) redirect('/login');
  const orders = await listOrders(user.id);

  return (
    <>
      <Header />
      <main className={styles.page}>
        <h1>طلباتي</h1>
        {orders.length === 0 && (
          <div className={styles.card}>
            <p>لسه ما بعتيش أي طلب. استخرجي سلتك من شي إن وابعتيها للمراجعة.</p>
            <Link href="/" className="primaryButton">
              استخراج سلة
            </Link>
          </div>
        )}
        {ORDER_GROUPS.map(({ group, title }) => {
          const matching = orders.filter((order) => ORDER_STATUS[order.status].group === group);
          if (!matching.length) return null;
          return (
            <section key={group} className={styles.group}>
              <h2>
                {title} ({matching.length})
              </h2>
              <ul className={styles.list}>
                {matching.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </ul>
            </section>
          );
        })}
      </main>
    </>
  );
}

function OrderCard({ order }: { order: OrderRow }) {
  const isPayable = order.status === 'awaiting_payment';
  return (
    <li>
      <Link
        href={isPayable ? `/orders/${order.id}/pay` : `/orders/${order.id}`}
        className={`${styles.card} ${styles.order}`}
      >
        <span className={styles.row}>
          <strong dir="ltr">{order.order_number}</strong>
          <StatusBadge status={order.status} />
        </span>
        <span className={styles.row}>
          <span className={styles.images}>
            {order.images?.map((image, index) => (
              <img key={index} src={image} alt="" loading="lazy" referrerPolicy="no-referrer" />
            ))}
          </span>
          <span className={styles.numbers}>
            <strong>{formatEgp(order.total_egp)}</strong>
            <span className="muted">عدد المنتجات: {order.products}</span>
            <span className="muted">{formatDate(order.created_at)}</span>
          </span>
        </span>
        {isPayable && order.seconds_left !== null && (
          <PaymentCountdown secondsLeft={order.seconds_left} compact />
        )}
        {isPayable && <span className="primaryButton">ادفعي دلوقتي</span>}
      </Link>
    </li>
  );
}
