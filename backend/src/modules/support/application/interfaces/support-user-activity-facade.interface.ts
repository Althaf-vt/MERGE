export interface SupportUserActivityTicketDto {
  id: string;
  ticketCode: string;
  subject: string;
  category: string | null;
  priority: string;
  status: string;
  submissionChannel: string;
  createdAt: Date;
  updatedAt: Date;
}

export const SUPPORT_USER_ACTIVITY_FACADE = 'SUPPORT_USER_ACTIVITY_FACADE';

// Strict Facade Contract: No Domain Entities leak through this interface.
export interface ISupportUserActivityFacade {
  getUserSupportTicketHistory(userId: string, limit?: number): Promise<SupportUserActivityTicketDto[]>;
}
