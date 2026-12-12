import { FacadeUserDto } from '../../../users/application/interfaces/user-management-facade.interface';
import {
  AdminSupportRequesterSummaryResponseDto,
  AdminSupportTicketDetailResponseDto,
  AdminSupportTicketThreadDetailResponseDto,
  SupportMessageResponseDto,
  SupportTicketActivityResponseDto,
} from '../dtos/support-ticket-response.dto';

export class AdminSupportTicketResponseAssembler {
  public static toRequesterSummaryResponseDto(
    userId: string | null,
    requesterEmail: string,
    user: FacadeUserDto | null,
  ): AdminSupportRequesterSummaryResponseDto {
    return {
      userId,
      email: user?.email ?? requesterEmail,
      accountStatus: user?.accountStatus ?? null,
    };
  }

  public static toThreadDetailResponseDto(
    ticket: AdminSupportTicketDetailResponseDto,
    messages: SupportMessageResponseDto[],
    activities: SupportTicketActivityResponseDto[],
  ): AdminSupportTicketThreadDetailResponseDto {
    return { ticket, messages, activities };
  }
}
