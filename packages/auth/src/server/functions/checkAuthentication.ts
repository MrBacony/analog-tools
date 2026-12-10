import { getHeader, H3Event } from 'h3';
import type { JWTPayload } from 'jose';
import { inject } from '@analog-tools/inject';
import { OAuthAuthenticationService } from '../services/oauth-authentication.service';

const BEARER_CLAIMS_KEY = '__analog_auth_bearer_claims__';

function getBearerToken(event: H3Event): string | undefined {
  return getHeader(event, 'authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
}

/**
 * Check whether the request is authenticated. With `bearerAudience`
 * configured, an `Authorization: Bearer` access token is verified instead of
 * the session cookie, and no session is created for that request.
 */
export async function checkAuthentication(event: H3Event): Promise<boolean> {
  const authService = inject(OAuthAuthenticationService);

  const token = authService.getConfig().bearerAudience
    ? getBearerToken(event)
    : undefined;
  if (token) {
    const claims = await authService.verifyAccessToken(token);
    if (claims) {
      event.context[BEARER_CLAIMS_KEY] = claims;
    }
    return claims !== null;
  }

  await authService.initSession(event);
  return authService.isAuthenticated(event);
}

/**
 * Verified access-token claims of a request that `checkAuthentication`
 * authenticated via `Authorization: Bearer`; `undefined` for session requests.
 */
export function getBearerClaims(event: H3Event): JWTPayload | undefined {
  return event.context[BEARER_CLAIMS_KEY] as JWTPayload | undefined;
}
