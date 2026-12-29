/**
 * Finds the first link in the text that really is on shein.com. The scraper's
 * own pattern also accepts addresses such as shein.com.example.org, so nothing
 * reaches it without passing this check.
 */
export function findSheinLink(text: string): string | null {
  const links = text.match(/https?:\/\/[^\s<>"']+/gi) ?? [];
  for (const link of links) {
    try {
      const { hostname } = new URL(link);
      if (hostname === 'shein.com' || hostname.endsWith('.shein.com')) return link;
    } catch {
      // Not a valid address, so try the next one.
    }
  }
  return null;
}
