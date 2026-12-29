'use server';

import { redirect } from 'next/navigation';
import { type ActionState, UserError, runAction } from '@/lib/action';
import { endSession, startSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { requiredText } from '@/lib/form';
import { UNMATCHABLE_HASH, verifyPassword } from '@/lib/password';

export async function login(_state: ActionState, form: FormData): Promise<ActionState> {
  const result = await runAction(async () => {
    const email = requiredText(form, 'email', 'البريد الإلكتروني').toLowerCase();
    const password = form.get('password');
    if (typeof password !== 'string' || !password) throw new UserError('اكتب كلمة المرور.');

    const [user] = await query<{ id: string; password_hash: string }>(
      `SELECT id, password_hash
       FROM users
       WHERE email = $1 AND role = 'admin' AND password_hash IS NOT NULL`,
      [email],
    );
    const matches = await verifyPassword(password, user?.password_hash ?? UNMATCHABLE_HASH);
    if (!user || !matches) throw new UserError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');

    await startSession(user.id, user.password_hash);
    await query('UPDATE users SET last_login_at = now() WHERE id = $1', [user.id]);
    return '';
  });

  if (result?.ok) redirect('/orders');
  return result;
}

export async function logout(): Promise<void> {
  await endSession();
  redirect('/login');
}
