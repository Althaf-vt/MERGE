import { SupportAppealTokenScope } from '../../../domain/interfaces/support-appeal-token.interface';

export interface SignedSupportAppealJwtClaims {
  readonly purpose: string;
  readonly email: string;
  readonly scope: SupportAppealTokenScope;
  readonly ticketCode: string | null;
}
