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
      <div className="wide">
        <Field label="ملاحظات للإدارة فقط">
          <textarea name="notes" defaultValue={shipment.admin_notes ?? ''} />
        </Field>
      </div>
    </div>
  );
}
