import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminModule } from '../admin/admin.module';
import { UserModule } from '../users/users.module';
import { ASK_KNOWLEDGE_QUESTION_USE_CASE } from './application/interfaces/ask-knowledge-question.use-case.interface';
import { DELETE_KNOWLEDGE_CHAT_THREAD_USE_CASE } from './application/interfaces/delete-knowledge-chat-thread.use-case.interface';
import { DELETE_KNOWLEDGE_DOCUMENT_USE_CASE } from './application/interfaces/delete-knowledge-document.use-case.interface';
import { GET_KNOWLEDGE_CHAT_THREAD_USE_CASE } from './application/interfaces/get-knowledge-chat-thread.use-case.interface';
import { KNOWLEDGE_CHAT_RUNTIME_CONFIG_PORT } from './application/interfaces/knowledge-chat-runtime-config.interface';
import { KNOWLEDGE_DOCUMENT_PROCESSOR_PORT } from './application/interfaces/knowledge-document-processor.interface';
import { KNOWLEDGE_EMBEDDING_PORT } from './application/interfaces/knowledge-embedding.interface';
import { KNOWLEDGE_EVIDENCE_VERIFIER_SERVICE } from './application/interfaces/knowledge-evidence-verifier.interface';
import { KNOWLEDGE_GENERATION_PORT } from './application/interfaces/knowledge-generation.interface';
import { KNOWLEDGE_ID_GENERATOR_PORT } from './application/interfaces/knowledge-id-generator.interface';
import { KNOWLEDGE_INGESTION_QUEUE_PORT } from './application/interfaces/knowledge-ingestion-queue.interface';
import { KNOWLEDGE_RATE_LIMIT_PORT } from './application/interfaces/knowledge-rate-limit.interface';
import { KNOWLEDGE_RERANKER_PORT } from './application/interfaces/knowledge-reranker.interface';
import { KNOWLEDGE_SCOPE_HASHER_PORT } from './application/interfaces/knowledge-scope-hasher.interface';
import { KNOWLEDGE_STORAGE_PORT } from './application/interfaces/knowledge-storage.interface';
import { KNOWLEDGE_VECTOR_STORE_PORT } from './application/interfaces/knowledge-vector-store.interface';
import { LIST_KNOWLEDGE_CHAT_THREADS_USE_CASE } from './application/interfaces/list-knowledge-chat-threads.use-case.interface';
import { LIST_KNOWLEDGE_DOCUMENTS_USE_CASE } from './application/interfaces/list-knowledge-documents.use-case.interface';
import { RE_EMBED_KNOWLEDGE_DOCUMENT_USE_CASE } from './application/interfaces/re-embed-knowledge-document.use-case.interface';
import { RENAME_KNOWLEDGE_CHAT_THREAD_USE_CASE } from './application/interfaces/rename-knowledge-chat-thread.use-case.interface';
import { REPLACE_KNOWLEDGE_DOCUMENT_USE_CASE } from './application/interfaces/replace-knowledge-document.use-case.interface';
import { UPLOAD_KNOWLEDGE_DOCUMENT_USE_CASE } from './application/interfaces/upload-knowledge-document.use-case.interface';
import { KnowledgeEvidenceVerifierService } from './application/services/knowledge-evidence-verifier.service';
import { AskKnowledgeQuestionUseCase } from './application/use-cases/ask-knowledge-question.use-case';
import { DeleteKnowledgeChatThreadUseCase } from './application/use-cases/delete-knowledge-chat-thread.use-case';
import { DeleteKnowledgeDocumentUseCase } from './application/use-cases/delete-knowledge-document.use-case';
import { GetKnowledgeChatThreadUseCase } from './application/use-cases/get-knowledge-chat-thread.use-case';
import { ListKnowledgeChatThreadsUseCase } from './application/use-cases/list-knowledge-chat-threads.use-case';
import { ListKnowledgeDocumentsUseCase } from './application/use-cases/list-knowledge-documents.use-case';
import { ReEmbedKnowledgeDocumentUseCase } from './application/use-cases/re-embed-knowledge-document.use-case';
import { RenameKnowledgeChatThreadUseCase } from './application/use-cases/rename-knowledge-chat-thread.use-case';
import { ReplaceKnowledgeDocumentUseCase } from './application/use-cases/replace-knowledge-document.use-case';
import { UploadKnowledgeDocumentUseCase } from './application/use-cases/upload-knowledge-document.use-case';
import { KNOWLEDGE_CHAT_THREAD_REPOSITORY } from './domain/interfaces/knowledge-chat-thread-repository.interface';
import { CryptoKnowledgeIdGeneratorAdapter } from './infrastructure/adapters/crypto-knowledge-id-generator.adapter';
import { CryptoKnowledgeScopeHasherAdapter } from './infrastructure/adapters/crypto-knowledge-scope-hasher.adapter';
import { KnowledgeChatRuntimeConfigAdapter } from './infrastructure/adapters/knowledge-chat-runtime-config.adapter';
import { KnowledgeDocumentProcessorAdapter } from './infrastructure/adapters/knowledge-document-processor.adapter';
import { KnowledgeEmbeddingAdapter } from './infrastructure/adapters/knowledge-embedding.adapter';
import { KnowledgeGenerationAdapter } from './infrastructure/adapters/knowledge-generation.adapter';
import { KnowledgeRerankerAdapter } from './infrastructure/adapters/knowledge-reranker.adapter';
import { QdrantKnowledgeVectorStoreAdapter } from './infrastructure/adapters/qdrant-knowledge-vector-store.adapter';
import { S3KnowledgeStorageAdapter } from './infrastructure/adapters/s3-knowledge-storage.adapter';
import { KNOWLEDGE_INGESTION_QUEUE_NAME } from './infrastructure/constants/knowledge-ingestion-queue.constant';
import {
  KnowledgeChatThreadSchema,
  KnowledgeChatThreadSchemaClass,
} from './infrastructure/persistence/knowledge-chat-thread.schema';
import { MongoKnowledgeChatThreadRepository } from './infrastructure/persistence/repositories/mongo-knowledge-chat-thread.repository';
import { KnowledgeIngestionProcessor } from './infrastructure/queues/knowledge-ingestion.processor';
import { KnowledgeIngestionQueue } from './infrastructure/queues/knowledge-ingestion.queue';
import { KnowledgeRateLimitService } from './infrastructure/services/knowledge-rate-limit.service';
import { AdminKnowledgeChatController } from './presentation/controllers/admin-knowledge-chat.controller';
import { AdminKnowledgeDocumentsController } from './presentation/controllers/admin-knowledge-documents.controller';
import { KnowledgeChatController } from './presentation/controllers/knowledge-chat.controller';

@Module({
  imports: [
    BullModule.registerQueue({ name: KNOWLEDGE_INGESTION_QUEUE_NAME }),
    MongooseModule.forFeature([{ name: KnowledgeChatThreadSchemaClass.name, schema: KnowledgeChatThreadSchema }]),
    AdminModule,
    UserModule,
  ],
  controllers: [KnowledgeChatController, AdminKnowledgeChatController, AdminKnowledgeDocumentsController],
  providers: [
    { provide: KNOWLEDGE_STORAGE_PORT, useClass: S3KnowledgeStorageAdapter },
    { provide: KNOWLEDGE_DOCUMENT_PROCESSOR_PORT, useClass: KnowledgeDocumentProcessorAdapter },
    { provide: KNOWLEDGE_EMBEDDING_PORT, useClass: KnowledgeEmbeddingAdapter },
    { provide: KNOWLEDGE_VECTOR_STORE_PORT, useClass: QdrantKnowledgeVectorStoreAdapter },
    { provide: KNOWLEDGE_RERANKER_PORT, useClass: KnowledgeRerankerAdapter },
    { provide: KNOWLEDGE_GENERATION_PORT, useClass: KnowledgeGenerationAdapter },
    { provide: KNOWLEDGE_RATE_LIMIT_PORT, useClass: KnowledgeRateLimitService },
    { provide: KNOWLEDGE_INGESTION_QUEUE_PORT, useClass: KnowledgeIngestionQueue },
    { provide: KNOWLEDGE_ID_GENERATOR_PORT, useClass: CryptoKnowledgeIdGeneratorAdapter },
    { provide: KNOWLEDGE_SCOPE_HASHER_PORT, useClass: CryptoKnowledgeScopeHasherAdapter },
    { provide: KNOWLEDGE_CHAT_RUNTIME_CONFIG_PORT, useClass: KnowledgeChatRuntimeConfigAdapter },
    { provide: KNOWLEDGE_EVIDENCE_VERIFIER_SERVICE, useClass: KnowledgeEvidenceVerifierService },
    { provide: KNOWLEDGE_CHAT_THREAD_REPOSITORY, useClass: MongoKnowledgeChatThreadRepository },
    { provide: LIST_KNOWLEDGE_DOCUMENTS_USE_CASE, useClass: ListKnowledgeDocumentsUseCase },
    { provide: UPLOAD_KNOWLEDGE_DOCUMENT_USE_CASE, useClass: UploadKnowledgeDocumentUseCase },
    { provide: REPLACE_KNOWLEDGE_DOCUMENT_USE_CASE, useClass: ReplaceKnowledgeDocumentUseCase },
    { provide: DELETE_KNOWLEDGE_DOCUMENT_USE_CASE, useClass: DeleteKnowledgeDocumentUseCase },
    { provide: RE_EMBED_KNOWLEDGE_DOCUMENT_USE_CASE, useClass: ReEmbedKnowledgeDocumentUseCase },
    { provide: ASK_KNOWLEDGE_QUESTION_USE_CASE, useClass: AskKnowledgeQuestionUseCase },
    { provide: LIST_KNOWLEDGE_CHAT_THREADS_USE_CASE, useClass: ListKnowledgeChatThreadsUseCase },
    { provide: GET_KNOWLEDGE_CHAT_THREAD_USE_CASE, useClass: GetKnowledgeChatThreadUseCase },
    { provide: RENAME_KNOWLEDGE_CHAT_THREAD_USE_CASE, useClass: RenameKnowledgeChatThreadUseCase },
    { provide: DELETE_KNOWLEDGE_CHAT_THREAD_USE_CASE, useClass: DeleteKnowledgeChatThreadUseCase },
    KnowledgeIngestionProcessor,
  ],
})
export class KnowledgeChatModule {}
