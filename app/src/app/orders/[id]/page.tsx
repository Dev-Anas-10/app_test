import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AutoRefresh } from '@/components/AutoRefresh';
import { Header } from '@/components/home/Header';
import { StatusBadge } from '@/features/orders/StatusBadge';
import {
  type OrderDetail,
  type OrderItem,
  type OrderPayment,
  type TrackingUpdate,
  getOrder,
} from '@/features/orders/queries';
import { ORDER_STATUS, ORDER_STEPS, SHIPMENT_STATUS } from '@/features/orders/status';
import { formatDate, formatDateTime, formatEgp } from '@/lib/format';
import { getUser } from '@/lib/session';
import styles from '../orders.module.css';

export const metadata: Metadata = { title: 'متابعة الطلب | لوفيرا' };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) redirect('/login');

  const result = await getOrder((await params).id, user.id);
  if (!result) redirect('/orders');
  const { order, items, payments, tracking } = result;

  const { description, group } = ORDER_STATUS[order.status];
  const currentStep = ORDER_STEPS.findIndex((step) => step.statuses.includes(order.status));
  const reason = order.rejection_reason ?? order.cancellation_reason;
  const isWaiting = ['pending_review', 'payment_under_review'].includes(order.status);
  const isConfirmed = ['paid', 'purchasing', 'shipped', 'delivered'].includes(order.status);
  const isFinished = group === 'closed' || order.status === 'delivered';

  return (
    <>
      <Header />
      {!isFinished && <AutoRefresh seconds={15} />}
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
          <div className={styles.state}>
            {isWaiting && <span className={`spinner ${styles.waiting}`} aria-hidden="true" />}
            <div>
              <h2>{ORDER_STATUS[order.status].label}</h2>
              <p>{description}</p>
              {isWaiting && <p className="muted">الصفحة بتتحدّث لوحدها.</p>}
            </div>
          </div>
          {order.status === 'awaiting_payment' && (
            <Link href={`/orders/${order.id}/pay`} className="primaryButton">
              ادفعي دلوقتي
            </Link>
          )}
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

        {isConfirmed && <TrackingCard updates={tracking} />}
        <DeliveryCard order={order} />
        {payments.length > 0 && <PaymentCard order={order} payments={payments} />}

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

function TrackingCard({ updates }: { updates: TrackingUpdate[] }) {
  return (
    <section className={styles.card}>
      <h2>تتبع الطلب</h2>
      {updates.length === 0 ? (
        <p className="muted">أول تحديث من المشرف هيظهر هنا.</p>
      ) : (
        <ol className={styles.tracking}>
          {updates.map((update) => (
            <li key={update.id}>
              <p>{update.message}</p>
              <p className="muted">{formatDateTime(update.created_at)}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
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
        </p>
      )}
    </section>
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
