/** Next.js runs this once when the server starts. */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startOrderCleanup } = await import('@/features/orders/cleanup');
    startOrderCleanup();
  }
}
