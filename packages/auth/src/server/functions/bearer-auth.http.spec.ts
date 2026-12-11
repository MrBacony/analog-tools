/**
 * End-to-end check of bearer authentication for native clients: a real h3 app
 * runs the real middleware, checkAuthentication and OAuthAuthenticationService
 * against a local issuer serving discovery + JWKS, with real signed JWTs.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineEventHandler, toNodeListener } from 'h3';
import { createServer, Server } from 'node:http';
import { exportJWK, generateKeyPair, SignJWT, type CryptoKey, type JWK } from 'jose';
import { registerMockService, registerService, resetAllInjections } from '@analog-tools/inject';
import { LoggerService } from '@analog-tools/logger';
import { OAuthAuthenticationService } from '../services/oauth-authentication.service';
import { useAnalogAuthMiddleware } from './useAnalogAuthMiddleware';
import { getBearerClaims } from './checkAuthentication';

const AUDIENCE = 'https://api.example.com';
const NATIVE_CLIENT_ID = 'native-app';

async function listen(server: Server): Promise<string> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as { port: number }).port}`;
}

describe('bearer authentication over HTTP (real h3 + jose)', () => {
  let issuerServer: Server;
  let appServer: Server;
  let issuer: string;
  let appUrl: string;
  let signingKey: CryptoKey;
  let foreignKey: CryptoKey;

  beforeAll(async () => {
    const pair = await generateKeyPair('RS256');
    signingKey = pair.privateKey;
    foreignKey = (await generateKeyPair('RS256')).privateKey;
    const jwk: JWK = { ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' };

    issuerServer = createServer((req, res) => {
      res.setHeader('content-type', 'application/json');
      if (req.url === '/jwks') {
        res.end(JSON.stringify({ keys: [jwk] }));
        return;
      }
      res.end(
        JSON.stringify({
          issuer,
          authorization_endpoint: `${issuer}/authorize`,
          token_endpoint: `${issuer}/token`,
          userinfo_endpoint: `${issuer}/userinfo`,
          end_session_endpoint: `${issuer}/logout`,
          revocation_endpoint: `${issuer}/revoke`,
          jwks_uri: `${issuer}/jwks`,
        })
      );
    });
    issuer = await listen(issuerServer);

    const app = createApp();
    app.use(
      defineEventHandler(async (event) => {
        await useAnalogAuthMiddleware(event);
        return { sub: getBearerClaims(event)?.sub };
      })
    );
    appServer = createServer(toNodeListener(app));
    appUrl = await listen(appServer);
  });

  afterAll(async () => {
    await new Promise((resolve) => appServer.close(resolve));
    await new Promise((resolve) => issuerServer.close(resolve));
  });

  beforeEach(() => {
    resetAllInjections();
    registerMockService(LoggerService, {
      forContext: vi.fn().mockReturnValue({
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
      }),
    });
    registerService(OAuthAuthenticationService, {
      issuer,
      clientId: 'web-client',
      clientSecret: 'secret',
      callbackUri: 'http://localhost/api/auth/callback',
      scope: 'openid',
      bearerAudience: AUDIENCE,
      bearerClientIds: [NATIVE_CLIENT_ID],
      sessionStorage: {
        sessionSecret: 'x'.repeat(32),
        driver: { type: 'memory' },
      },
    });
  });

  function sign(
    claims: Record<string, unknown> = {},
    { key = signingKey, audience = AUDIENCE, expiresIn = '5m' } = {}
  ): Promise<string> {
    return new SignJWT({ sub: 'user-1', azp: NATIVE_CLIENT_ID, ...claims })
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setIssuer(issuer)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime(expiresIn)
      .sign(key);
  }

  async function get(token: string) {
    const response = await fetch(`${appUrl}/api/notes`, {
      headers: { authorization: `Bearer ${token}` },
      redirect: 'manual',
    });
    return {
      status: response.status,
      setCookie: response.headers.get('set-cookie'),
      body: response.status === 200 ? await response.json() : undefined,
    };
  }

  it('accepts a valid access token and exposes its claims without a session cookie', async () => {
    const { status, setCookie, body } = await get(await sign());

    expect(status).toBe(200);
    expect(body).toEqual({ sub: 'user-1' });
    expect(setCookie).toBeNull();
  });

  it('accepts a client recorded as RFC 9068 client_id instead of azp', async () => {
    const { status } = await get(
      await sign({ azp: undefined, client_id: NATIVE_CLIENT_ID })
    );

    expect(status).toBe(200);
  });

  it.each([
    ['a token for another audience (e.g. an ID token)', () => sign({}, { audience: 'web-client' })],
    ['a token issued to the web client', () => sign({ azp: 'web-client' })],
    ['a machine-to-machine token', () => sign({ azp: 'm2m-client', gty: 'client-credentials' })],
    ['a token without a client claim', () => sign({ azp: undefined })],
    ['an expired token', () => sign({}, { expiresIn: '-1m' })],
    ['a token signed by a foreign key', () => sign({}, { key: foreignKey })],
    ['a token with a non-string subject', () => sign({ sub: 7 })],
    ['a malformed token', async () => 'not-a-jwt'],
    ['an empty token', async () => ''],
  ])('answers 401 (no login redirect) for %s', async (_label, makeToken) => {
    const { status, setCookie } = await get(await makeToken());

    expect(status).toBe(401);
    expect(setCookie).toBeNull();
  });
});
