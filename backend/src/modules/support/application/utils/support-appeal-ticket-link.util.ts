import { SUPPORT_APPEAL_TICKET_LINK_QUERY_PARAMETERS } from '../constants/support-appeal-ticket-link.constants';

export const createSupportAppealTicketLink = (
  supportAppealUrl: string,
  ticketCode: string,
  trackingToken: string,
): string => {
  const appealUrl = new URL(supportAppealUrl);
  appealUrl.searchParams.set(SUPPORT_APPEAL_TICKET_LINK_QUERY_PARAMETERS.TICKET_CODE, ticketCode);
  appealUrl.searchParams.set(SUPPORT_APPEAL_TICKET_LINK_QUERY_PARAMETERS.ACCESS_TOKEN, trackingToken);
  return appealUrl.toString();
};
