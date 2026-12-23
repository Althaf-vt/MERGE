import Redis from 'ioredis';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { KnowledgeRateLimitService } from '../knowledge-rate-limit.service';

describe('KnowledgeRateLimitService', () => {
  let service: KnowledgeRateLimitService;
  let incrSpy: jest.SpyInstance;
  let expireSpy: jest.SpyInstance;
  let decrSpy: jest.SpyInstance;

  beforeEach(() => {
    service = new KnowledgeRateLimitService();
    incrSpy = jest.spyOn(Redis.prototype, 'incr');
    expireSpy = jest.spyOn(Redis.prototype, 'expire').mockResolvedValue(1);
    decrSpy = jest.spyOn(Redis.prototype, 'decr').mockResolvedValue(0);
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await service.onModuleDestroy();
  });

  it('acquires and releases session concurrency slots and blocks concurrent overflow', async () => {
    incrSpy.mockResolvedValueOnce(1);
    const release = await service.acquireSessionSlot('user:u1', 1);
    expect(expireSpy).toHaveBeenCalledTimes(1);

    incrSpy.mockResolvedValueOnce(2);
    await expect(service.acquireSessionSlot('user:u1', 1)).rejects.toMatchObject({
      code: ErrorCode.RATE_LIMIT_EXCEEDED,
    });
    expect(decrSpy).toHaveBeenCalledTimes(1);

    await release();
    expect(decrSpy).toHaveBeenCalledTimes(2);
  });

  it('reserves RPM/RPD quotas and rejects when free ceiling is exceeded', async () => {
    incrSpy.mockResolvedValueOnce(1).mockResolvedValueOnce(1);
    await expect(service.reserveProviderQuota('embedding', 15, 1500)).resolves.toBeUndefined();

    incrSpy.mockResolvedValueOnce(16);
    await expect(service.reserveProviderQuota('embedding', 15, 1500)).rejects.toMatchObject({
      code: ErrorCode.RATE_LIMIT_EXCEEDED,
    });
  });
});
