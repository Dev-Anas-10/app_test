/** Fashion photos on Unsplash, the same ones the old website used. */
export function photoUrl(id: string, width: number): string {
  return `https://images.unsplash.com/${id}?w=${width}&auto=format&fit=crop&q=80`;
}
