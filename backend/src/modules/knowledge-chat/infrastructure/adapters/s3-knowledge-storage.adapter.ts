import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { KNOWLEDGE_CHAT_INFRA_ERRORS } from '../../../../shared/infrastructure/constants/knowledge-chat-config.constant';
import { PRIVATE_S3_CONFIG } from '../../../../shared/infrastructure/constants/private-s3.constant';
import {
  IKnowledgeStoragePort,
  KnowledgeCatalogSnapshot,
  KnowledgeSourceUploadInput,
} from '../../application/interfaces/knowledge-storage.interface';
import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';
import { KnowledgeCatalogDocument } from '../../domain/interfaces/knowledge-catalog.types';
import { loadKnowledgeChatConfig } from '../config/knowledge-chat.config';
import { KNOWLEDGE_S3_STORAGE_CONSTANTS } from '../constants/knowledge-s3-storage.constant';
import { KnowledgeCatalogPersistenceMapper } from '../persistence/mappers/knowledge-catalog-persistence.mapper';
import { isAwsErrorWithStatusOrName } from './aws-s3-error.helper';

@Injectable()
export class S3KnowledgeStorageAdapter implements IKnowledgeStoragePort {
  private _client: S3Client | null = null;

  private _getConfiguredClient(): { client: S3Client; bucket: string; catalogKey: string } {
    const config = loadKnowledgeChatConfig();
    if (!config.s3Bucket) {
      throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_CHAT_INFRA_ERRORS.STORAGE_UNAVAILABLE);
    }

    if (!this._client) {
      const { accessKeyId, secretAccessKey } = EnvConfig.aws;
      this._client = new S3Client({
        region: config.awsRegion,
        maxAttempts: PRIVATE_S3_CONFIG.S3_MAX_ATTEMPTS,
        ...(accessKeyId && secretAccessKey ? { credentials: { accessKeyId, secretAccessKey } } : {}),
      });
    }

    return { client: this._client, bucket: config.s3Bucket, catalogKey: config.catalogS3Key };
  }

  async uploadSourceDocument(input: KnowledgeSourceUploadInput): Promise<void> {
    const { client, bucket } = this._getConfiguredClient();
    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: input.key,
          Body: input.buffer,
          ContentType: input.contentType,
        }),
      );
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_CHAT_INFRA_ERRORS.STORAGE_OPERATION_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  async copySourceDocument(sourceKey: string, targetKey: string): Promise<void> {
    const { client, bucket } = this._getConfiguredClient();
    try {
      await client.send(
        new CopyObjectCommand({
          Bucket: bucket,
          CopySource: `${bucket}/${sourceKey.split('/').map(encodeURIComponent).join('/')}`,
          Key: targetKey,
        }),
      );
    } catch (error: unknown) {
      if (
        isAwsErrorWithStatusOrName(
          error,
          KNOWLEDGE_S3_STORAGE_CONSTANTS.S3_ERROR_NO_SUCH_KEY,
          KNOWLEDGE_S3_STORAGE_CONSTANTS.HTTP_NOT_FOUND,
        )
      ) {
        throw new DomainException(ErrorCode.KNOWLEDGE_DOCUMENT_NOT_FOUND, KNOWLEDGE_CHAT_INFRA_ERRORS.SOURCE_NOT_FOUND);
      }
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_CHAT_INFRA_ERRORS.STORAGE_OPERATION_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  async readSourceDocument(key: string): Promise<Buffer> {
    const { client, bucket } = this._getConfiguredClient();
    try {
      const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      const bytes = await response.Body?.transformToByteArray();
      if (!bytes) {
        throw new DomainException(ErrorCode.KNOWLEDGE_DOCUMENT_NOT_FOUND, KNOWLEDGE_CHAT_INFRA_ERRORS.SOURCE_NOT_FOUND);
      }
      return Buffer.from(bytes);
    } catch (error: unknown) {
      if (error instanceof DomainException) throw error;
      if (
        isAwsErrorWithStatusOrName(
          error,
          KNOWLEDGE_S3_STORAGE_CONSTANTS.S3_ERROR_NO_SUCH_KEY,
          KNOWLEDGE_S3_STORAGE_CONSTANTS.HTTP_NOT_FOUND,
        )
      ) {
        throw new DomainException(ErrorCode.KNOWLEDGE_DOCUMENT_NOT_FOUND, KNOWLEDGE_CHAT_INFRA_ERRORS.SOURCE_NOT_FOUND);
      }
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_CHAT_INFRA_ERRORS.STORAGE_OPERATION_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  async deleteSourceDocument(key: string): Promise<void> {
    const { client, bucket } = this._getConfiguredClient();
    try {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    } catch (error: unknown) {
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_CHAT_INFRA_ERRORS.STORAGE_OPERATION_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  async readCatalog(): Promise<KnowledgeCatalogSnapshot> {
    const { client, bucket, catalogKey } = this._getConfiguredClient();
    try {
      const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: catalogKey }));
      const raw = await response.Body?.transformToString(KNOWLEDGE_S3_STORAGE_CONSTANTS.UTF8_ENCODING);
      if (!raw) {
        throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_CHAT_INFRA_ERRORS.EMPTY_CATALOG_BODY);
      }
      const catalog = JSON.parse(raw) as KnowledgeCatalogDocument;
      return {
        version: catalog.version,
        updatedAt: catalog.updatedAt,
        documents: KnowledgeCatalogPersistenceMapper.toDomainList(catalog.entries),
        etag: response.ETag ?? null,
      };
    } catch (error: unknown) {
      if (error instanceof DomainException) throw error;
      if (
        isAwsErrorWithStatusOrName(
          error,
          KNOWLEDGE_S3_STORAGE_CONSTANTS.S3_ERROR_NO_SUCH_KEY,
          KNOWLEDGE_S3_STORAGE_CONSTANTS.HTTP_NOT_FOUND,
        )
      ) {
        return {
          version: KNOWLEDGE_S3_STORAGE_CONSTANTS.INITIAL_CATALOG_VERSION,
          updatedAt: new Date(0).toISOString(),
          documents: [],
          etag: null,
        };
      }
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_CHAT_INFRA_ERRORS.STORAGE_OPERATION_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }

  async writeCatalog(
    version: number,
    documents: readonly KnowledgeDocument[],
    expectedEtag: string | null,
  ): Promise<string> {
    const { client, bucket, catalogKey } = this._getConfiguredClient();
    const catalog = KnowledgeCatalogPersistenceMapper.toCatalogDocument(version, new Date().toISOString(), documents);
    try {
      const response = await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: catalogKey,
          Body: JSON.stringify(catalog),
          ContentType: KNOWLEDGE_S3_STORAGE_CONSTANTS.JSON_CONTENT_TYPE,
          ...(expectedEtag === null
            ? { IfNoneMatch: KNOWLEDGE_S3_STORAGE_CONSTANTS.IF_NONE_MATCH_WILDCARD }
            : { IfMatch: expectedEtag }),
        }),
      );
      return response.ETag ?? '';
    } catch (error: unknown) {
      if (
        isAwsErrorWithStatusOrName(
          error,
          KNOWLEDGE_S3_STORAGE_CONSTANTS.S3_ERROR_PRECONDITION_FAILED,
          KNOWLEDGE_S3_STORAGE_CONSTANTS.HTTP_PRECONDITION_FAILED,
        )
      ) {
        throw new DomainException(ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT, KNOWLEDGE_CHAT_INFRA_ERRORS.CATALOG_CONFLICT);
      }
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${KNOWLEDGE_CHAT_INFRA_ERRORS.STORAGE_OPERATION_FAILED} ${getErrorMessage(error)}`,
      );
    }
  }
}
