import { PublicProfileSummaryDto } from '../../../users/application/interfaces/public-profile-facade.interface';
import { CHAT_POLICY } from '../../domain/constants/chat.constants';
import { CallCallerSummaryDto } from '../dtos/chat-call.dto';

export class CallCallerSummaryMapper {
  public static toDto(callerId: string, profile: PublicProfileSummaryDto | undefined): CallCallerSummaryDto {
    return {
      userId: callerId,
      displayName: profile?.displayName ?? CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME,
      profilePhotoUrl: profile?.profilePhotoUrl ?? null,
    };
  }
}
