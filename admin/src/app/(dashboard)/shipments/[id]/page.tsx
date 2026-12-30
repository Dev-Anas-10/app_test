import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { Badge, Card, Details, Field, Ltr, PageHeader } from '@/components/ui';
import { TrackingFields } from '@/features/orders/TrackingFields';
import { updateShipmentTracking } from '@/features/orders/actions';
import { ShipmentFields } from '@/features/shipments/ShipmentFields';
import { assignOrders, deleteShipment, updateShipment } from '@/features/shipments/actions';
import {
  type ShipmentOrder,
  getShipment,
  listOrdersReadyToShip,
  listShipmentOrders,
} from '@/features/shipments/queries';
import { requireAdmin } from '@/lib/auth';
import { formatDate } from '@/lib/dates';
import { isUuid, safeUrl } from '@/lib/form';
import { formatEgp, formatNumber } from '@/lib/format';
import { ORDER_STATUS, SHIPMENT_STATUS } from '@/lib/labels';

export const metadata: Metadata = { title: 'تفاصيل الشحنة' };

export default async function ShipmentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const shipment = isUuid(id) ? await getShipment(id) : null;
  if (!shipment) notFound();

  const [orders, ready] = await Promise.all([listShipmentOrders(id), listOrdersReadyToShip()]);

  return (
    <>
      <PageHeader
        title={shipment.name}
        description={
          <>
            <Ltr>{shipment.shipment_number}</Ltr> <Badge {...SHIPMENT_STATUS[shipment.status]} />{' '}
            اتعملت {formatDate(shipment.created_at)}
          </>
        }
      >
        <a className="button" href={`/shipments/${id}/export`}>
          تصدير الكشف CSV
        </a>
        <Link className="button" href="/shipments">
          كل الشحنات
        </Link>
      </PageHeader>

      <div className="columns">
        <div className="stack">
          <Card title={`طلبات الشحنة (${orders.length})`}>
            {orders.length === 0 ? (
              <p className="empty">الشحنة فاضية. ضيف طلبات مدفوعة من القائمة بالأسفل.</p>
            ) : (
              <OrdersForm orders={orders} target="none" submitLabel="إزالة المختار من الشحنة" />
            )}
          </Card>

          <Card title="إضافة طلبات" hint="الطلبات المدفوعة اللي لسه مش في شحنة.">
            {ready.length === 0 ? (
              <p className="empty">كل الطلبات المدفوعة موجودة في شحنات.</p>
            ) : (
              <OrdersForm orders={ready} target={id} submitLabel="إضافة المختار للشحنة" />
            )}
          </Card>
        </div>

        <div className="stack">
          <Card title="السعة">
            <Details
              rows={[
                ['عدد الطلبات', formatNumber(shipment.orders)],
                ['عدد القطع', formatNumber(shipment.pieces)],
                ['القيمة', formatEgp(shipment.value_egp)],
              ]}
            />
          </Card>

          {orders.length > 0 && (
            <Card
              title="تتبع كل طلبات الشحنة"
              hint="بيتطبق على كل الطلبات مرة واحدة وبيظهر للعملاء. الطلبات اللي اتسلمت مش بتتغير."
            >
              <ActionForm
                action={updateShipmentTracking.bind(null, id)}
                className="stack"
                resetOnSuccess
              >
                <TrackingFields />
                <button
                  type="submit"
                  className="button primary"
                  data-confirm={`تطبيق التحديث على كل طلبات «${shipment.name}»؟`}
                >
                  تحديث كل الطلبات
                </button>
              </ActionForm>
            </Card>
          )}

          <Card title="بيانات الشحنة" hint="للإدارة فقط، ومش بتظهر للعميل.">
            <ActionForm action={updateShipment.bind(null, id)} className="stack">
              <Field label="الحالة">
                <select name="status" defaultValue={shipment.status}>
                  {Object.entries(SHIPMENT_STATUS).map(([key, { label }]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <ShipmentFields shipment={shipment} />
              <button type="submit" className="button primary">
                حفظ البيانات
              </button>
            </ActionForm>
          </Card>

          <Card title="حذف الشحنة" hint="الطلبات مش هتتحذف، هترجع بدون شحنة.">
            <ActionForm action={deleteShipment.bind(null, id)}>
              <button
                type="submit"
                className="button danger"
                data-confirm={`حذف «${shipment.name}» نهائياً؟`}
              >
                حذف الشحنة
              </button>
            </ActionForm>
          </Card>
        </div>
      </div>
    </>
  );
}

interface OrdersFormProps {
  orders: ShipmentOrder[];
  /** The shipment to move the chosen orders to, or 'none'. */
  target: string;
  submitLabel: string;
}

function OrdersForm({ orders, target, submitLabel }: OrdersFormProps) {
  return (
    <ActionForm action={assignOrders}>
      <input type="hidden" name="targetShipment" value={target} />
      <div className="tableWrap">
        <table>
          <thead>
            <tr>
              <th>اختيار</th>
              <th>الطلب</th>
              <th>العميل</th>
              <th>المنتجات</th>
              <th>الإجمالي</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <input
                    type="checkbox"
                    name="ids"
                    value={order.id}
                    aria-label={`اختيار الطلب ${order.order_number}`}
                  />
                </td>
                <td>
                  <Link href={`/orders/${order.id}`} className="strong">
                    <Ltr>{order.order_number}</Ltr>
                  </Link>
                  <div>
                    <Badge {...ORDER_STATUS[order.status]} />
                  </div>
                </td>
                <td>
                  {order.customer_name}
                  <div className="muted small">
                    <Ltr>{order.customer_phone}</Ltr>
                  </div>
                  <div className="muted small">
                    {[order.shipping_governorate, order.shipping_address].filter(Boolean).join('، ')}
                  </div>
                  {order.customer_notes && <div className="small">ملاحظة: {order.customer_notes}</div>}
                </td>
                <td>
                  <details>
                    <summary>{order.pieces} قطعة</summary>
                    <ul className="small">
                      {order.items.map((item, index) => {
                        const url = safeUrl(item.url);
                        const text = `${item.name}${item.size ? `، مقاس ${item.size}` : ''} ×${item.quantity}`;
                        return (
                          <li key={index}>
                            {url ? (
                              <a href={url} target="_blank" rel="noopener noreferrer">
                                {text}
                              </a>
                            ) : (
                              text
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                </td>
                <td className="number strong">{formatEgp(order.total_egp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="actions" style={{ marginTop: 14 }}>
        <button type="submit" className="button">
          {submitLabel}
        </button>
      </div>
    </ActionForm>
  );
}
