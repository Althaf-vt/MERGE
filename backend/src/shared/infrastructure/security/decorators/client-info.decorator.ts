import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export interface ClientInfoData {
  ipAddress: string;
  deviceInfo: string;
}

export const ClientInfo = createParamDecorator((_data: unknown, ctx: ExecutionContext): ClientInfoData => {
  const request = ctx.switchToHttp().getRequest<Request>();

  const forwardedFor = request.headers['x-forwarded-for'];
  const ipAddress =
    (typeof forwardedFor === 'string' ? forwardedFor : Array.isArray(forwardedFor) ? forwardedFor[0] : undefined) ||
    request.socket?.remoteAddress ||
    'unknown';

  const deviceInfo = request.headers['user-agent'] || 'unknown device';

  return { ipAddress, deviceInfo };
});
