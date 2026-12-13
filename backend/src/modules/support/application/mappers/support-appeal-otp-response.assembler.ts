import { SupportAppealOtpVerificationResponseDto } from '../dtos/support-ticket-response.dto';

export class SupportAppealOtpResponseAssembler {
  public static toVerificationResponseDto(appealToken: string): SupportAppealOtpVerificationResponseDto {
    return { verified: true, appealToken };
  }
}
