jest.mock('@nestjs/axios', () => ({
  HttpService: jest.fn(),
}));

import { HttpService } from '@nestjs/axios';
import { AxiosError, AxiosHeaders, AxiosResponse } from 'axios';
import { of, throwError } from 'rxjs';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { BIOMETRIC_SERVICE_DEFAULTS } from '../../../../../shared/infrastructure/constants/biometric-service-config.constant';
import { HttpBiometricService } from '../http-biometric.service';

describe('HttpBiometricService', () => {
  let service: HttpBiometricService;
  let httpServiceMock: { post: jest.Mock };
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.ML_SERVICE_SECRET;
    delete process.env.ML_SERVICE_URL;
    delete process.env.ML_SERVICE_TIMEOUT_MS;

    httpServiceMock = {
      post: jest.fn(),
    };

    service = new HttpBiometricService(httpServiceMock as unknown as HttpService);
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('attaches X-Worker-Secret header and default timeout when ML_SERVICE_SECRET is configured', async () => {
    process.env.ML_SERVICE_SECRET = 'super-secret-token';
    process.env.ML_SERVICE_URL = 'https://example.hf.space/extract-embedding';

    const mockResponse: AxiosResponse<{ confidence: number; faceEmbedding: number[] }> = {
      data: { confidence: 98.5, faceEmbedding: [0.1, 0.2] },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: { headers: new AxiosHeaders() },
    };
    httpServiceMock.post.mockReturnValueOnce(of(mockResponse));

    const result = await service.extractEmbedding(Buffer.from('image-bytes'));

    expect(result).toEqual({ confidence: 98.5, faceEmbedding: [0.1, 0.2] });
    expect(httpServiceMock.post).toHaveBeenCalledTimes(1);

    const [calledUrl, , calledConfig] = httpServiceMock.post.mock.calls[0] as [
      string,
      unknown,
      { headers: Record<string, string>; timeout: number },
    ];
    expect(calledUrl).toBe('https://example.hf.space/extract-embedding');
    expect(calledConfig.headers[BIOMETRIC_SERVICE_DEFAULTS.WORKER_SECRET_HEADER]).toBe('super-secret-token');
    expect(calledConfig.timeout).toBe(BIOMETRIC_SERVICE_DEFAULTS.DEFAULT_TIMEOUT_MS);
  });

  it('omits X-Worker-Secret header when ML_SERVICE_SECRET is unset', async () => {
    const mockResponse: AxiosResponse<{ livenessScore: number; passed: boolean }> = {
      data: { livenessScore: 0.95, passed: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: { headers: new AxiosHeaders() },
    };
    httpServiceMock.post.mockReturnValueOnce(of(mockResponse));

    const result = await service.analyzeLiveness(Buffer.from('video-bytes'), 'BLINK');

    expect(result).toEqual({ livenessScore: 0.95, passed: true });
    const [, , calledConfig] = httpServiceMock.post.mock.calls[0] as [
      string,
      unknown,
      { headers: Record<string, string>; timeout: number },
    ];
    expect(calledConfig.headers[BIOMETRIC_SERVICE_DEFAULTS.WORKER_SECRET_HEADER]).toBeUndefined();
  });

  it('maps 400 worker errors to LIVENESS_CHECK_FAILED DomainException', async () => {
    const axiosError = new AxiosError('Bad Request', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { detail: 'No face detected.' },
    });
    httpServiceMock.post.mockReturnValueOnce(throwError(() => axiosError));

    await expect(service.extractEmbedding(Buffer.from('image-bytes'))).rejects.toMatchObject({
      code: ErrorCode.LIVENESS_CHECK_FAILED,
      message: 'No face detected.',
    });
  });

  it('maps 401 unauthorized worker errors to INTERNAL_SERVER_ERROR DomainException', async () => {
    const axiosError = new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 401,
      statusText: 'Unauthorized',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { detail: 'Unauthorized worker request.' },
    });
    httpServiceMock.post.mockReturnValueOnce(throwError(() => axiosError));

    await expect(service.analyzeLiveness(Buffer.from('video-bytes'), 'SMILE')).rejects.toBeInstanceOf(DomainException);
  });

  it('fails open on extractProfileEmbedding error', async () => {
    httpServiceMock.post.mockReturnValueOnce(throwError(() => new Error('Timeout')));

    const result = await service.extractProfileEmbedding(Buffer.from('profile-bytes'));

    expect(result).toEqual({ confidence: 0, faceEmbedding: [] });
  });
});
