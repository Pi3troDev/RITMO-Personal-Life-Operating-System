/** "github.com" é aceito: sem esquema, vale https. */
export function normalizeUrl(value: string): string {
  const url = value.trim();
  return url === '' || url.includes('://') ? url : `https://${url}`;
}
