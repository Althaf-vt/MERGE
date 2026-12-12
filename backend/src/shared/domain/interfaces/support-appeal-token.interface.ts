export const SUPPORT_APPEAL_TOKEN_SERVICE = Symbol('SUPPORT_APPEAL_TOKEN_SERVICE');

export type SupportAppealTokenScope = 'INTAKE' | 'TICKET_ACCESS';

export interface SupportAppealTokenIssueInput {
  readonly email: string;
  readonly scope: SupportAppealTokenScope;
  readonly ticketCode?: string;
  readonly expiresInSeconds?: number;
}

export interface SupportAppealTokenPayload {
  readonly email: string;
  readonly scope: SupportAppealTokenScope;
  readonly ticketCode: string | null;
}

export interface ISupportAppealTokenService {
  signToken(input: SupportAppealTokenIssueInput): string;
  verifyToken(token: string): SupportAppealTokenPayload | null;
}
