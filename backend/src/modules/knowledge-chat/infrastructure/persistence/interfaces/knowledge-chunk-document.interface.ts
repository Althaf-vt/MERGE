import { HydratedDocument } from 'mongoose';
import { KnowledgeChunkSchemaClass } from '../knowledge-chunk.schema';

export type KnowledgeChunkDocument = HydratedDocument<KnowledgeChunkSchemaClass>;
