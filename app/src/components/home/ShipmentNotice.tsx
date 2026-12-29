import type { CSSProperties } from 'react';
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
        <div className={styles.row}>
          <strong className={styles.text}>{text}</strong>
          {daysLeft !== null && <span className={styles.days}>{daysText(daysLeft)}</span>}
        </div>
        {percent !== null && (
          <>
            <div
              className={styles.road}
              style={{ '--percent': `${percent}%` } as CSSProperties}
              role="progressbar"
              aria-label="اكتمال الشحنة"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className={styles.track}>
                <div className={styles.fill} />
              </div>
              <span className={styles.truck}>
                <Truck />
              </span>
            </div>
            <div className={`${styles.row} ${styles.numbers}`}>
              <strong>{percent < 100 ? `اتملت ${percent}%` : 'الشحنة اكتملت'}</strong>
              {percent < 100 && <span>باقي {100 - percent}% وتتحرك</span>}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** Faces left, the way the bar fills in Arabic. */
function Truck() {
  return (
    <svg viewBox="0 0 46 34" width="46" height="34" aria-hidden="true">
      <rect x="16" y="3" width="28" height="22" rx="4" fill="#ffffff" />
      <path d="M16 10H9a4 4 0 0 0-3.4 1.9L2.6 17A4 4 0 0 0 2 19v6h14Z" fill="#ffd166" />
      <path d="M13 13H9.6L7 17.5h6Z" fill="#1b0f5c" />
      <path d="m30 19-4.6-4.5a2.9 2.9 0 0 1 4.6-3.4 2.9 2.9 0 0 1 4.6 3.4Z" fill="#5433eb" />
      <g fill="#1b0f5c" stroke="#ffffff" strokeWidth="2">
        <circle cx="11" cy="26" r="4.5" />
        <circle cx="35" cy="26" r="4.5" />
      </g>
    </svg>
  );
}
