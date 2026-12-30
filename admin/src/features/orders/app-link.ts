/**
 * The link that opens the customer's cart in the SHEIN app, or null if there is
 * none. A onelink is used as it is. A website link cannot be turned back into a
 * onelink, so it becomes the same app address that a onelink page opens.
 */
export function cartAppLink(pasted: string, cartUrl: string): string | null {
  if (/^https?:\/\/onelink\.shein\.com\//i.test(pasted)) return pasted;

  try {
    const { hostname, searchParams } = new URL(cartUrl);
    const groupId = searchParams.get('group_id');
    if (!groupId || !(hostname === 'shein.com' || hostname.endsWith('.shein.com'))) return null;

    const data = {
      group_id: groupId,
      local_country: searchParams.get('local_country') || 'SA',
      cart_share: '1',
      shc: searchParams.get('shc') ?? '',
    };
    return `sheinlink://applink/share_receiver?data=${encodeURIComponent(JSON.stringify(data))}`;
  } catch {
    return null;
  }
}
