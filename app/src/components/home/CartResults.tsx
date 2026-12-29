'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ActionForm } from '@/components/ActionForm';
import { Field } from '@/components/Field';
import { cartResults } from '@/content/home';
import { sendOrder } from '@/features/cart/actions';
import type { Cart, CartItem } from '@/features/cart/cart';
import { MAX_QUANTITY, calculateTotals } from '@/features/cart/totals';
import { formatEgp } from '@/lib/format';
import styles from './CartResults.module.css';

interface CartResultsProps {
  cart: Cart;
  /** The signed copy the server checks when the order is sent. */
  sealedCart: string;
}

/** The extracted products, their quantities, and the button that sends them. */
export function CartResults({ cart, sealedCart }: CartResultsProps) {
  const [items, setItems] = useState(cart.items);
  const totals = calculateTotals({ items, pricing: cart.pricing });
  const { service_fee_percent: feePercent, shipping_fee_egp: shippingFee } = cart.pricing;

  function setQuantity(index: number, quantity: number) {
    setItems(items.map((item, i) => (i === index ? { ...item, quantity } : item)));
  }

  return (
    <>
      <section className={styles.section}>
        <div>
          <h1>
            {cartResults.title} ({items.length})
          </h1>
          <p className="muted">{cartResults.hint}</p>
        </div>
        <ul className={styles.grid}>
          {items.map((item, index) => (
            <ProductCard
              key={index}
              item={item}
              onQuantity={(quantity) => setQuantity(index, quantity)}
            />
          ))}
        </ul>
      </section>

      <div className={styles.checkout}>
        <section className={styles.panel}>
          <h2>ملخص الحساب</h2>
          <dl className={styles.totals}>
            <div>
              <dt>{cartResults.subtotal}</dt>
              <dd>{formatEgp(totals.subtotal)}</dd>
            </div>
            {feePercent > 0 && (
              <div>
                <dt>
                  {cartResults.serviceFee} ({feePercent}%)
                </dt>
                <dd>{formatEgp(totals.serviceFee)}</dd>
              </div>
            )}
            <div>
              <dt>{cartResults.shipping}</dt>
              <dd>{shippingFee > 0 ? formatEgp(shippingFee) : cartResults.freeShipping}</dd>
            </div>
            <div className={styles.total}>
              <dt>{cartResults.total}</dt>
              <dd>{formatEgp(totals.total)}</dd>
            </div>
          </dl>
          <p className="muted">{cartResults.note}</p>
        </section>

        <section className={styles.panel}>
          {items.some((item) => item.available) ? (
            <>
              <div>
                <h2>ابعتي طلبك للمشرف</h2>
                <p className="muted">
                  المشرف هيراجع التوافر والمقاسات والسعر النهائي. بعد الموافقة هتدفعي وتكتبي عنوانك.
                </p>
              </div>
              <ActionForm action={sendOrder} submitLabel="إرسال للمشرف للمراجعة">
                <input type="hidden" name="cart" value={sealedCart} />
                {items.map((item, index) => (
                  <input
                    key={index}
                    type="hidden"
                    name={`quantity:${index}`}
                    value={item.quantity}
                  />
                ))}
                <Field label="ملاحظات (اختياري)">
                  <textarea
                    name="notes"
                    maxLength={1000}
                    placeholder="أي حاجة تحبي المشرف يعرفها عن طلبك"
                  />
                </Field>
              </ActionForm>
            </>
          ) : (
            <>
              <h2>كل منتجات السلة نفدت</h2>
              <Link href="/" className="primaryButton">
                تجربة رابط تاني
              </Link>
            </>
          )}
        </section>
      </div>
    </>
  );
}

interface ProductCardProps {
  item: CartItem;
  onQuantity: (quantity: number) => void;
}

function ProductCard({ item, onQuantity }: ProductCardProps) {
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
        <p className={styles.price}>
          {item.priceEgp === null ? cartResults.noPrice : formatEgp(item.priceEgp)}{' '}
          {item.originalPriceEgp !== null && <s>{formatEgp(item.originalPriceEgp)}</s>}
        </p>
        {item.url && (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
            {cartResults.openProduct}
          </a>
        )}
        {item.available && (
          <div className={styles.quantity} role="group" aria-label={`كمية ${item.name}`}>
            <button
              type="button"
              aria-label="زيادة الكمية"
              disabled={item.quantity >= MAX_QUANTITY}
              onClick={() => onQuantity(item.quantity + 1)}
            >
              +
            </button>
            <output>{item.quantity}</output>
            <button
              type="button"
              aria-label="تقليل الكمية"
              disabled={item.quantity <= 1}
              onClick={() => onQuantity(item.quantity - 1)}
            >
              −
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
