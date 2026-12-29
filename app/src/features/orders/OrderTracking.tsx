import type { ReactNode } from 'react';
import Link from 'next/link';
import { PaymentCountdown } from '@/components/PaymentCountdown';
import { formatDate, formatDateTime } from '@/lib/format';
import styles from './OrderTracking.module.css';
import type { OrderDetail, TrackingUpdate } from './queries';
import { ORDER_STATUS, ORDER_STEPS, SHIPMENT_STATUS } from './status';

interface OrderTrackingProps {
  order: OrderDetail;
  updates: TrackingUpdate[];
}

/** Where the order is: its stage, the admin's updates and the delivery details. */
export function OrderTracking({ order, updates }: OrderTrackingProps) {
  const { label, description, group } = ORDER_STATUS[order.status];
  const currentStep = ORDER_STEPS.findIndex((step) => step.statuses.includes(order.status));
  const isWaiting = ['pending_review', 'payment_under_review'].includes(order.status);
  const isConfirmed = ['paid', 'purchasing', 'shipped', 'delivered'].includes(order.status);
  const reason = order.rejection_reason ?? order.cancellation_reason;
  const facts = deliveryFacts(order);

  return (
    <section className={styles.card}>
      <div className={styles.now} data-group={group}>
        {currentStep >= 0 && (
          <span className={styles.nowIcon}>
            {isWaiting ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <Icon path={ORDER_STEPS[currentStep].icon} size={30} />
            )}
          </span>
        )}
        <div>
          <h2>{label}</h2>
          <p>{description}</p>
          {isWaiting && <p>الصفحة بتتحدّث لوحدها.</p>}
        </div>
      </div>

      {order.status === 'awaiting_payment' && (
        <>
          {order.seconds_left !== null && <PaymentCountdown secondsLeft={order.seconds_left} />}
          <Link href={`/orders/${order.id}/pay`} className="primaryButton">
            ادفعي دلوقتي
          </Link>
        </>
      )}
      {reason && <p className={styles.note}>{reason}</p>}
      {order.admin_comment && (
        <p className={styles.note}>
          <strong>ملاحظة المشرف:</strong> {order.admin_comment}
        </p>
      )}

      {currentStep >= 0 && (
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
                <span className={styles.stepIcon}>
                  <Icon path={done ? 'm5 12.5 4.5 4.5L19 7.5' : step.icon} size={22} />
                </span>
                {step.label}
              </li>
            );
          })}
        </ol>
      )}

      {facts.length > 0 && (
        <dl className={styles.facts}>
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {order.delivery_note && <p className={styles.note}>{order.delivery_note}</p>}
      {order.delivery_tracking_url && (
        <a
          href={order.delivery_tracking_url}
          target="_blank"
          rel="noopener noreferrer"
          className="pillButton"
        >
          تتبع الشحنة على موقع شركة التوصيل
        </a>
      )}

      {isConfirmed &&
        (updates.length === 0 ? (
          <p className="muted">أول تحديث من المشرف هيظهر هنا.</p>
        ) : (
          <ol className={styles.updates} aria-label="تحديثات الطلب">
            {updates.map((update) => (
              <li key={update.id}>
                <p>{update.message}</p>
                <time dateTime={update.created_at.toISOString()}>
                  {formatDateTime(update.created_at)}
                </time>
              </li>
            ))}
          </ol>
        ))}
    </section>
  );
}

function deliveryFacts(order: OrderDetail): [string, ReactNode][] {
  const facts: [string, ReactNode][] = [
    [
      'التوصيل المتوقع',
      order.estimated_delivery && formatDate(new Date(`${order.estimated_delivery}T12:00:00Z`)),
    ],
    ['الشحنة الدولية', order.shipment_status && SHIPMENT_STATUS[order.shipment_status]],
    ['شركة التوصيل', order.delivery_carrier],
    [
      'رقم البوليصة',
      order.delivery_tracking_number && <bdi dir="ltr">{order.delivery_tracking_number}</bdi>,
    ],
  ];
  return facts.filter(([, value]) => value);
}

function Icon({ path, size }: { path: string; size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={styles.icon}>
      <path d={path} />
    </svg>
  );
}
