import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { Badge, Card, Details, Field, Ltr, PageHeader } from '@/components/ui';
import { ReviewItems } from '@/features/orders/ReviewItems';
import { TrackingFields } from '@/features/orders/TrackingFields';
import {
  collectRest,
  deleteTrackingUpdate,
  reviewOrder,
  reviewPayment,
  updateTracking,
} from '@/features/orders/actions';
import { cartAppLink } from '@/features/orders/app-link';
import { type SearchParams, ordersHref, parseOrderFilters } from '@/features/orders/filters';
import { MAX_REJECTED_PAYMENTS } from '@/features/orders/payment-limit';
import {
  type OrderDetail,
  type OrderEvent,
  type Payment,
  type TrackingUpdate,
  getNextOrderId,
  getOrder,
} from '@/features/orders/queries';
import { assignOrders } from '@/features/shipments/actions';
import { type ShipmentOption, listShipmentOptions } from '@/features/shipments/queries';
import { requireAdmin } from '@/lib/auth';
import { formatDateTime } from '@/lib/dates';
import { isUuid, safeUrl } from '@/lib/form';
import { formatEgp } from '@/lib/format';
import {
  ACTOR,
  ORDER_EVENT,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_PLAN,
  PAYMENT_STATUS,
  isPaid,
} from '@/lib/labels';

export const metadata: Metadata = { title: 'مراجعة الطلب' };

interface OrderPageProps {
  params: Promise<{ id: string }>;
  /** The filters of the list the order was opened from. */
  searchParams: Promise<SearchParams>;
}

export default async function OrderPage({ params, searchParams }: OrderPageProps) {
  await requireAdmin();
  const { id } = await params;
  const filters = { ...parseOrderFilters(await searchParams), page: 1 };
  const [detail, nextId, shipments] = await Promise.all([
    isUuid(id) ? getOrder(id) : null,
    isUuid(id) ? getNextOrderId(id, filters) : null,
    listShipmentOptions(),
  ]);
  if (!detail) notFound();
  const { order, items, payments, tracking, events } = detail;

  const isOpen = ['pending_review', 'rejected', 'cancelled'].includes(order.status);
  const canReject = ['pending_review', 'awaiting_payment', 'payment_expired'].includes(order.status);
  const readOnly = order.status === 'delivered';
  const sourceUrl = safeUrl(order.source_url);
  const appUrl = cartAppLink(order.source_input, order.source_url);

  return (
    <>
      <PageHeader
        title={`طلب ${order.order_number}`}
        description={
          <>
            {formatDateTime(order.created_at)} <Badge {...ORDER_STATUS[order.status]} />{' '}
            {order.payment_plan && <Badge {...PAYMENT_PLAN[order.payment_plan]} />}
          </>
        }
      >
        {sourceUrl && (
          <a className="button" href={sourceUrl} target="_blank" rel="noopener noreferrer">
            فتح السلة في شي إن
          </a>
        )}
        {appUrl && (
          <a
            className="button"
            href={appUrl}
            // An app address in a new tab would leave an empty tab behind.
            target={appUrl.startsWith('http') ? '_blank' : undefined}
            rel="noopener noreferrer"
          >
            فتح السلة في شي إن موبايل
          </a>
        )}
        <Link className="button" href="/orders">
          كل الطلبات
        </Link>
        {nextId && (
          <Link className="button" href={ordersHref(filters, {}, `/orders/${nextId}`)}>
            التالي
          </Link>
        )}
      </PageHeader>

      <StatusNotice order={order} />

      <div className="columns">
        <div className="stack">
          <Card
            title={`مراجعة المنتجات (${items.length})`}
            hint={`سعر الريال لهذا الطلب ${order.sar_to_egp_rate} ج.م، وهامش الربح ${order.profit_margin_percent}%.`}
          >
            <ActionForm action={reviewOrder.bind(null, order.id)}>
              <input type="hidden" name="version" value={order.version} />
              {/* The key loads fresh values whenever the saved order changes. */}
              <ReviewItems
                key={order.version}
                items={items}
                serviceFeePercent={order.service_fee_percent}
                shippingFee={order.shipping_fee_egp}
                paymentFee={order.payment_fee_egp}
                savedTotal={order.total_egp}
                isApproved={!isOpen}
                readOnly={readOnly}
              />
              {!readOnly && (
                <div className="stack" style={{ marginTop: 16 }}>
                  <Field label="ملاحظة عامة تظهر للعميل">
                    <textarea name="adminComment" defaultValue={order.admin_comment ?? ''} />
                  </Field>
                  {canReject && (
                    <Field label="سبب الرفض (لو هترفض الطلب)">
                      <input name="rejectionReason" defaultValue={order.rejection_reason ?? ''} />
                    </Field>
                  )}
                  <div className="actions">
                    <button type="submit" name="intent" value="save" className="button">
                      حفظ التعديلات
                    </button>
                    {isOpen && (
                      <button
                        type="submit"
                        name="intent"
                        value="approve"
                        className="button primary"
                        data-confirm="اعتماد الطلب وفتح الدفع للعميل؟"
                      >
                        اعتماد وفتح الدفع
                      </button>
                    )}
                    {canReject && (
                      <button
                        type="submit"
                        name="intent"
                        value="reject"
                        className="button danger"
                        data-confirm="رفض الطلب بالكامل؟"
                      >
                        رفض الطلب
                      </button>
                    )}
                  </div>
                </div>
              )}
            </ActionForm>
          </Card>
        </div>

        <div className="stack">
          {payments.length > 0 && <PaymentsCard order={order} payments={payments} />}

          <Card title="العميل والتوصيل">
            <Details
              rows={[
                ['الاسم', order.customer_name],
                [
                  'الهاتف',
                  order.customer_phone ? (
                    <a key="phone" href={`tel:${order.customer_phone}`}>
                      <Ltr>{order.customer_phone}</Ltr>
                    </a>
                  ) : (
                    'هيتكتب وقت الدفع'
                  ),
                ],
                ['البريد', <Ltr key="email">{order.email}</Ltr>],
                ['المحافظة', order.shipping_governorate],
                ['العنوان', order.shipping_address ?? 'هيتكتب وقت الدفع'],
                ['ملاحظات', order.customer_notes],
              ]}
            />
          </Card>

          {isPaid(order.status) && (
            <>
              <TrackingCard order={order} updates={tracking} />
              <ShipmentCard order={order} shipments={shipments} />
            </>
          )}

          <HistoryCard events={events} />
        </div>
      </div>
    </>
  );
}

function StatusNotice({ order }: { order: OrderDetail }) {
  const expired = order.status === 'payment_expired';
  if ((expired || order.status === 'awaiting_payment') && order.payment_due_at) {
    return (
      <p className="notice" data-tone={expired ? 'danger' : undefined}>
        {expired
          ? `مهلة الدفع انتهت ${formatDateTime(order.payment_due_at)}. لفتح مهلة جديدة، ارفض الطلب ثم اعتمده تاني بعد مراجعة الأسعار. الطلب بيتحذف لوحده بعد 24 ساعة من انتهاء المهلة، إلا لو متسجل عليه تحويل.`
          : `العميل يقدر يدفع ${formatEgp(order.total_egp)} حتى ${formatDateTime(order.payment_due_at)}.`}
      </p>
    );
  }
  if (order.status === 'cancelled' && order.cancelled_at && order.cancelled_by) {
    return (
      <p className="notice" data-tone="danger">
        ألغاه {ACTOR[order.cancelled_by]} في {formatDateTime(order.cancelled_at)}.{' '}
        {order.cancellation_reason}
      </p>
    );
  }
  if (order.status === 'rejected' && order.reviewed_at) {
    return (
      <p className="notice" data-tone="danger">
        رفضه {order.reviewer_name ?? 'الإدارة'} في {formatDateTime(order.reviewed_at)}.{' '}
        {order.rejection_reason}
      </p>
    );
  }
  return null;
}

function PaymentsCard({ order, payments }: { order: OrderDetail; payments: Payment[] }) {
  const paid = payments
    .filter((payment) => payment.status === 'verified')
    .reduce((sum, payment) => sum + payment.amount_egp, 0);
  const left = Math.max(0, order.total_egp - paid);
  const rejected = payments.filter((payment) => payment.status === 'rejected').length;
  const rejectingCloses =
    order.status === 'payment_under_review' && rejected + 1 >= MAX_REJECTED_PAYMENTS;

  return (
    <Card
      title="الدفع"
      hint={
        left === 0
          ? 'مدفوع بالكامل'
          : `المدفوع ${formatEgp(paid)}، والباقي ${formatEgp(left)}${order.payment_plan === 'deposit' ? ' عند الاستلام' : ''}`
      }
    >
      <div className="stack">
        {payments.map((payment) => {
          const receiptUrl = safeUrl(payment.receipt_url);
          return (
            <div key={payment.id} className="stack" style={{ gap: 12 }}>
              <Details
                rows={[
                  ['الحالة', <Badge key="status" {...PAYMENT_STATUS[payment.status]} />],
                  [
                    'المبلغ',
                    `${formatEgp(payment.amount_egp)} (${Math.round((payment.amount_egp / order.total_egp) * 100)}% من الإجمالي)`,
                  ],
                  ['الطريقة', PAYMENT_METHOD[payment.method]],
                  [
                    'محوّل من',
                    payment.sender_identifier && (
                      <Ltr key="sender">{payment.sender_identifier}</Ltr>
                    ),
                  ],
                  [
                    'رقم العملية',
                    payment.transaction_reference && (
                      <Ltr key="reference">{payment.transaction_reference}</Ltr>
                    ),
                  ],
                  ['وقت الإرسال', formatDateTime(payment.submitted_at)],
                  [
                    'الإيصال',
                    receiptUrl && (
                      <a key="receipt" href={receiptUrl} target="_blank" rel="noopener noreferrer">
                        فتح الإيصال
                      </a>
                    ),
                  ],
                  ['ملاحظة', payment.admin_note],
                ]}
              />
              {payment.status === 'submitted' && payment.amount_egp > left && (
                <p className="notice" data-tone="danger">
                  الدفعة دي أكبر من الباقي على الطلب ({formatEgp(left)}).
                </p>
              )}
              {payment.status === 'submitted' && (
                <ActionForm action={reviewPayment.bind(null, order.id, payment.id)}>
                  <Field label="ملاحظة (اختياري)">
                    <input name="note" />
                  </Field>
                  <div className="actions" style={{ marginTop: 12 }}>
                    <button
                      type="submit"
                      name="intent"
                      value="verify"
                      className="button primary"
                      data-confirm={`تأكيد استلام ${formatEgp(payment.amount_egp)}؟`}
                    >
                      تأكيد استلام المبلغ
                    </button>
                    <button
                      type="submit"
                      name="intent"
                      value="reject"
                      className="button danger"
                      data-confirm={
                        rejectingCloses
                          ? 'رفض الدفعة؟ فيه دفعة اترفضت قبل كده، فالطلب هيتقفل. تقدر تعتمده تاني لو احتجت.'
                          : 'رفض الدفعة؟ العميل هيقدر يبعت بيانات تحويل مرة واحدة كمان.'
                      }
                    >
                      رفض الدفع
                    </button>
                  </div>
                </ActionForm>
              )}
            </div>
          );
        })}
        {isPaid(order.status) && left > 0 && (
          <ActionForm action={collectRest.bind(null, order.id)}>
            <button
              type="submit"
              className="button"
              data-confirm={`تأكيد إنك استلمت ${formatEgp(left)} كاش من العميل؟`}
            >
              تأكيد تحصيل الباقي ({formatEgp(left)})
            </button>
          </ActionForm>
        )}
      </div>
    </Card>
  );
}

/** The stage, the message and the delivery details are saved together. */
function TrackingCard({ order, updates }: { order: OrderDetail; updates: TrackingUpdate[] }) {
  return (
    <Card title="تتبع الطلب والتوصيل" hint="كل اللي هنا بيظهر للعميل في صفحة طلبه.">
      <div className="stack">
        <ActionForm action={updateTracking.bind(null, order.id)}>
          <input type="hidden" name="version" value={order.version} />
          {/* The key loads fresh values after each save, and empties the message. */}
          <div key={order.version} className="stack">
            <TrackingFields status={order.status} />
            <Field label="تاريخ التوصيل المتوقع">
              <input
                name="estimatedDate"
                type="date"
                defaultValue={order.estimated_delivery_date ?? ''}
              />
            </Field>
            <Field label="شركة التوصيل">
              <input
                name="carrier"
                defaultValue={order.delivery_carrier ?? ''}
                placeholder="بوسطة، أرامكس، مندوب خاص"
              />
            </Field>
            <Field label="رقم البوليصة">
              <input
                name="trackingNumber"
                dir="ltr"
                defaultValue={order.delivery_tracking_number ?? ''}
              />
            </Field>
            <Field label="رابط التتبع">
              <input
                name="trackingUrl"
                type="url"
                dir="ltr"
                defaultValue={order.delivery_tracking_url ?? ''}
              />
            </Field>
            {/* Messages replaced this note. Older orders can still change or clear theirs. */}
            {order.delivery_note && (
              <Field label="ملاحظة قديمة ظاهرة للعميل">
                <input name="note" defaultValue={order.delivery_note} />
              </Field>
            )}
            <button type="submit" className="button primary">
              حفظ التحديث
            </button>
          </div>
        </ActionForm>
        {updates.length > 0 && (
          <ol className="timeline">
            {updates.map((update) => (
              <li key={update.id}>
                <p className="strong">{update.message}</p>
                <p className="muted small">{formatDateTime(update.created_at)}</p>
                <ActionForm action={deleteTrackingUpdate.bind(null, order.id, update.id)}>
                  <button
                    type="submit"
                    className="linkButton"
                    data-confirm="حذف التحديث ده من عند العميل؟"
                  >
                    حذف
                  </button>
                </ActionForm>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
}

function ShipmentCard({ order, shipments }: { order: OrderDetail; shipments: ShipmentOption[] }) {
  return (
    <Card title="الشحنة الدولية">
      <ActionForm action={assignOrders} className="stack">
        <input type="hidden" name="ids" value={order.id} />
        <Field label="الشحنة">
          <select name="targetShipment" defaultValue={order.shipment_id ?? 'none'}>
            <option value="none">بدون شحنة</option>
            {shipments.map((shipment) => (
              <option key={shipment.id} value={shipment.id}>
                {shipment.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="actions">
          <button type="submit" className="button">
            حفظ الشحنة
          </button>
          {order.shipment_id && <Link href={`/shipments/${order.shipment_id}`}>فتح الشحنة</Link>}
        </div>
      </ActionForm>
    </Card>
  );
}

function HistoryCard({ events }: { events: OrderEvent[] }) {
  return (
    <Card title="سجل الطلب">
      {events.length === 0 ? (
        <p className="muted">مفيش أحداث مسجلة.</p>
      ) : (
        <ol className="timeline">
          {events.map((event) => (
            <li key={event.id}>
              <p className="strong">
                {ORDER_EVENT[event.event_type]}
                {event.to_status && `: ${ORDER_STATUS[event.to_status].label}`}
                {event.details.shipment && `: ${event.details.shipment}`}
              </p>
              {event.details.old_total !== undefined && event.details.new_total !== undefined && (
                <p>
                  من {formatEgp(event.details.old_total)} إلى {formatEgp(event.details.new_total)}
                </p>
              )}
              {event.note && <p>{event.note}</p>}
              <p className="muted small">
                {event.actor_name ?? ACTOR[event.actor_type]}، {formatDateTime(event.created_at)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
