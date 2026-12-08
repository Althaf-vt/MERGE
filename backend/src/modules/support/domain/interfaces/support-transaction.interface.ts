export const SUPPORT_TRANSACTION_RUNNER = 'SUPPORT_TRANSACTION_RUNNER';

export interface SupportTransactionSession {
  readonly __supportTxBrand: unique symbol;
}

export interface ISupportTransactionRunner {
  runInTransaction<T>(work: (session: SupportTransactionSession) => Promise<T>): Promise<T>;
}
