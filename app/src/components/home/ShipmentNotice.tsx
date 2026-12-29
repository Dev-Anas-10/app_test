import { query } from '@/lib/db';
import styles from './ShipmentNotice.module.css';

interface Notice {
  text: string;
  percent: number | null;
  days_left: number | null;
}

function daysText(days: number): string {
  if (days === 0) return 'بتقفل النهارده';
  if (days === 1) return 'باقي يوم واحد';
  if (days === 2) return 'باقي يومين';
  return `باقي ${days} ${days <= 10 ? 'أيام' : 'يوم'}`;
}

/** The bar about the shipment that closes next, written in the admin dashboard. */
export async function ShipmentNotice() {
  // It hides by itself the day after the closing date.
  const [notice] = await query<Notice>(
    `SELECT shipment_notice_text AS text, shipment_notice_percent AS percent,
            shipment_notice_closes_on - (now() AT TIME ZONE 'Africa/Cairo')::date AS days_left
     FROM store_settings
     WHERE shipment_notice_enabled
       AND shipment_notice_text IS NOT NULL
       AND (shipment_notice_closes_on IS NULL
            OR shipment_notice_closes_on >= (now() AT TIME ZONE 'Africa/Cairo')::date)`,
  );
  if (!notice) return null;
  const { text, percent, days_left: daysLeft } = notice;

  return (
    <section className="container" aria-label="الشحنة الجاية">
      <div className={styles.bar}>
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" className={styles.icon}>
          <path d="M2 6h12v10H2zM14 9h4l4 4v3h-8zM6.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
        </svg>
        <div className={styles.content}>
          <div className={styles.row}>
            <strong>{text}</strong>
            {daysLeft !== null && <span className={styles.days}>{daysText(daysLeft)}</span>}
          </div>
          {percent !== null && (
            <div className={styles.row}>
              <progress
                className={styles.progress}
                value={percent}
                max={100}
                aria-label="اكتمال الشحنة"
              />
              <span className={styles.percent}>
                {percent < 100 ? `باقي ${100 - percent}%` : 'اكتملت'}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
