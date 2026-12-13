import { FacadeUserDto } from '../../../users/application/interfaces/user-management-facade.interface';
import {
  AdminSupportTicketDataResponseDto,
  AdminSupportTicketDetailResponseDto,
  AdminSupportTicketThreadDetailResponseDto,
  SupportMessageResponseDto,
  SupportTicketActivityResponseDto,
} from '../dtos/support-ticket-response.dto';

export class AdminSupportTicketResponseAssembler {
  public static toAdminDetailResponseDto(
    ticket: AdminSupportTicketDataResponseDto,
    userId: string | null,
    requesterEmail: string,
    user: FacadeUserDto | null,
  ): AdminSupportTicketDetailResponseDto {
    return {
      ...ticket,
      requester: {
        userId,
        email: user?.email ?? requesterEmail,
        accountStatus: user?.accountStatus ?? null,
      },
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
