import { getHeader, H3Event } from 'h3';

/**
 * Credentials of an `Authorization: Bearer` header, possibly empty or
 * malformed so that verification rejects them; `undefined` for other schemes.
 */
export function getBearerToken(event: H3Event): string | undefined {
  const match = getHeader(event, 'authorization')?.match(/^Bearer(?:\s+(.*))?$/i);
  return match ? (match[1] ?? '').trim() : undefined;
}
