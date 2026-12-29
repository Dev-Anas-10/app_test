'use client';

import { type FormEvent, type ReactNode, startTransition, useActionState } from 'react';
import type { ActionState } from '@/lib/action';

interface ActionFormProps {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
}

/**
 * A form that runs a server action and shows its result. It keeps what was
 * typed when the action fails. A button can ask first with `data-confirm`, or
 * use its own `formAction` to skip the server action.
 */
export function ActionForm({ action, children, className }: ActionFormProps) {
  const [state, dispatch, pending] = useActionState(action, null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (submitter?.hasAttribute('formaction')) return;

    event.preventDefault();
    const question = submitter?.dataset.confirm;
    if (question && !window.confirm(question)) return;

    const data = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(data));
  }

  return (
    <form onSubmit={handleSubmit} className={className} aria-busy={pending}>
      <fieldset disabled={pending} className="formBody">
        {children}
      </fieldset>
      <p role="status" className="formMessage" data-ok={state?.ok}>
        {pending ? 'جاري الحفظ…' : state?.message}
      </p>
    </form>
  );
}
