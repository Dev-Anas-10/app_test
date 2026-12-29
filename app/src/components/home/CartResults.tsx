import { cartResults } from '@/content/home';
import type { Cart, CartItem } from '@/features/cart/cart';
import { formatEgp } from '@/lib/format';
import styles from './CartResults.module.css';

export function ProductGrid({ items }: { items: CartItem[] }) {
  return (
    <section className={styles.section}>
      <h1>
        {cartResults.title} ({items.length})
      </h1>
      <ul className={styles.grid}>
        {items.map((item, index) => (
          <ProductCard key={index} item={item} />
        ))}
      </ul>
    </section>
  );
}

export function CartSummary({ cart }: { cart: Cart }) {
  const { service_fee_percent: feePercent, shipping_fee_egp: shippingFee } = cart.pricing;

  return (
    <section className={styles.summary}>
      <h2>ملخص الحساب</h2>
      <dl>
        <div>
          <dt>{cartResults.subtotal}</dt>
          <dd>{formatEgp(cart.subtotal)}</dd>
        </div>
        {feePercent > 0 && (
          <div>
            <dt>
              {cartResults.serviceFee} ({feePercent}%)
            </dt>
            <dd>{formatEgp(cart.serviceFee)}</dd>
          </div>
        )}
        <div>
          <dt>{cartResults.shipping}</dt>
          <dd>{shippingFee > 0 ? formatEgp(shippingFee) : cartResults.freeShipping}</dd>
        </div>
        <div className={styles.total}>
          <dt>{cartResults.total}</dt>
          <dd>{formatEgp(cart.total)}</dd>
        </div>
      </dl>
      <p>{cartResults.note}</p>
    </section>
  );
}

function ProductCard({ item }: { item: CartItem }) {
  return (
    <li className={styles.card} data-available={item.available}>
      <div className={styles.image}>
        {item.image && <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" />}
        {!item.available && <span className={styles.chip}>{cartResults.soldOut}</span>}
        {item.available && item.discountPercent && (
          <span className={styles.chip}>خصم {item.discountPercent}%</span>
        )}
      </div>
      <div className={styles.info}>
        <h2 className={styles.name}>{item.name}</h2>
        {item.color && <p className={styles.details}>اللون: {item.color}</p>}
        {item.size && <p className={styles.details}>المقاس: {item.size}</p>}
        {item.quantity > 1 && <p className={styles.details}>الكمية: {item.quantity}</p>}
        <p className={styles.price}>
          {item.priceEgp === null ? cartResults.noPrice : formatEgp(item.priceEgp)}{' '}
          {item.originalPriceEgp !== null && <s>{formatEgp(item.originalPriceEgp)}</s>}
        </p>
        {item.url && (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
            {cartResults.openProduct}
          </a>
        )}
      </div>
    </li>
  );
}
