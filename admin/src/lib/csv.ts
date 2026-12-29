import { today } from './dates';

type Cell = string | number | null;

function toCell(value: Cell): string {
  let text = value === null ? '' : String(value);
  // Customers write some of this text. The quote stops Excel running it as a formula.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function csvResponse(name: string, headers: string[], rows: Cell[][]): Response {
  const lines = [headers, ...rows].map((row) => row.map(toCell).join(','));
  // The leading mark makes Excel read the Arabic text correctly.
  return new Response(`\uFEFF${lines.join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}-${today()}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
