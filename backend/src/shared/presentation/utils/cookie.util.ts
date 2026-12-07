import { CookieOptions, Request, Response } from 'express';
import { EnvConfig } from '../../infrastructure/config/env.config';

export const COOKIE_NAMES = {
  USER_REFRESH_TOKEN: 'userRefreshToken',
  ADMIN_REFRESH_TOKEN: 'adminRefreshToken',
} as const;

export const DEFAULT_COOKIE_MAX_AGE = EnvConfig.app.cookieMaxAge;

export const DEFAULT_COOKIE_OPTIONS: Readonly<CookieOptions> = {
  httpOnly: true,
  secure: EnvConfig.app.isProduction,
  sameSite: 'lax',
  path: '/',
  maxAge: DEFAULT_COOKIE_MAX_AGE,
};

export class CookieUtil {
  // Sets an authentication or session cookie with strict security defaults.
  //Allows partial overrides (e.g., { sameSite: 'lax' } for OAuth or Handoff flows).
  static setAuthCookie(
    res: Response,
    name: string,
    value: string,
    overrides?: Partial<CookieOptions>,
  ): void {
    res.cookie(name, value, {
      ...DEFAULT_COOKIE_OPTIONS,
      ...overrides,
    });
  }

  static getAuthCookie(req: Request, name: string): string | undefined {
    const cookies = req.cookies as Record<string, unknown> | undefined;
    const rawValue = cookies?.[name];
    return typeof rawValue === 'string' && rawValue.length > 0
      ? rawValue
      : undefined;
  }

  // Clears a cookie matching the exact security attributes (including path: '/')
  // to guarantee that the browser reliably deletes it across all nested paths.
  static clearAuthCookie(
    res: Response,
    name: string,
    overrides?: Partial<CookieOptions>,
  ): void {
    const clearOptions: CookieOptions = { ...DEFAULT_COOKIE_OPTIONS };
    delete clearOptions.maxAge;
    res.clearCookie(name, {
      ...clearOptions,
      ...overrides,
    });
  }
}
