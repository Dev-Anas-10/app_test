'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

function rowCheckboxes(form: HTMLFormElement | null | undefined): HTMLInputElement[] {
  return Array.from(form?.querySelectorAll<HTMLInputElement>('input[name="ids"]') ?? []);
}

/** Selects every order on the page and shows how many are selected. */
export function SelectionBar({ children }: { children: ReactNode }) {
  const barRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const form = barRef.current?.closest('form');
    const update = () => setCount(rowCheckboxes(form).filter((box) => box.checked).length);
    form?.addEventListener('change', update);
    return () => form?.removeEventListener('change', update);
  }, []);

  function toggleAll(checked: boolean) {
    const boxes = rowCheckboxes(barRef.current?.closest('form'));
    for (const box of boxes) box.checked = checked;
    setCount(checked ? boxes.length : 0);
  }

  return (
    <div ref={barRef} className="actions">
      <label className="check">
        <input
          type="checkbox"
          checked={count > 0}
          onChange={(event) => toggleAll(event.target.checked)}
        />
        {count > 0 ? `تم اختيار ${count}` : 'اختيار الكل'}
      </label>
      {/* The bulk actions stay off until at least one order is selected. */}
      <fieldset disabled={count === 0} className="formBody">
        {children}
      </fieldset>
    </div>
  );
}
