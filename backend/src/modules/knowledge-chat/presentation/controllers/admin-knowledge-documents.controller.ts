import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { RequirePermissions } from '../../../../shared/infrastructure/security/decorators/require-permissions.decorator';
import { AdminPermissionsGuard } from '../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { RequiredFile, UploadFile } from '../../../../shared/presentation/decorators/file-upload.decorator';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { UseAdminSessionAndRolesSecurity } from '../../../admin/presentation/contracts/admin-http-security.contract';
import {
  AuditKnowledgeDocumentDelete,
  AuditKnowledgeDocumentReEmbed,
  AuditKnowledgeDocumentReplace,
  AuditKnowledgeDocumentUpload,
  UseAdminKnowledgeAudit,
} from '../../../admin/presentation/contracts/admin-knowledge-http.contract';
import { KNOWLEDGE_UPLOAD_LIMITS } from '../../application/constants/knowledge-document-management.constant';
import {
  DeleteKnowledgeDocumentDto,
  KnowledgeDocumentItemDto,
  KnowledgeDocumentOperationAcceptedDto,
  KnowledgeDocumentOperationDto,
  UploadKnowledgeDocumentDto,
} from '../../application/dtos/admin-knowledge-document.dto';
import {
  DELETE_KNOWLEDGE_DOCUMENT_USE_CASE,
  IDeleteKnowledgeDocumentUseCase,
} from '../../application/interfaces/delete-knowledge-document.use-case.interface';
import {
  IListKnowledgeDocumentsUseCase,
  LIST_KNOWLEDGE_DOCUMENTS_USE_CASE,
} from '../../application/interfaces/list-knowledge-documents.use-case.interface';
import {
  IReEmbedKnowledgeDocumentUseCase,
  RE_EMBED_KNOWLEDGE_DOCUMENT_USE_CASE,
} from '../../application/interfaces/re-embed-knowledge-document.use-case.interface';
import {
  IReplaceKnowledgeDocumentUseCase,
  REPLACE_KNOWLEDGE_DOCUMENT_USE_CASE,
} from '../../application/interfaces/replace-knowledge-document.use-case.interface';
import {
  IUploadKnowledgeDocumentUseCase,
  UPLOAD_KNOWLEDGE_DOCUMENT_USE_CASE,
} from '../../application/interfaces/upload-knowledge-document.use-case.interface';

@Controller(API_ENDPOINTS.ADMIN.KNOWLEDGE_DOCUMENTS.BASE)
@UseAdminSessionAndRolesSecurity()
@UseGuards(AdminPermissionsGuard)
@UseAdminKnowledgeAudit()
@RequirePermissions(AdminPermission.KNOWLEDGE_MANAGE)
export class AdminKnowledgeDocumentsController {
  constructor(
    @Inject(LIST_KNOWLEDGE_DOCUMENTS_USE_CASE)
    private readonly _listDocuments: IListKnowledgeDocumentsUseCase,
    @Inject(UPLOAD_KNOWLEDGE_DOCUMENT_USE_CASE)
    private readonly _uploadDocument: IUploadKnowledgeDocumentUseCase,
    @Inject(REPLACE_KNOWLEDGE_DOCUMENT_USE_CASE)
    private readonly _replaceDocument: IReplaceKnowledgeDocumentUseCase,
    @Inject(DELETE_KNOWLEDGE_DOCUMENT_USE_CASE)
    private readonly _deleteDocument: IDeleteKnowledgeDocumentUseCase,
    @Inject(RE_EMBED_KNOWLEDGE_DOCUMENT_USE_CASE)
    private readonly _reEmbedDocument: IReEmbedKnowledgeDocumentUseCase,
  ) {}

  @Get()
  public async listDocuments(): Promise<ApiResponse<readonly KnowledgeDocumentItemDto[]>> {
    const documents = await this._listDocuments.execute();
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_DOCUMENTS.LIST_FETCHED, documents);
  }

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UploadFile(KNOWLEDGE_UPLOAD_LIMITS.UPLOAD_FIELD_NAME, KNOWLEDGE_UPLOAD_LIMITS.MAX_FILE_BYTES)
  @AuditKnowledgeDocumentUpload()
  public async uploadDocument(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UploadKnowledgeDocumentDto,
    @RequiredFile() file: Express.Multer.File,
  ): Promise<ApiResponse<KnowledgeDocumentOperationAcceptedDto>> {
    const result = await this._uploadDocument.execute({
      adminId: req.user.userId,
      title: dto.title,
      audience: dto.audience,
      requiredAccessGroup: dto.requiredAccessGroup,
      effectiveFrom: dto.effectiveFrom ?? null,
      effectiveUntil: dto.effectiveUntil ?? null,
      operationKey: dto.operationKey,
      mimeType: file.mimetype,
      buffer: file.buffer,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_DOCUMENTS.UPLOAD_ACCEPTED, result);
  }

  @Put(API_ENDPOINTS.ADMIN.KNOWLEDGE_DOCUMENTS.REPLACE_FILE)
  @HttpCode(HttpStatus.ACCEPTED)
  @UploadFile(KNOWLEDGE_UPLOAD_LIMITS.UPLOAD_FIELD_NAME, KNOWLEDGE_UPLOAD_LIMITS.MAX_FILE_BYTES)
  @AuditKnowledgeDocumentReplace()
  public async replaceDocument(
    @Req() req: AuthenticatedRequest,
    @Param('id') documentId: string,
    @Body() dto: KnowledgeDocumentOperationDto,
    @RequiredFile() file: Express.Multer.File,
  ): Promise<ApiResponse<KnowledgeDocumentOperationAcceptedDto>> {
    const result = await this._replaceDocument.execute({
      adminId: req.user.userId,
      documentId,
      operationKey: dto.operationKey,
      mimeType: file.mimetype,
      buffer: file.buffer,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_DOCUMENTS.REPLACE_ACCEPTED, result);
  }

  @Delete(API_ENDPOINTS.ADMIN.KNOWLEDGE_DOCUMENTS.BY_ID)
  @HttpCode(HttpStatus.ACCEPTED)
  @AuditKnowledgeDocumentDelete()
  public async deleteDocument(
    @Req() req: AuthenticatedRequest,
    @Param('id') documentId: string,
    @Body() dto: DeleteKnowledgeDocumentDto,
  ): Promise<ApiResponse<KnowledgeDocumentOperationAcceptedDto>> {
    const result = await this._deleteDocument.execute({
      adminId: req.user.userId,
      documentId,
      confirmTitle: dto.confirmTitle,
      operationKey: dto.operationKey,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_DOCUMENTS.DELETE_ACCEPTED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.KNOWLEDGE_DOCUMENTS.RE_EMBED)
  @HttpCode(HttpStatus.ACCEPTED)
  @AuditKnowledgeDocumentReEmbed()
  public async reEmbedDocument(
    @Req() req: AuthenticatedRequest,
    @Param('id') documentId: string,
    @Body() dto: KnowledgeDocumentOperationDto,
  ): Promise<ApiResponse<KnowledgeDocumentOperationAcceptedDto>> {
    const result = await this._reEmbedDocument.execute({
      adminId: req.user.userId,
      documentId,
      operationKey: dto.operationKey,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_DOCUMENTS.RE_EMBED_ACCEPTED, result);
  }
}
