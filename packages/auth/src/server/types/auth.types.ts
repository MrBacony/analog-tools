import type { DriverOptions } from '@analog-tools/session';
import { H3Event } from 'h3';

/**
 * Represents an authentication route with a path and handler function
 */
export type AuthRoute = {
  /**
   * The path of the route relative to the auth base path
   */
  path: string;

  /**
   * The handler function for the route that processes H3Event objects
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handler: (event: H3Event) => Promise<any> | any;
};

type StorageBasicConfig = {
  ttl?: number; // Time to live in seconds
  prefix?: string; // Prefix for session keys
  sessionSecret?: string | string[]; // Secret key(s) for session cookie signing; an array enables rotation
  cookieName?: string; // Session cookie name (defaults to 'auth.session')
};

type RedisBasicConfig = {
  tls?: boolean;
};

type RedisConnectionConfig = {
  host: string;
  port: number | string;
  username?: string;
  password?: string;
  db?: number;
};

type RedisUrlConfig = {
  url: string;
};

/**
 * Redis session storage configuration
 */
export type RedisSessionConfig = StorageBasicConfig & RedisBasicConfig &
  (RedisUrlConfig | RedisConnectionConfig);

/**
 * Memory session storage configuration
 */
export type MemorySessionConfig = StorageBasicConfig;

/**
 * Cookie session storage configuration
 */
export type CookieSessionConfig = StorageBasicConfig &{
  maxAge?: number; // TTL in seconds
  secure?: boolean;
  sameSite?: 'strict' | 'lax' | 'none';
  domain?: string;
  path?: string;
};

/**
 * Type-safe session storage configuration using discriminated union
 */
export type SessionStorageConfig = StorageBasicConfig & {
  driver: DriverOptions;
}

export type UserHandler = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  mapUserToLocal?: <T>(user: T) => Promise<any> | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createOrUpdateUser?: <T>(user: T) => Promise<any>;
};

/**
 * Configuration for analog auth
 */
export type AnalogAuthConfig = {
  issuer: string;
  clientId: string;
  clientSecret: string;

  // Optional audience for OAuth scopes
  audience?: string;
  scope: string;
  callbackUri: string;

  /**
   * Enables `Authorization: Bearer <access token>` authentication for native
   * clients (mobile apps) that run their own OAuth flow. Requests carrying a
   * bearer token are verified as JWT access tokens (provider JWKS, `iss`,
   * `exp`) whose `aud` must match this value, without touching the session.
   * Use your API identifier here, never a client ID. Unset: bearer tokens are
   * not accepted.
   */
  bearerAudience?: string | string[];

  /**
   * Client IDs allowed to call with a bearer token, matched against the
   * token's `azp` (or RFC 9068 `client_id`) claim: the native app's client,
   * not the web client. Required when `bearerAudience` is set, so tokens other
   * applications or machine-to-machine clients obtain for the same API are
   * rejected.
   */
  bearerClientIds?: string[];

  tokenRefreshApiKey?: string;
  unprotectedRoutes?: string[];
  logoutUrl?: string;
  /**
   * Timeout in milliseconds for fetching the OpenID discovery document
   * (`{issuer}/.well-known/openid-configuration`). Default: `10000` (10s).
   */
  discoveryTimeoutMs?: number;
  /**
   * Optional security policy: if true, a successful login invalidates
   * other authenticated sessions for the same user identity.
   * Default: false (allow multiple device/browser sessions).
   */
  singleSessionPerUser?: boolean;

  /**
   * Session storage configuration with type-safe mapping between
   * storage type and corresponding configuration
   */
  sessionStorage: SessionStorageConfig;

  userHandler?: UserHandler;
};
