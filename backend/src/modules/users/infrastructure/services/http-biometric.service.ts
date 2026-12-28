import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { isAxiosError } from 'axios';
import { lastValueFrom } from 'rxjs';
import FormData from 'form-data';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage, getErrorStack, normalizeError } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { BIOMETRIC_SERVICE_DEFAULTS } from '../../../../shared/infrastructure/constants/biometric-service-config.constant';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import {
  IExtractionResult,
  IBiometricService,
  ILivenessResult,
} from '../../domain/interfaces/biometric-service.interface';
import { BIOMETRIC_WORKER_CONSTANTS } from '../constants/biometric-worker.constant';
import { HTTP_CLIENT } from '../tokens/http-client.token';
import {
  IMlEmbeddingApiResponse,
  IMlLivenessApiResponse,
  IMlProfileEmbeddingApiResponse,
  IMlWorkerErrorResponse,
} from './interfaces/http-biometric.types';

@Injectable()
export class HttpBiometricService implements IBiometricService {
  private readonly _logger = new Logger(HttpBiometricService.name);

  constructor(@Inject(HTTP_CLIENT) private readonly _httpService: HttpService) {}

  private _buildRequestConfig(formData: FormData): { headers: Record<string, string>; timeout: number } {
    const headers: Record<string, string> = {
      ...formData.getHeaders(),
    };

    const secret = EnvConfig.services.mlServiceSecret;
    if (secret) {
      headers[BIOMETRIC_SERVICE_DEFAULTS.WORKER_SECRET_HEADER] = secret;
    }

    return {
      headers,
      timeout: EnvConfig.services.mlServiceTimeoutMs,
    };
  }

  private _handleWorkerError(error: unknown, fallbackMessage: string): never {
    let status: number | undefined;
    let detail: string | undefined;
    let errorMessage = fallbackMessage;

    if (isAxiosError<IMlWorkerErrorResponse>(error)) {
      status = error.response?.status;
      detail = error.response?.data?.detail;
      errorMessage = error.message || fallbackMessage;
    } else {
      errorMessage = getErrorMessage(error, fallbackMessage);
    }

    this._logger.error(`ML Worker error: ${errorMessage}`, getErrorStack(error));

    if (status === HttpStatus.BAD_REQUEST) {
      throw new DomainException(
        ErrorCode.LIVENESS_CHECK_FAILED,
        detail || USER_ERROR_MESSAGES.BIOMETRIC_VALIDATION_FAILED,
      );
    }

    throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, detail || fallbackMessage);
  }

  async extractEmbedding(imageBuffer: Buffer): Promise<IExtractionResult> {
    try {
      const formData = new FormData();
      formData.append('file', imageBuffer, { filename: BIOMETRIC_WORKER_CONSTANTS.FILENAMES.SELFIE });

      const mlServiceUrl = EnvConfig.services.mlServiceUrl;
      const response = await lastValueFrom(
        this._httpService.post<IMlEmbeddingApiResponse>(mlServiceUrl, formData, this._buildRequestConfig(formData)),
      );

      return {
        confidence: response.data.confidence,
        faceEmbedding: response.data.faceEmbedding,
      };
    } catch (error: unknown) {
      this._handleWorkerError(error, BIOMETRIC_WORKER_CONSTANTS.ERRORS.EXTRACTION_FAILED);
    }
  }

  async extractProfileEmbedding(imageBuffer: Buffer): Promise<IExtractionResult> {
    try {
      const formData = new FormData();
      formData.append('file', imageBuffer, { filename: BIOMETRIC_WORKER_CONSTANTS.FILENAMES.PROFILE });

      const mlProfileUrl = `${EnvConfig.services.mlServiceBaseUrl}${BIOMETRIC_WORKER_CONSTANTS.ENDPOINTS.EXTRACT_PROFILE_EMBEDDING}`;
      const response = await lastValueFrom(
        this._httpService.post<IMlProfileEmbeddingApiResponse>(
          mlProfileUrl,
          formData,
          this._buildRequestConfig(formData),
        ),
      );

      return {
        confidence: response.data.confidence || 0,
        faceEmbedding: response.data.faceEmbedding || [],
      };
    } catch (error: unknown) {
      const { message, stack } = normalizeError(error);
      this._logger.warn(`ML Worker profile embedding extraction failed: ${message}`, stack);
      return { confidence: 0, faceEmbedding: [] };
    }
  }

  async analyzeLiveness(videoBuffer: Buffer, promptType: string): Promise<ILivenessResult> {
    try {
      const formData = new FormData();
      formData.append('file', videoBuffer, { filename: BIOMETRIC_WORKER_CONSTANTS.FILENAMES.LIVENESS_VIDEO });
      formData.append('promptType', promptType);

      const mlLivenessUrl = `${EnvConfig.services.mlServiceBaseUrl}${BIOMETRIC_WORKER_CONSTANTS.ENDPOINTS.ANALYZE_LIVENESS}`;
      const response = await lastValueFrom(
        this._httpService.post<IMlLivenessApiResponse>(mlLivenessUrl, formData, this._buildRequestConfig(formData)),
      );

      return {
        livenessScore: response.data.livenessScore,
        passed: response.data.passed,
      };
    } catch (error: unknown) {
      this._handleWorkerError(error, BIOMETRIC_WORKER_CONSTANTS.ERRORS.LIVENESS_FAILED);
    }
  }
}
