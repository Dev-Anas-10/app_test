import { Field } from '@/components/ui';
import type { Shipment } from './queries';

/** All that is needed to create a shipment. The creation date is saved by itself. */
export function NewShipmentFields({ shipment }: { shipment?: Shipment }) {
  return (
    <>
      <Field label="اسم الشحنة">
        <input name="name" required defaultValue={shipment?.name} placeholder="مثال: شحنة الرياض 12" />
      </Field>
      <Field label="تاريخ الوصول المتوقع لمصر">
        <input
          name="estimatedArrival"
          type="date"
          defaultValue={shipment?.estimated_arrival_date ?? ''}
        />
      </Field>
    </>
  );
}

/** Everything the admin can change once the shipment exists. */
export function ShipmentFields({ shipment }: { shipment: Shipment }) {
  return (
    <div className="formGrid">
      <NewShipmentFields shipment={shipment} />
      <Field label="تاريخ الوصول الفعلي لمصر">
        <input
          name="actualArrival"
          type="date"
          defaultValue={shipment.actual_arrival_date ?? ''}
        />
      </Field>
      <Field label="أقصى عدد قطع">
        <input name="maxItems" type="number" min={1} required defaultValue={shipment.max_items} />
      </Field>
      <Field label="أقصى عدد طلبات">
        <input name="maxOrders" type="number" min={1} required defaultValue={shipment.max_orders} />
      </Field>
      <Field label="شركة الشحن">
        <input name="carrier" defaultValue={shipment.carrier ?? ''} placeholder="Aramex، SMSA، DHL" />
      </Field>
      <Field label="رقم التتبع الدولي">
        <input name="trackingNumber" dir="ltr" defaultValue={shipment.tracking_number ?? ''} />
      </Field>
      <Field label="رابط التتبع">
        <input name="trackingUrl" type="url" dir="ltr" defaultValue={shipment.tracking_url ?? ''} />
      </Field>
      <div className="wide">
        <Field label="ملاحظات للإدارة فقط">
          <textarea name="notes" defaultValue={shipment.admin_notes ?? ''} />
        </Field>
      </div>
    </div>
  );
}
