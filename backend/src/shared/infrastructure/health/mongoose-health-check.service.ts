import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, ConnectionStates } from 'mongoose';
import { IHealthCheckService } from '../../domain/interfaces/health-check.interface';

@Injectable()
export class MongooseHealthCheckService implements IHealthCheckService {
  constructor(
    @InjectConnection()
    private readonly _mongoConnection: Connection,
  ) {}

  isDatabaseConnected(): boolean {
    return this._mongoConnection.readyState === ConnectionStates.connected;
  }
}
