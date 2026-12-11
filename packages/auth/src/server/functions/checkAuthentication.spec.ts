import { afterEach, beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import { checkAuthentication } from './checkAuthentication';
import { registerMockService, resetAllInjections } from '@analog-tools/inject';
import { OAuthAuthenticationService } from '../services/oauth-authentication.service';
import type { H3Event } from 'h3';
import { LoggerService } from '@analog-tools/logger';

describe('checkAuthentication', () => {
  let mockAuthService: OAuthAuthenticationService;;
  let mockEvent: H3Event;

  beforeEach(() => {
    mockAuthService = {
      initSession: vi.fn().mockResolvedValue(undefined),
      isAuthenticated: vi.fn().mockResolvedValue(true),
      getConfig: vi.fn().mockReturnValue({}),
      verifyAccessToken: vi.fn().mockResolvedValue(null),
    } as unknown as OAuthAuthenticationService;
    registerMockService(OAuthAuthenticationService, mockAuthService);
    registerMockService(LoggerService, { forContext: vi.fn() });
    mockEvent = {} as H3Event;
  });
  afterEach(() => {
    resetAllInjections();
  });

  it('should initialize session and check authentication', async () => {
    await checkAuthentication(mockEvent);

    expect(mockAuthService.initSession).toHaveBeenCalledWith(mockEvent);
    expect(mockAuthService.isAuthenticated).toHaveBeenCalledWith(mockEvent);
  });

  it('should return the result of isAuthenticated', async () => {
    (mockAuthService.isAuthenticated as Mock).mockResolvedValueOnce('result');
    const result = await checkAuthentication(mockEvent);
    expect(result).toBe('result');
  });

  it('verifies a malformed bearer header instead of falling back to the session', async () => {
    (mockAuthService.getConfig as Mock).mockReturnValue({ bearerAudience: 'api', bearerClientIds: ['native-app'] });
    const event = {
      node: { req: { headers: { authorization: 'Bearer a b' } } },
      context: {},
    } as unknown as H3Event;

    expect(await checkAuthentication(event)).toBe(false);
    expect(mockAuthService.verifyAccessToken).toHaveBeenCalledWith('a b');
    expect(mockAuthService.initSession).not.toHaveBeenCalled();
  });

  it('should propagate errors from initSession', async () => {
    (mockAuthService.initSession as Mock).mockRejectedValueOnce(
      new Error('init error')
    );
    await expect(checkAuthentication(mockEvent)).rejects.toThrow('init error');
  });

  it('should propagate errors from isAuthenticated', async () => {
    (mockAuthService.isAuthenticated as Mock).mockRejectedValueOnce(
      new Error('auth error')
    );
    await expect(checkAuthentication(mockEvent)).rejects.toThrow('auth error');
  });
});
