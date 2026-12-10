import { getHeader, H3Event } from 'h3';

export function getBearerToken(event: H3Event): string | undefined {
  return getHeader(event, 'authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
}
