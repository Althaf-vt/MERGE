import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ISupportAppealTokenService,
  SupportAppealTokenIssueInput,
  SupportAppealTokenPayload,
  SupportAppealTokenScope,
} from '../../../domain/interfaces/support-appeal-token.interface';
import { EnvConfig } from '../../config/env.config';
import { CONFIG_ERROR_MESSAGES } from '../../constants/config-errors.constant';
import { SUPPORT_API_DEFAULTS } from '../../constants/support-api-config.constant';
import { SignedSupportAppealJwtClaims } from '../interfaces/support-appeal-jwt.interface';

@Injectable()
export class JwtSupportAppealTokenService implements ISupportAppealTokenService {
  private readonly _secret: string;
  private readonly _defaultTtlSeconds: number;

  constructor(private readonly _jwtService: JwtService) {
    const secret = EnvConfig.support.appealTokenSecret;
    if (!secret) {
      throw new Error(CONFIG_ERROR_MESSAGES.JWT_ACCESS_SECRET_REQUIRED);
    }
    this._secret = secret;
    this._defaultTtlSeconds = EnvConfig.support.appealTokenTtlSeconds;
  }

  public signToken(input: SupportAppealTokenIssueInput): string {
    const normalizedEmail = input.email.trim().toLowerCase();
    const ticketCode = input.ticketCode?.trim() || null;
    const claims: SignedSupportAppealJwtClaims = {
      purpose: SUPPORT_API_DEFAULTS.APPEAL_TOKEN_PURPOSE,
      email: normalizedEmail,
      scope: input.scope,
      ticketCode,
    };

    return this._jwtService.sign(claims, {
      secret: this._secret,
      expiresIn: input.expiresInSeconds ?? this._defaultTtlSeconds,
    });
  }

  public verifyToken(token: string): SupportAppealTokenPayload | null {
    const trimmed = token.trim();
    if (!trimmed) {
      return null;
    }

    try {
      const claims = this._jwtService.verify<Record<string, unknown>>(trimmed, {
        secret: this._secret,
      });

      if (claims.purpose !== SUPPORT_API_DEFAULTS.APPEAL_TOKEN_PURPOSE || typeof claims.email !== 'string') {
        return null;
      }

      const email = claims.email.trim().toLowerCase();
      if (!email) {
        return null;
      }

      const scope = this._parseScope(claims.scope);
      if (!scope) {
        return null;
      }

      const ticketCode =
        typeof claims.ticketCode === 'string' && claims.ticketCode.trim() ? claims.ticketCode.trim() : null;
      if (scope === 'TICKET_ACCESS' && !ticketCode) {
        return null;
      }

      return { email, scope, ticketCode };
    } catch {
      return null;
    }
  }

  private _parseScope(value: unknown): SupportAppealTokenScope | null {
    if (value === 'INTAKE' || value === 'TICKET_ACCESS') {
      return value;
    }
    return null;
  }
}
