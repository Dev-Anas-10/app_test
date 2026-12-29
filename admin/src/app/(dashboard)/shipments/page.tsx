import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/ActionForm';
import { Badge, Field, Ltr, Meter, PageHeader } from '@/components/ui';
import { type SearchParams, first } from '@/features/orders/filters';
import { NewShipmentFields } from '@/features/shipments/ShipmentFields';
import { createShipment } from '@/features/shipments/actions';
import { listOrdersReadyToShip, listShipments } from '@/features/shipments/queries';
import { requireAdmin } from '@/lib/auth';
import { formatDate } from '@/lib/dates';
import { formatEgp, formatNumber } from '@/lib/format';
import { SHIPMENT_STATUS, isKeyOf } from '@/lib/labels';

export const metadata: Metadata = { title: 'الشحنات' };

export default async function ShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const search = first(params.q).slice(0, 100);
  const statusParam = first(params.status);
  const status = isKeyOf(SHIPMENT_STATUS, statusParam) ? statusParam : null;

  const [shipments, ready] = await Promise.all([
    listShipments(search, status),
    listOrdersReadyToShip(),
  ]);

  return (
    <>
      <PageHeader
        title="الشحنات"
        description={`${formatNumber(ready.length)} طلب مدفوع لسه مش في شحنة`}
      />

      <details className="card">
        <summary>إنشاء شحنة جديدة</summary>
        <ActionForm action={createShipment}>
          <div className="formGrid">
            <NewShipmentFields />
          </div>
          <div className="actions" style={{ marginTop: 16 }}>
            <button type="submit" className="button primary">
              إنشاء الشحنة
            </button>
          </div>
        </ActionForm>
      </details>

      <form action="/shipments" className="filters">
        <Field label="بحث">
          <input
            type="search"
            name="q"
            defaultValue={search}
            placeholder="اسم الشحنة أو رقم التتبع أو الطلب"
          />
        </Field>
        <Field label="الحالة">
          <select name="status" defaultValue={status ?? ''}>
            <option value="">كل الحالات</option>
            {Object.entries(SHIPMENT_STATUS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <div className="actions">
          <button type="submit" className="button primary">
            عرض
          </button>
        </div>
      </form>

      <div className="tableWrap">
        {shipments.length === 0 ? (
          <p className="empty">مفيش شحنات مطابقة. ابدأ بإنشاء شحنة جديدة.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>الشحنة</th>
                <th>الحالة</th>
                <th>السعة</th>
                <th>القيمة</th>
                <th>شركة الشحن</th>
                <th>التواريخ</th>
              </tr>
            </thead>
            <tbody>
              {shipments.map((shipment) => (
                <tr key={shipment.id}>
                  <td>
                    <Link href={`/shipments/${shipment.id}`} className="strong">
                      {shipment.name}
                    </Link>
                    <div className="muted small">
                      <Ltr>{shipment.shipment_number}</Ltr>
                    </div>
                  </td>
                  <td>
                    <Badge {...SHIPMENT_STATUS[shipment.status]} />
                  </td>
                  <td>
                    <Meter label="القطع" value={shipment.pieces} max={shipment.max_items} />
                    <span className="muted small">
                      {shipment.orders} من {shipment.max_orders} طلب
                    </span>
                  </td>
                  <td className="number">{formatEgp(shipment.value_egp)}</td>
                  <td>
                    {shipment.carrier ?? <span className="muted">غير محدد</span>}
                    {shipment.tracking_number && (
                      <div className="muted small">
                        <Ltr>{shipment.tracking_number}</Ltr>
                      </div>
                    )}
                  </td>
                  <td className="number small">
                    <div>الإنشاء: {formatDate(shipment.created_at)}</div>
                    <div>
                      المتوقع:{' '}
                      {shipment.estimated_arrival_date ? (
                        <Ltr>{shipment.estimated_arrival_date}</Ltr>
                      ) : (
                        'غير محدد'
                      )}
                    </div>
                    {shipment.actual_arrival_date && (
                      <div className="strong">
                        وصلت: <Ltr>{shipment.actual_arrival_date}</Ltr>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
