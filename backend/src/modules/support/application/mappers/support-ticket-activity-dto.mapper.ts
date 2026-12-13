import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SupportTicketActivityResponseDto } from '../dtos/support-ticket-response.dto';

export class SupportTicketActivityDtoMapper {
  public static toResponseDto(activity: SupportTicketActivity): SupportTicketActivityResponseDto {
    return {
      id: activity.id ?? '',
      ticketId: activity.ticketId,
      activityType: activity.activityType,
      actorType: activity.actorType,
      summary: activity.summary,
      capacityOverridden: activity.capacityOverridden,
      createdAt: activity.createdAt,
    };
  }

  public static toResponseDtoList(activities: readonly SupportTicketActivity[]): SupportTicketActivityResponseDto[] {
    return activities.map((activity) => SupportTicketActivityDtoMapper.toResponseDto(activity));
  }
}
