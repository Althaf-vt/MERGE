export const PROCESS_SUPPORT_CLASSIFICATION_JOB_USE_CASE = 'PROCESS_SUPPORT_CLASSIFICATION_JOB_USE_CASE';

export interface IProcessSupportClassificationJobUseCase {
  execute(ticketId: string): Promise<void>;
}
