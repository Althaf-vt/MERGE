import { Connection, ConnectionStates } from 'mongoose';
import { MongooseHealthCheckService } from '../mongoose-health-check.service';

describe('MongooseHealthCheckService', () => {
  it('returns true when Mongoose connection state is connected', () => {
    const mockConnection = {
      readyState: ConnectionStates.connected,
    } as unknown as Connection;

    const service = new MongooseHealthCheckService(mockConnection);
    expect(service.isDatabaseConnected()).toBe(true);
  });

  it('returns false when Mongoose connection state is disconnected', () => {
    const mockConnection = {
      readyState: ConnectionStates.disconnected,
    } as unknown as Connection;

    const service = new MongooseHealthCheckService(mockConnection);
    expect(service.isDatabaseConnected()).toBe(false);
  });
});
