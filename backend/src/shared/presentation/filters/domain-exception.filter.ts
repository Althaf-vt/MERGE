import { ExceptionFilter, Catch, ArgumentsHost, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { DomainException } from '../../domain/exceptions/domain.exception';
import { ErrorCode } from '../../domain/enums/error-code.enum';
import { ApiResponse } from '../interfaces/api-response.interface';

@Catch(DomainException)
export class DomainExceptionFilter implements ExceptionFilter {
  catch(exception: DomainException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    // Map Business Errors to standard HTTP Status Codes (using NestJS built-in enum)
    const status = this._mapToHttpStatus(exception.code);

    // Standardized Error Response Format
    const errorResponse: ApiResponse<undefined> = {
      success: false,
      error: {
        code: exception.code,
        message: exception.message,
      },
      timestamp: new Date().toISOString(),
    };

    response.status(status).json(errorResponse);
  }

  private _mapToHttpStatus(code: ErrorCode): HttpStatus {
    switch (code) {
      case ErrorCode.USER_NOT_FOUND:
      case ErrorCode.RESOURCE_NOT_FOUND:
      case ErrorCode.KNOWLEDGE_DOCUMENT_NOT_FOUND:
        return HttpStatus.NOT_FOUND; // 404
      case ErrorCode.INVALID_CREDENTIALS:
      case ErrorCode.TOKEN_EXPIRED:
      case ErrorCode.TOKEN_INVALID:
      case ErrorCode.UNAUTHORIZED:
        return HttpStatus.UNAUTHORIZED; // 401
      case ErrorCode.EMAIL_NOT_VERIFIED:
      case ErrorCode.OTP_EXPIRED:
      case ErrorCode.OTP_INVALID:
      case ErrorCode.FACE_MISMATCH:
      case ErrorCode.FORBIDDEN:
        return HttpStatus.FORBIDDEN; // 403
      case ErrorCode.USER_ALREADY_EXISTS:
      case ErrorCode.CONFLICT:
      case ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT:
        return HttpStatus.CONFLICT; // 409
      case ErrorCode.RATE_LIMIT_EXCEEDED:
        return HttpStatus.TOO_MANY_REQUESTS; // 429
      case ErrorCode.KYC_DOCUMENT_INVALID:
      case ErrorCode.LIVENESS_CHECK_FAILED:
      case ErrorCode.AADHAAR_VERIFICATION_FAILED:
      case ErrorCode.HANDOFF_SESSION_EXPIRED:
      case ErrorCode.HANDOFF_SESSION_INVALID:
      case ErrorCode.VALIDATION_FAILED:
        return HttpStatus.BAD_REQUEST; // 400
      case ErrorCode.SERVICE_UNAVAILABLE:
      case ErrorCode.KNOWLEDGE_CHAT_DISABLED:
        return HttpStatus.SERVICE_UNAVAILABLE; // 503
      case ErrorCode.INTERNAL_SERVER_ERROR:
      default:
        return HttpStatus.INTERNAL_SERVER_ERROR; // 500
    }
  }
}
