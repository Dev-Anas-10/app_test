'use client';

import {
  type FormEvent,
  type ReactNode,
  startTransition,
  useActionState,
  useEffect,
  useRef,
} from 'react';
import type { ActionState } from '@/lib/action';

interface ActionFormProps {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  /** Empties the form after it is saved, so that the same thing is not sent twice. */
  resetOnSuccess?: boolean;
}

/**
 * A form that runs a server action and shows its result. It keeps what was
 * typed when the action fails. A button can ask first with `data-confirm`, or
 * use its own `formAction` to skip the server action.
 */
export function ActionForm({ action, children, className, resetOnSuccess }: ActionFormProps) {
  const [state, dispatch, pending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.ok) formRef.current?.reset();
  }, [resetOnSuccess, state]);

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
    <form ref={formRef} onSubmit={handleSubmit} className={className} aria-busy={pending}>
      <fieldset disabled={pending} className="formBody">
        {children}
      </fieldset>
      <p role="status" className="formMessage" data-ok={state?.ok}>
        {pending ? 'جاري الحفظ…' : state?.message}
      </p>
    </form>
  );
}
