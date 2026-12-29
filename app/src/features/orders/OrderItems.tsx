import { formatEgp } from '@/lib/format';
import styles from './OrderItems.module.css';
import type { OrderDetail, OrderItem } from './queries';

interface OrderItemsProps {
  title: string;
  order: OrderDetail;
  items: OrderItem[];
}

/** The products that count, then the ones that were left out, then the totals. */
export function OrderItems({ title, order, items }: OrderItemsProps) {
  const included = items.filter((item) => item.status === 'available');
  const excluded = items.filter((item) => item.status !== 'available');

  return (
    <section className={styles.card}>
      <h2>
        {title} ({included.length})
      </h2>
      {included.length > 0 && (
        <ul className={styles.items}>
          {included.map((item) => (
            <Item key={item.id} item={item} />
          ))}
        </ul>
      )}
      {excluded.length > 0 && (
        <div className={styles.excluded}>
          <h3>منتجات مش متاحة، ومش محسوبة عليكي ({excluded.length})</h3>
          <ul className={styles.items}>
            {excluded.map((item) => (
              <Item key={item.id} item={item} />
            ))}
          </ul>
        </div>
      )}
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
        {order.payment_fee_egp > 0 && (
          <div>
            <dt>رسوم فودافون كاش</dt>
            <dd>{formatEgp(order.payment_fee_egp)}</dd>
          </div>
        )}
        <div className={styles.total}>
          <dt>الإجمالي</dt>
          <dd>{formatEgp(order.total_egp)}</dd>
        </div>
      </dl>
      {order.status === 'pending_review' && (
        <p className="muted">السعر تقديري لحد ما المشرف يوافق على الطلب.</p>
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
    <li className={styles.item}>
      {item.image_url ? (
        <img src={item.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
      ) : (
        <span />
      )}
      <div>
        <h3>{item.name}</h3>
        <p className="muted">{details.join('، ')}</p>
        {item.status !== 'available' ? (
          <p className={styles.reason}>
            {item.status === 'out_of_stock' ? 'نفد من شي إن' : 'المشرف استبعده'}
          </p>
        ) : item.line_total_egp === null ? (
          <p>
            <strong>السعر يتحدد عند المراجعة</strong>
          </p>
        ) : (
          <p className={styles.price}>
            <strong>{formatEgp(item.line_total_egp)}</strong>
            {item.previous_unit_price_egp !== null && (
              <>
                <s>{formatEgp(item.previous_unit_price_egp * item.quantity)}</s>
                <span className={styles.changed}>السعر اتغيّر</span>
              </>
            )}
          </p>
        )}
        {item.admin_comment && <p>ملاحظة المشرف: {item.admin_comment}</p>}
      </div>
    </li>
  );
}
