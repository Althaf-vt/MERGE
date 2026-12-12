import {
  AppealSupportTicketCreatedResponseDto,
  AppealSupportTicketDetailResponseDto,
  SupportMessageResponseDto,
  SupportTicketDetailResponseDto,
} from '../dtos/support-ticket-response.dto';

export class AppealSupportTicketResponseAssembler {
  public static toCreatedResponseDto(
    ticket: SupportTicketDetailResponseDto,
    trackingToken: string,
  ): AppealSupportTicketCreatedResponseDto {
    return { ticket, trackingToken };
  }

  public static toDetailResponseDto(
    ticket: SupportTicketDetailResponseDto,
    messages: SupportMessageResponseDto[],
  ): AppealSupportTicketDetailResponseDto {
    return { ticket, messages };
  }
}
