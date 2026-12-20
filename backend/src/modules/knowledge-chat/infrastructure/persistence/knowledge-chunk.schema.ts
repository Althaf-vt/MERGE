import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { KNOWLEDGE_AUDIENCE_VALUES } from '../../domain/constants/knowledge-chat.constant';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { KNOWLEDGE_CHUNK_BSON_FIELDS } from '../constants/knowledge-chunk-persistence.constant';

@Schema({ timestamps: true, versionKey: false })
export class KnowledgeChunkSchemaClass {
  @Prop({ required: true, unique: true, name: KNOWLEDGE_CHUNK_BSON_FIELDS.CHUNK_ID })
  chunkId: string;

  @Prop({ required: true, index: true, name: KNOWLEDGE_CHUNK_BSON_FIELDS.DOCUMENT_ID })
  documentId: string;

  @Prop({ required: true, name: KNOWLEDGE_CHUNK_BSON_FIELDS.REVISION })
  revision: number;

  @Prop({ required: true, index: true, name: KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID })
  buildId: string;

  @Prop({ required: true, name: KNOWLEDGE_CHUNK_BSON_FIELDS.ORDINAL })
  ordinal: number;

  @Prop({ required: true, name: KNOWLEDGE_CHUNK_BSON_FIELDS.TEXT })
  text: string;

  @Prop({ required: true, type: [Number], name: KNOWLEDGE_CHUNK_BSON_FIELDS.VECTOR })
  vector: number[];

  @Prop({ required: true, index: true, name: KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID })
  profileId: string;

  @Prop({
    required: true,
    type: String,
    enum: KNOWLEDGE_AUDIENCE_VALUES,
    index: true,
    name: KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE,
  })
  audience: KnowledgeAudience;

  @Prop({ required: true, index: true, name: KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP })
  accessGroup: string;

  @Prop({ type: Date, default: null, name: KNOWLEDGE_CHUNK_BSON_FIELDS.EFFECTIVE_FROM })
  effectiveFrom: Date | null;

  @Prop({ type: Date, default: null, name: KNOWLEDGE_CHUNK_BSON_FIELDS.EFFECTIVE_UNTIL })
  effectiveUntil: Date | null;

  @Prop({ required: true, name: KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_TITLE })
  citationTitle: string;

  @Prop({ type: String, default: null, name: KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_SECTION })
  citationSection: string | null;

  @Prop({ type: Number, default: null, name: KNOWLEDGE_CHUNK_BSON_FIELDS.CITATION_PAGE })
  citationPage: number | null;
}

export type KnowledgeChunkDocument = HydratedDocument<KnowledgeChunkSchemaClass>;

export const KnowledgeChunkSchema = SchemaFactory.createForClass(KnowledgeChunkSchemaClass);
