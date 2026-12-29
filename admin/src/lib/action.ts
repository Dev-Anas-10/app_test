/** What a form shows after it was submitted. */
export type ActionState = { ok: boolean; message: string } | null;

/** An error whose message is written for the admin to read. */
export class UserError extends Error {}

/** Runs a form action and turns the outcome into a message. */
export async function runAction(work: () => Promise<string>): Promise<ActionState> {
  try {
    return { ok: true, message: await work() };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, message: error.message };
    console.error(error);
    return { ok: false, message: 'حصل خطأ غير متوقع ولم يتم الحفظ. جرّب مرة تانية.' };
  }
}
