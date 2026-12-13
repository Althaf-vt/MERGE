export const USER_SUPPORT_APPEAL_LINK_FACTORY = Symbol('USER_SUPPORT_APPEAL_LINK_FACTORY');

export interface IUserSupportAppealLinkFactory {
  createIntakeAppealLink(email: string): string;
}
