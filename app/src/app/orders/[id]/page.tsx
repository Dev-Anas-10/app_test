import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Header } from '@/components/home/Header';
import { StatusBadge } from '@/features/orders/StatusBadge';
import { type OrderDetail, type OrderItem, getOrder } from '@/features/orders/queries';
import { ORDER_STATUS, ORDER_STEPS, SHIPMENT_STATUS } from '@/features/orders/status';
import { formatDate, formatEgp } from '@/lib/format';
import { getUser } from '@/lib/session';
import styles from '../orders.module.css';

export const metadata: Metadata = { title: 'متابعة الطلب | لوفيرا' };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) redirect('/login');

  const result = await getOrder((await params).id, user.id);
  if (!result) redirect('/orders');
  const { order, items } = result;

  const { description, group } = ORDER_STATUS[order.status];
  const currentStep = ORDER_STEPS.findIndex((step) => step.statuses.includes(order.status));
  const reason = order.rejection_reason ?? order.cancellation_reason ?? order.payment_note;

  return (
    <>
      <Header />
      <main className={styles.page}>
        <Link href="/orders">كل طلباتي</Link>
        <div className={styles.row}>
          <div>
            <h1>
              طلب <bdi>{order.order_number}</bdi>
            </h1>
            <p className="muted">{formatDate(order.created_at)}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <section className={styles.card}>
          <p>{description}</p>
          {reason && <p className={styles.note}>{reason}</p>}
          {order.admin_comment && (
            <p className={styles.note}>
              <strong>ملاحظة المشرف:</strong> {order.admin_comment}
            </p>
          )}
          {group !== 'closed' && (
            <ol className={styles.steps}>
              {ORDER_STEPS.map((step, index) => {
                const done = index < currentStep || order.status === 'delivered';
                const state = done ? 'done' : index === currentStep ? 'current' : 'next';
                return (
                  <li
                    key={step.label}
                    data-state={state}
                    aria-current={state === 'current' ? 'step' : undefined}
                  >
                    {step.label}
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <DeliveryCard order={order} />

        <section className={styles.card}>
          <h2>المنتجات ({items.length})</h2>
          <ul className={styles.items}>
            {items.map((item) => (
              <Item key={item.id} item={item} />
            ))}
          </ul>
          <dl className={styles.totals}>
            <div>
              <dt>المنتجات المتاحة</dt>
              <dd>{formatEgp(order.items_subtotal_egp)}</dd>
            </div>
            {order.service_fee_egp > 0 && (
              <div>
                <dt>رسوم الخدمة ({order.service_fee_percent}%)</dt>
                <dd>{formatEgp(order.service_fee_egp)}</dd>
              </div>
            )}
            <div>
              <dt>الشحن</dt>
              <dd>{order.shipping_fee_egp > 0 ? formatEgp(order.shipping_fee_egp) : 'مجاني'}</dd>
            </div>
            <div className={styles.total}>
              <dt>الإجمالي</dt>
              <dd>{formatEgp(order.total_egp)}</dd>
            </div>
          </dl>
          {order.status === 'pending_review' && (
            <p className="muted">السعر تقديري لحد ما المشرف يوافق على الطلب.</p>
          )}
        </section>
      </main>
    </>
  );
}

function DeliveryCard({ order }: { order: OrderDetail }) {
  const rows: [string, ReactNode][] = [
    ['الشحنة الدولية', order.shipment_status && SHIPMENT_STATUS[order.shipment_status]],
    ['شركة التوصيل', order.delivery_carrier],
    [
      'رقم البوليصة',
      order.delivery_tracking_number && <bdi dir="ltr">{order.delivery_tracking_number}</bdi>,
    ],
    [
      'التوصيل المتوقع',
      order.estimated_delivery && formatDate(new Date(`${order.estimated_delivery}T12:00:00Z`)),
    ],
    ['ملاحظة', order.delivery_note],
  ];
  const filled = rows.filter(([, value]) => value);
  if (!filled.length) return null;

  return (
    <section className={styles.card}>
      <h2>الشحن والتوصيل</h2>
      <dl className={styles.totals}>
        {filled.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {order.delivery_tracking_url && (
        <a
          href={order.delivery_tracking_url}
          target="_blank"
          rel="noopener noreferrer"
          className="pillButton"
        >
          تتبع الشحنة
        </a>
      )}
    </section>
  );
}

function Item({ item }: { item: OrderItem }) {
  const details = [
    item.color && `اللون: ${item.color}`,
    item.size && `المقاس: ${item.size}`,
    `الكمية: ${item.quantity}`,
  ].filter(Boolean);

  return (
    <li className={styles.item} data-available={item.status === 'available'}>
      {item.image_url ? (
        <img src={item.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
      ) : (
        <span />
      )}
      <div>
        <h3>{item.name}</h3>
        <p className="muted">{details.join('، ')}</p>
        {item.status === 'available' ? (
          <p>
            <strong>
              {item.line_total_egp === null
                ? 'السعر يتحدد عند المراجعة'
                : formatEgp(item.line_total_egp)}
            </strong>
          </p>
        ) : (
          <p className={styles.excluded}>
            {item.status === 'out_of_stock' ? 'نفد من شي إن' : 'المشرف استبعده'}، ومش محسوب في
            الإجمالي
          </p>
        )}
        {item.admin_comment && <p>ملاحظة المشرف: {item.admin_comment}</p>}
      </div>
    </li>
  );
}
