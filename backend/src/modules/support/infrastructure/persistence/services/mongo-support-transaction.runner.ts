import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ClientSession, Connection } from 'mongoose';
import {
  ISupportTransactionRunner,
  SupportTransactionSession,
} from '../../../domain/interfaces/support-transaction.interface';

@Injectable()
export class MongoSupportTransactionRunner implements ISupportTransactionRunner {
  constructor(@InjectConnection() private readonly _connection: Connection) {}

  public static unwrapSession(session?: SupportTransactionSession): ClientSession | undefined {
    return session as unknown as ClientSession | undefined;
  }

  public async runInTransaction<T>(work: (session: SupportTransactionSession) => Promise<T>): Promise<T> {
    const session = await this._connection.startSession();
    try {
      let result: T | undefined;
      await session.withTransaction(async () => {
        result = await work(session as unknown as SupportTransactionSession);
      });
      return result as T;
    } finally {
      await session.endSession();
    }
  }
}
