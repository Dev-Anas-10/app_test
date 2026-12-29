'use client';

import { useState } from 'react';
import { safeUrl } from '@/lib/form';
import { formatEgp } from '@/lib/format';
import { ITEM_STATUS, type ItemStatus } from '@/lib/labels';
import type { OrderItem } from './queries';
import { calculateTotals } from './totals';
import styles from './ReviewItems.module.css';

const COMMENT_SUGGESTIONS = [
  'تم التأكد من المقاس واللون',
  'المقاس غير متوفر على شي إن',
  'اللون المطلوب نفد',
  'المنتج غير متاح للشحن لمصر',
  'السعر ارتفع في شي إن',
];

interface Draft {
  status: ItemStatus;
  quantity: string;
  price: string;
  comment: string;
}

function toDraft(item: OrderItem): Draft {
  return {
    status: item.status,
    quantity: String(item.quantity),
    price: item.unit_price_egp === null ? '' : String(item.unit_price_egp),
    comment: item.admin_comment ?? '',
  };
}

interface ReviewItemsProps {
  items: OrderItem[];
  serviceFeePercent: number;
  shippingFee: number;
  /** The Vodafone Cash fee, fixed when the customer paid. */
  paymentFee: number;
  savedTotal: number;
  /** Approved orders ask for confirmation before their total changes. */
  isApproved: boolean;
  readOnly: boolean;
}

export function ReviewItems({
  items,
  serviceFeePercent,
  shippingFee,
  paymentFee,
  savedTotal,
  isApproved,
  readOnly,
}: ReviewItemsProps) {
  const [drafts, setDrafts] = useState(() => items.map(toDraft));

  function update(index: number, change: Partial<Draft>) {
    setDrafts((current) =>
      current.map((draft, position) => (position === index ? { ...draft, ...change } : draft)),
    );
  }

  const totals = calculateTotals(
    drafts.map((draft) => ({
      status: draft.status,
      quantity: Number(draft.quantity) || 0,
      unitPrice: draft.price ? Number(draft.price) : null,
    })),
    serviceFeePercent,
    shippingFee,
    paymentFee,
  );
  const totalChanged = totals.total !== savedTotal;

  return (
    <>
      <ul className={styles.items}>
        {items.map((item, index) => {
          const draft = drafts[index];
          const productUrl = safeUrl(item.product_url);
          const lineTotal = Number(draft.quantity) * Number(draft.price);

          return (
            <li key={item.id} className={styles.item} data-excluded={draft.status !== 'available'}>
              <img
                src={safeUrl(item.image_url)}
                alt=""
                className={styles.image}
                loading="lazy"
                referrerPolicy="no-referrer"
              />

              <div className={styles.info}>
                <h3>
                  {index + 1}. {item.name}
                </h3>
                <p className="muted small">
                  {[item.color, item.size && `مقاس ${item.size}`, item.shein_sku]
                    .filter(Boolean)
                    .join('، ')}
                </p>
                <p className="small">
                  {item.unit_price_sar === null
                    ? 'سعر شي إن غير معروف'
                    : `سعر شي إن: ${item.unit_price_sar} ر.س`}
                  {item.original_unit_price_egp !== null &&
                    `، قبل الخصم: ${formatEgp(item.original_unit_price_egp)}`}
                </p>
                {productUrl && (
                  <a href={productUrl} target="_blank" rel="noopener noreferrer" className="small">
                    فتح المنتج في شي إن
                  </a>
                )}
              </div>

              <div className={styles.fields}>
                <label className="field">
                  <span className="fieldLabel">الحالة</span>
                  <select
                    name={`status:${item.id}`}
                    value={draft.status}
                    disabled={readOnly}
                    onChange={(event) => update(index, { status: event.target.value as ItemStatus })}
                  >
                    {Object.entries(ITEM_STATUS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="fieldLabel">الكمية</span>
                  <input
                    type="number"
                    name={`quantity:${item.id}`}
                    min={1}
                    max={1000}
                    required
                    value={draft.quantity}
                    readOnly={readOnly}
                    onChange={(event) => update(index, { quantity: event.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="fieldLabel">سعر القطعة (ج.م)</span>
                  <input
                    type="number"
                    name={`price:${item.id}`}
                    min={0.01}
                    step={0.01}
                    value={draft.price}
                    readOnly={readOnly}
                    onChange={(event) => update(index, { price: event.target.value })}
                  />
                </label>
                <p className={styles.lineTotal}>
                  {draft.status === 'available' ? formatEgp(lineTotal) : 'خارج الحساب'}
                </p>
                <label className={`field ${styles.comment}`}>
                  <span className="fieldLabel">ملاحظة تظهر للعميل</span>
                  <input
                    name={`comment:${item.id}`}
                    list="item-comments"
                    value={draft.comment}
                    readOnly={readOnly}
                    onChange={(event) => update(index, { comment: event.target.value })}
                  />
                </label>
              </div>
            </li>
          );
        })}
      </ul>
      <datalist id="item-comments">
        {COMMENT_SUGGESTIONS.map((suggestion) => (
          <option key={suggestion} value={suggestion} />
        ))}
      </datalist>

      <dl className={styles.totals}>
        <div>
          <dt>المنتجات المتاحة</dt>
          <dd>{formatEgp(totals.subtotal)}</dd>
        </div>
        <div>
          <dt>رسوم الخدمة ({serviceFeePercent}%)</dt>
          <dd>{formatEgp(totals.serviceFee)}</dd>
        </div>
        <div>
          <dt>الشحن</dt>
          <dd>{formatEgp(shippingFee)}</dd>
        </div>
        {paymentFee > 0 && (
          <div>
            <dt>رسوم فودافون كاش</dt>
            <dd>{formatEgp(paymentFee)}</dd>
          </div>
        )}
        <div className={styles.grandTotal}>
          <dt>الإجمالي</dt>
          <dd>{formatEgp(totals.total)}</dd>
        </div>
      </dl>

      {totalChanged && (
        <div className="notice">
          <p>
            المبلغ هيتغير من {formatEgp(savedTotal)} إلى {formatEgp(totals.total)} بعد الحفظ.
          </p>
          {isApproved && (
            <label className="check">
              <input type="checkbox" name="confirmPriceChange" />
              أؤكد تغيير مبلغ طلب معتمد
            </label>
          )}
        </div>
      )}
    </>
  );
}
