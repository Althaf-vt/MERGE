import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { INITIAL_CONTENT_REVISION, KNOWLEDGE_CHAT_DOMAIN_ERRORS } from '../constants/knowledge-chat.constant';
import {
  CompleteKnowledgeBuildProps,
  DeleteKnowledgeDocumentProps,
  KnowledgeDocumentProps,
  KnowledgeDocumentSnapshot,
  ReEmbedKnowledgeDocumentProps,
  ReplaceKnowledgeDocumentProps,
  UploadKnowledgeDocumentProps,
} from '../interfaces/knowledge-document.types';

export class KnowledgeDocument {
  private constructor(private readonly _state: KnowledgeDocumentProps) {}

  static uploadNew(input: UploadKnowledgeDocumentProps): KnowledgeDocument {
    const title = input.title.trim();
    if (!title) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_CHAT_DOMAIN_ERRORS.EMPTY_TITLE);
    }
    if (!input.requiredAccessGroup.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_CHAT_DOMAIN_ERRORS.UNCLASSIFIED_ACCESS_GROUP);
    }
    if (!input.privateSourceKey.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_CHAT_DOMAIN_ERRORS.EMPTY_SOURCE_KEY);
    }

    return new KnowledgeDocument({
      documentId: input.documentId,
      title,
      audience: input.audience,
      requiredAccessGroup: input.requiredAccessGroup,
      effectiveFrom: input.effectiveFrom,
      effectiveUntil: input.effectiveUntil,
      privateSourceKey: input.privateSourceKey,
      contentRevision: INITIAL_CONTENT_REVISION,
      activeBuildId: null,
      activeProfileId: null,
      pendingOperation: {
        operationId: input.operationId,
        type: 'upload',
        targetRevision: INITIAL_CONTENT_REVISION,
        targetBuildId: input.targetBuildId,
        startedAt: input.nowIso,
      },
      status: 'processing',
      updatedAt: input.nowIso,
      updatedByAdminId: input.adminId,
    });
  }

  static reconstitute(props: KnowledgeDocumentProps): KnowledgeDocument {
    return new KnowledgeDocument(props);
  }

  get documentId(): string {
    return this._state.documentId;
  }

  get isActiveForRetrieval(): boolean {
    return (
      this._state.activeBuildId !== null && this._state.status !== 'removing' && this._state.status !== 'withdrawn'
    );
  }

  requestReplacement(input: ReplaceKnowledgeDocumentProps): KnowledgeDocument {
    if (this._state.status === 'removing' || this._state.status === 'withdrawn') {
      throw new DomainException(
        ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT,
        KNOWLEDGE_CHAT_DOMAIN_ERRORS.CANNOT_REPLACE_WITHDRAWN,
      );
    }
    if (this._state.pendingOperation !== null) {
      throw new DomainException(
        ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT,
        KNOWLEDGE_CHAT_DOMAIN_ERRORS.CONFLICTING_OPERATION,
      );
    }

    const nextRevision = this._state.contentRevision + 1;
    return new KnowledgeDocument({
      ...this._state,
      privateSourceKey: input.privateSourceKey,
      contentRevision: nextRevision,
      pendingOperation: {
        operationId: input.operationId,
        type: 'replace',
        targetRevision: nextRevision,
        targetBuildId: input.targetBuildId,
        startedAt: input.nowIso,
      },
      status: 'processing',
      updatedAt: input.nowIso,
      updatedByAdminId: input.adminId,
    });
  }

  requestReEmbed(input: ReEmbedKnowledgeDocumentProps): KnowledgeDocument {
    if (this._state.status === 'removing' || this._state.status === 'withdrawn') {
      throw new DomainException(
        ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT,
        KNOWLEDGE_CHAT_DOMAIN_ERRORS.CANNOT_REEMBED_WITHDRAWN,
      );
    }
    if (this._state.activeBuildId === null && this._state.status !== 'failed') {
      throw new DomainException(
        ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT,
        KNOWLEDGE_CHAT_DOMAIN_ERRORS.CANNOT_REEMBED_WITHOUT_ACTIVE,
      );
    }
    if (this._state.pendingOperation !== null) {
      throw new DomainException(
        ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT,
        KNOWLEDGE_CHAT_DOMAIN_ERRORS.CONFLICTING_OPERATION,
      );
    }

    return new KnowledgeDocument({
      ...this._state,
      privateSourceKey: input.privateSourceKey,
      pendingOperation: {
        operationId: input.operationId,
        type: 're-embed',
        targetRevision: this._state.contentRevision,
        targetBuildId: input.targetBuildId,
        startedAt: input.nowIso,
      },
      status: 'processing',
      updatedAt: input.nowIso,
      updatedByAdminId: input.adminId,
    });
  }

  withdrawForDeletion(input: DeleteKnowledgeDocumentProps): KnowledgeDocument {
    return new KnowledgeDocument({
      ...this._state,
      activeBuildId: null,
      activeProfileId: null,
      pendingOperation: {
        operationId: input.operationId,
        type: 'delete',
        targetRevision: this._state.contentRevision,
        targetBuildId: input.targetBuildId,
        startedAt: input.nowIso,
      },
      status: 'removing',
      updatedAt: input.nowIso,
      updatedByAdminId: input.adminId,
    });
  }

  completeBuild(input: CompleteKnowledgeBuildProps): KnowledgeDocument {
    if (this._state.status === 'removing' || this._state.status === 'withdrawn') {
      return this;
    }
    if (this._state.pendingOperation?.operationId !== input.operationId) {
      throw new DomainException(
        ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT,
        KNOWLEDGE_CHAT_DOMAIN_ERRORS.STALE_OPERATION_COMPLETION,
      );
    }

    return new KnowledgeDocument({
      ...this._state,
      activeBuildId: input.buildId,
      activeProfileId: input.profileId,
      pendingOperation: null,
      status: 'ready',
      updatedAt: input.nowIso,
    });
  }

  markOperationFailed(operationId: string, nowIso: string): KnowledgeDocument {
    if (this._state.pendingOperation?.operationId !== operationId) {
      return this;
    }
    const nextStatus = this._state.status === 'removing' ? 'removing' : 'failed';
    return new KnowledgeDocument({
      ...this._state,
      pendingOperation: null,
      status: nextStatus,
      updatedAt: nowIso,
    });
  }

  completeDeletionCleanup(operationId: string, nowIso: string): KnowledgeDocument {
    if (this._state.pendingOperation?.operationId !== operationId) {
      return this;
    }
    return new KnowledgeDocument({
      ...this._state,
      activeBuildId: null,
      activeProfileId: null,
      pendingOperation: null,
      status: 'withdrawn',
      updatedAt: nowIso,
    });
  }

  toSnapshot(): KnowledgeDocumentSnapshot {
    return {
      ...this._state,
      pendingOperation: this._state.pendingOperation ? { ...this._state.pendingOperation } : null,
    };
  }
}
